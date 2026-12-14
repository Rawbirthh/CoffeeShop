"use server"; // public entry points — each action must defend itself

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import { getMediaById } from "@/models/media";
import {
  createGalleryEntry,
  deleteGalleryEntry,
  getGalleryEntryById,
  listGalleryEntries,
  setGalleryEntryVisible,
  updateGalleryEntry,
  updateGalleryEntryOrder,
} from "@/models/gallery";
import {
  galleryEntryIdSchema,
  galleryEntrySchema,
  reorderGalleryEntrySchema,
} from "@/validations/gallery";

export type GalleryEntryFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): GalleryEntryFormState {
  return { errors: { form: [message] } };
}

function parseGalleryEntryForm(formData: FormData) {
  return galleryEntrySchema.safeParse({
    imageMediaId: formData.get("imageMediaId"),
    caption: formData.get("caption") ?? "",
    altText: formData.get("altText") ?? "",
    isVisible: formData.get("isVisible") ?? undefined,
    displayOrder: formData.get("displayOrder") ?? "0",
  });
}

export async function saveGalleryEntry(
  _prev: GalleryEntryFormState,
  formData: FormData,
): Promise<GalleryEntryFormState> {
  await requireAdmin();

  const parsed = parseGalleryEntryForm(formData);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const media = await getMediaById(parsed.data.imageMediaId);
  if (!media) {
    return { errors: { imageMediaId: ["Selected image was not found. Please choose another image."] } };
  }

  const rawId = formData.get("id");
  const id = rawId && String(rawId).trim() !== "" ? galleryEntryIdSchema.safeParse(rawId) : null;
  if (id && !id.success) {
    return safeError("Invalid gallery entry id.");
  }

  try {
    if (id?.success) {
      const existing = await getGalleryEntryById(id.data);
      if (!existing) return safeError("Gallery entry not found.");
      await updateGalleryEntry(id.data, parsed.data);
    } else {
      await createGalleryEntry(parsed.data);
    }
  } catch {
    return safeError("Could not save the gallery entry. Please try again.");
  }

  revalidatePath("/admin/gallery");
  revalidatePath("/gallery");
  redirect("/admin/gallery");
}

export async function toggleGalleryEntryVisible(formData: FormData): Promise<void> {
  await requireAdmin();

  const idParsed = galleryEntryIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getGalleryEntryById(idParsed.data);
  if (!existing) return;

  try {
    await setGalleryEntryVisible(existing.id, !existing.isVisible);
  } catch {
    return;
  }

  revalidatePath("/admin/gallery");
  revalidatePath("/gallery");
}

export async function reorderGalleryEntry(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = reorderGalleryEntrySchema.safeParse({
    id: formData.get("id"),
    direction: formData.get("direction"),
  });
  if (!parsed.success) return;

  const entries = await listGalleryEntries({ take: 500 });
  const index = entries.findIndex((entry) => entry.id === parsed.data.id);
  if (index === -1) return;

  const neighborIndex = parsed.data.direction === "up" ? index - 1 : index + 1;
  if (neighborIndex < 0 || neighborIndex >= entries.length) {
    return; // already at the edge; nothing to do
  }

  const current = entries[index];
  const neighbor = entries[neighborIndex];

  // Swap display orders. If they are equal, nudge one side so the move is visible.
  const currentOrder = current.displayOrder;
  const neighborOrder = neighbor.displayOrder;
  let nextCurrentOrder = neighborOrder;
  let nextNeighborOrder = currentOrder;
  if (currentOrder === neighborOrder) {
    if (parsed.data.direction === "up") {
      nextCurrentOrder = Math.max(0, neighborOrder - 1);
      nextNeighborOrder = nextCurrentOrder === neighborOrder ? neighborOrder + 1 : neighborOrder;
    } else {
      nextCurrentOrder = Math.min(9999, neighborOrder + 1);
      nextNeighborOrder = nextCurrentOrder === neighborOrder ? neighborOrder - 1 : neighborOrder;
    }
  }

  try {
    await Promise.all([
      updateGalleryEntryOrder(current.id, nextCurrentOrder),
      updateGalleryEntryOrder(neighbor.id, nextNeighborOrder),
    ]);
  } catch {
    return;
  }

  revalidatePath("/admin/gallery");
  revalidatePath("/gallery");
}

export async function removeGalleryEntry(formData: FormData): Promise<void> {
  await requireAdmin();

  const idParsed = galleryEntryIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getGalleryEntryById(idParsed.data);
  if (!existing) return;

  try {
    // Deletes only the gallery row; the Media file/record is never deleted here.
    await deleteGalleryEntry(existing.id);
  } catch {
    return;
  }

  revalidatePath("/admin/gallery");
  revalidatePath("/gallery");
}

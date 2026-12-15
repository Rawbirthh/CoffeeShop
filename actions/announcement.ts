"use server"; // public entry points — each action must defend itself

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import { getMediaById } from "@/models/media";
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncementById,
  listAnnouncements,
  setAnnouncementVisible,
  updateAnnouncement,
  updateAnnouncementOrder,
} from "@/models/announcement";
import {
  announcementIdSchema,
  announcementSchema,
  reorderAnnouncementSchema,
} from "@/validations/announcement";

export type AnnouncementFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): AnnouncementFormState {
  return { errors: { form: [message] } };
}

function parseAnnouncementForm(formData: FormData) {
  return announcementSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    eventDateText: formData.get("eventDateText") ?? "",
    imageMediaId: formData.get("imageMediaId") ?? "",
    ctaLabel: formData.get("ctaLabel") ?? "",
    ctaHref: formData.get("ctaHref") ?? "",
    isVisible: formData.get("isVisible") ?? undefined,
    displayOrder: formData.get("displayOrder") ?? "0",
  });
}

export async function saveAnnouncement(
  _prev: AnnouncementFormState,
  formData: FormData,
): Promise<AnnouncementFormState> {
  await requireAdmin();

  const parsed = parseAnnouncementForm(formData);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  if (parsed.data.imageMediaId !== null) {
    const media = await getMediaById(parsed.data.imageMediaId);
    if (!media) {
      return { errors: { imageMediaId: ["Selected image was not found. Please choose another image."] } };
    }
  }

  const rawId = formData.get("id");
  const id = rawId && String(rawId).trim() !== "" ? announcementIdSchema.safeParse(rawId) : null;
  if (id && !id.success) {
    return safeError("Invalid announcement id.");
  }

  try {
    if (id?.success) {
      const existing = await getAnnouncementById(id.data);
      if (!existing) return safeError("Announcement not found.");
      await updateAnnouncement(id.data, parsed.data);
    } else {
      await createAnnouncement(parsed.data);
    }
  } catch {
    return safeError("Could not save the announcement. Please try again.");
  }

  revalidatePath("/admin/announcements");
  revalidatePath("/");
  redirect("/admin/announcements");
}

export async function toggleAnnouncementVisible(formData: FormData): Promise<void> {
  await requireAdmin();

  const idParsed = announcementIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getAnnouncementById(idParsed.data);
  if (!existing) return;

  try {
    await setAnnouncementVisible(existing.id, !existing.isVisible);
  } catch {
    return;
  }

  revalidatePath("/admin/announcements");
  revalidatePath("/");
}

export async function reorderAnnouncement(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = reorderAnnouncementSchema.safeParse({
    id: formData.get("id"),
    direction: formData.get("direction"),
  });
  if (!parsed.success) return;

  const entries = await listAnnouncements({ take: 500 });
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
      updateAnnouncementOrder(current.id, nextCurrentOrder),
      updateAnnouncementOrder(neighbor.id, nextNeighborOrder),
    ]);
  } catch {
    return;
  }

  revalidatePath("/admin/announcements");
  revalidatePath("/");
}

export async function removeAnnouncement(formData: FormData): Promise<void> {
  await requireAdmin();

  const idParsed = announcementIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getAnnouncementById(idParsed.data);
  if (!existing) return;

  try {
    // Deletes only the announcement row; the Media file/record is never deleted here.
    await deleteAnnouncement(existing.id);
  } catch {
    return;
  }

  revalidatePath("/admin/announcements");
  revalidatePath("/");
}

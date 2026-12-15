"use server"; // public entry points — each action must defend itself

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import {
  createFaqEntry,
  deleteFaqEntry,
  getFaqEntryById,
  listFaqEntries,
  setFaqEntryVisible,
  updateFaqEntry,
  updateFaqEntryOrder,
} from "@/models/faq";
import { faqIdSchema, faqSchema, reorderFaqSchema } from "@/validations/faq";

export type FaqFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): FaqFormState {
  return { errors: { form: [message] } };
}

function parseFaqForm(formData: FormData) {
  return faqSchema.safeParse({
    question: formData.get("question") ?? "",
    answer: formData.get("answer") ?? "",
    isVisible: formData.get("isVisible") ?? undefined,
    displayOrder: formData.get("displayOrder") ?? "0",
  });
}

export async function saveFaqEntry(
  _prev: FaqFormState,
  formData: FormData,
): Promise<FaqFormState> {
  await requireAdmin();

  const parsed = parseFaqForm(formData);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const rawId = formData.get("id");
  const id = rawId && String(rawId).trim() !== "" ? faqIdSchema.safeParse(rawId) : null;
  if (id && !id.success) {
    return safeError("Invalid FAQ id.");
  }

  try {
    if (id?.success) {
      const existing = await getFaqEntryById(id.data);
      if (!existing) return safeError("FAQ entry not found.");
      await updateFaqEntry(id.data, parsed.data);
    } else {
      await createFaqEntry(parsed.data);
    }
  } catch {
    return safeError("Could not save the FAQ entry. Please try again.");
  }

  revalidatePath("/admin/faq");
  revalidatePath("/faq");
  redirect("/admin/faq");
}

export async function toggleFaqEntryVisible(formData: FormData): Promise<void> {
  await requireAdmin();

  const idParsed = faqIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getFaqEntryById(idParsed.data);
  if (!existing) return;

  try {
    await setFaqEntryVisible(existing.id, !existing.isVisible);
  } catch {
    return;
  }

  revalidatePath("/admin/faq");
  revalidatePath("/faq");
}

export async function reorderFaqEntry(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = reorderFaqSchema.safeParse({
    id: formData.get("id"),
    direction: formData.get("direction"),
  });
  if (!parsed.success) return;

  const entries = await listFaqEntries({ take: 500 });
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
      updateFaqEntryOrder(current.id, nextCurrentOrder),
      updateFaqEntryOrder(neighbor.id, nextNeighborOrder),
    ]);
  } catch {
    return;
  }

  revalidatePath("/admin/faq");
  revalidatePath("/faq");
}

export async function removeFaqEntry(formData: FormData): Promise<void> {
  await requireAdmin();

  const idParsed = faqIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getFaqEntryById(idParsed.data);
  if (!existing) return;

  try {
    await deleteFaqEntry(existing.id);
  } catch {
    return;
  }

  revalidatePath("/admin/faq");
  revalidatePath("/faq");
}

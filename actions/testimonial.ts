"use server"; // public entry points — each action must defend itself

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import { getMediaById } from "@/models/media";
import {
  createTestimonial,
  deleteTestimonial,
  getTestimonialById,
  listTestimonials,
  setTestimonialVisible,
  updateTestimonial,
  updateTestimonialOrder,
} from "@/models/testimonial";
import {
  reorderTestimonialSchema,
  testimonialIdSchema,
  testimonialSchema,
} from "@/validations/testimonial";

export type TestimonialFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): TestimonialFormState {
  return { errors: { form: [message] } };
}

function parseTestimonialForm(formData: FormData) {
  return testimonialSchema.safeParse({
    name: formData.get("name") ?? "",
    quote: formData.get("quote") ?? "",
    roleLabel: formData.get("roleLabel") ?? "",
    imageMediaId: formData.get("imageMediaId") ?? "",
    isVisible: formData.get("isVisible") ?? undefined,
    displayOrder: formData.get("displayOrder") ?? "0",
  });
}

export async function saveTestimonial(
  _prev: TestimonialFormState,
  formData: FormData,
): Promise<TestimonialFormState> {
  await requireAdmin();

  const parsed = parseTestimonialForm(formData);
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
  const id = rawId && String(rawId).trim() !== "" ? testimonialIdSchema.safeParse(rawId) : null;
  if (id && !id.success) {
    return safeError("Invalid testimonial id.");
  }

  try {
    if (id?.success) {
      const existing = await getTestimonialById(id.data);
      if (!existing) return safeError("Testimonial not found.");
      await updateTestimonial(id.data, parsed.data);
    } else {
      await createTestimonial(parsed.data);
    }
  } catch {
    return safeError("Could not save the testimonial. Please try again.");
  }

  revalidatePath("/admin/testimonials");
  revalidatePath("/");
  redirect("/admin/testimonials");
}

export async function toggleTestimonialVisible(formData: FormData): Promise<void> {
  await requireAdmin();

  const idParsed = testimonialIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getTestimonialById(idParsed.data);
  if (!existing) return;

  try {
    await setTestimonialVisible(existing.id, !existing.isVisible);
  } catch {
    return;
  }

  revalidatePath("/admin/testimonials");
  revalidatePath("/");
}

export async function reorderTestimonial(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = reorderTestimonialSchema.safeParse({
    id: formData.get("id"),
    direction: formData.get("direction"),
  });
  if (!parsed.success) return;

  const entries = await listTestimonials({ take: 500 });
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
      updateTestimonialOrder(current.id, nextCurrentOrder),
      updateTestimonialOrder(neighbor.id, nextNeighborOrder),
    ]);
  } catch {
    return;
  }

  revalidatePath("/admin/testimonials");
  revalidatePath("/");
}

export async function removeTestimonial(formData: FormData): Promise<void> {
  await requireAdmin();

  const idParsed = testimonialIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getTestimonialById(idParsed.data);
  if (!existing) return;

  try {
    // Deletes only the testimonial row; the Media file/record is never deleted here.
    await deleteTestimonial(existing.id);
  } catch {
    return;
  }

  revalidatePath("/admin/testimonials");
  revalidatePath("/");
}

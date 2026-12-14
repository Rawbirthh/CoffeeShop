"use server"; // public entry points — each action must defend itself

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import { getMediaById } from "@/models/media";
import {
  createCategory,
  getCategoryById,
  listCategories,
  setCategoryActive,
  updateCategory,
  updateCategoryOrder,
} from "@/models/category";
import {
  categoryIdSchema,
  categorySchema,
  reorderCategorySchema,
} from "@/validations/category";

export type CategoryFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): CategoryFormState {
  return { errors: { form: [message] } };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function uniqueFieldError(error: unknown): CategoryFormState {
  const target =
    typeof error === "object" && error !== null && "meta" in error
      ? (error as { meta?: { target?: unknown } }).meta?.target
      : undefined;
  const targets = Array.isArray(target) ? target : typeof target === "string" ? [target] : [];

  if (targets.includes("slug")) {
    return { errors: { slug: ["This slug is already in use. Choose a different slug."] } };
  }
  if (targets.includes("name")) {
    return { errors: { name: ["This category name is already in use."] } };
  }

  return { errors: { form: ["This category name or slug is already in use."] } };
}

function parseCategoryForm(formData: FormData) {
  return categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? "",
    imageMediaId: formData.get("imageMediaId"),
    isActive: formData.get("isActive") ?? undefined,
    displayOrder: formData.get("displayOrder") ?? "0",
  });
}

export async function saveCategory(
  _prev: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  await requireAdmin();

  const parsed = parseCategoryForm(formData);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  if (parsed.data.imageMediaId !== null) {
    const media = await getMediaById(parsed.data.imageMediaId);
    if (!media) {
      return { errors: { imageMediaId: ["Selected category image was not found. Please choose another image."] } };
    }
  }

  const rawId = formData.get("id");
  const id = rawId && String(rawId).trim() !== "" ? categoryIdSchema.safeParse(rawId) : null;
  if (id && !id.success) {
    return safeError("Invalid category id.");
  }

  try {
    if (id?.success) {
      const existing = await getCategoryById(id.data);
      if (!existing) return safeError("Category not found.");
      await updateCategory(id.data, parsed.data);
    } else {
      await createCategory(parsed.data);
    }
  } catch (error) {
    if (isUniqueConstraintError(error)) return uniqueFieldError(error);
    return safeError("Could not save the category. Please try again.");
  }

  revalidatePath("/admin/categories");
  revalidatePath("/menu");
  redirect("/admin/categories");
}

export async function toggleCategoryActive(formData: FormData): Promise<void> {
  await requireAdmin();

  const idParsed = categoryIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getCategoryById(idParsed.data);
  if (!existing) return;

  try {
    await setCategoryActive(existing.id, !existing.isActive);
  } catch {
    return;
  }

  revalidatePath("/admin/categories");
  revalidatePath("/menu");
}

export async function reorderCategory(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = reorderCategorySchema.safeParse({
    id: formData.get("id"),
    direction: formData.get("direction"),
  });
  if (!parsed.success) return;

  const categories = await listCategories({ take: 500 });
  const index = categories.findIndex((category) => category.id === parsed.data.id);
  if (index === -1) return;

  const neighborIndex = parsed.data.direction === "up" ? index - 1 : index + 1;
  if (neighborIndex < 0 || neighborIndex >= categories.length) {
    return; // already at the edge; nothing to do
  }

  const current = categories[index];
  const neighbor = categories[neighborIndex];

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
      updateCategoryOrder(current.id, nextCurrentOrder),
      updateCategoryOrder(neighbor.id, nextNeighborOrder),
    ]);
  } catch {
    return;
  }

  revalidatePath("/admin/categories");
}

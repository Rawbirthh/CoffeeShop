"use server"; // public entry points — each action must defend itself

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import { getCategoryById } from "@/models/category";
import { getMediaById } from "@/models/media";
import {
  createMenuItem,
  getMenuItemById,
  listMenuItems,
  setMenuItemFlags,
  updateMenuItem,
  updateMenuItemOrder,
} from "@/models/menu-item";
import {
  menuItemIdSchema,
  menuItemSchema,
  reorderMenuItemSchema,
} from "@/validations/menu-item";

export type MenuItemFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): MenuItemFormState {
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

function uniqueFieldError(error: unknown): MenuItemFormState {
  const target =
    typeof error === "object" && error !== null && "meta" in error
      ? (error as { meta?: { target?: unknown } }).meta?.target
      : undefined;
  const targets = Array.isArray(target) ? target : typeof target === "string" ? [target] : [];

  if (targets.includes("slug")) {
    return { errors: { slug: ["This slug is already in use. Choose a different slug."] } };
  }

  return { errors: { form: ["This menu item name or slug is already in use."] } };
}

function parseMenuItemForm(formData: FormData) {
  return menuItemSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    shortDescription: formData.get("shortDescription"),
    longDescription: formData.get("longDescription") ?? "",
    price: formData.get("price"),
    currency: formData.get("currency"),
    categoryId: formData.get("categoryId"),
    imageMediaId: formData.get("imageMediaId"),
    highlightLabel: formData.get("highlightLabel") ?? "",
    isVisible: formData.get("isVisible") ?? undefined,
    isAvailable: formData.get("isAvailable") ?? undefined,
    isFeatured: formData.get("isFeatured") ?? undefined,
    isSeasonalSpecial: formData.get("isSeasonalSpecial") ?? undefined,
    displayOrder: formData.get("displayOrder") ?? "0",
  });
}

function revalidateMenuItemPaths() {
  revalidatePath("/admin/menu-items");
  revalidatePath("/menu");
  revalidatePath("/");
}

export async function saveMenuItem(
  _prev: MenuItemFormState,
  formData: FormData,
): Promise<MenuItemFormState> {
  await requireAdmin();

  const parsed = parseMenuItemForm(formData);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const rawId = formData.get("id");
  const id = rawId && String(rawId).trim() !== "" ? menuItemIdSchema.safeParse(rawId) : null;
  if (id && !id.success) {
    return safeError("Invalid menu item id.");
  }

  const existing = id?.success ? await getMenuItemById(id.data) : null;
  if (id?.success && !existing) {
    return safeError("Menu item not found.");
  }

  const category = await getCategoryById(parsed.data.categoryId);
  if (!category) {
    return { errors: { categoryId: ["Selected category was not found. Please choose another category."] } };
  }
  // New assignments must use an active category. Existing items may keep an inactive category.
  if (!category.isActive && existing?.categoryId !== parsed.data.categoryId) {
    return { errors: { categoryId: ["Select an active category for this menu item."] } };
  }

  if (parsed.data.imageMediaId !== null) {
    const media = await getMediaById(parsed.data.imageMediaId);
    if (!media) {
      return { errors: { imageMediaId: ["Selected image was not found. Please choose another image."] } };
    }
  }

  try {
    if (id?.success) {
      await updateMenuItem(id.data, parsed.data);
    } else {
      await createMenuItem(parsed.data);
    }
  } catch (error) {
    if (isUniqueConstraintError(error)) return uniqueFieldError(error);
    return safeError("Could not save the menu item. Please try again.");
  }

  revalidateMenuItemPaths();
  redirect("/admin/menu-items");
}

export async function toggleMenuItemVisibility(formData: FormData): Promise<void> {
  await requireAdmin();
  const idParsed = menuItemIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getMenuItemById(idParsed.data);
  if (!existing || existing.isArchived) return;

  try {
    await setMenuItemFlags(existing.id, { isVisible: !existing.isVisible });
  } catch {
    return;
  }

  revalidateMenuItemPaths();
}

export async function toggleMenuItemAvailability(formData: FormData): Promise<void> {
  await requireAdmin();
  const idParsed = menuItemIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getMenuItemById(idParsed.data);
  if (!existing || existing.isArchived) return;

  try {
    await setMenuItemFlags(existing.id, { isAvailable: !existing.isAvailable });
  } catch {
    return;
  }

  revalidateMenuItemPaths();
}

export async function toggleMenuItemFeatured(formData: FormData): Promise<void> {
  await requireAdmin();
  const idParsed = menuItemIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getMenuItemById(idParsed.data);
  if (!existing || existing.isArchived) return;

  try {
    await setMenuItemFlags(existing.id, { isFeatured: !existing.isFeatured });
  } catch {
    return;
  }

  revalidateMenuItemPaths();
}

export async function archiveMenuItem(formData: FormData): Promise<void> {
  await requireAdmin();
  const idParsed = menuItemIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getMenuItemById(idParsed.data);
  if (!existing || existing.isArchived) return;

  try {
    await setMenuItemFlags(existing.id, { isArchived: true, isVisible: false });
  } catch {
    return;
  }

  revalidateMenuItemPaths();
}

export async function unarchiveMenuItem(formData: FormData): Promise<void> {
  await requireAdmin();
  const idParsed = menuItemIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return;

  const existing = await getMenuItemById(idParsed.data);
  if (!existing || !existing.isArchived) return;

  try {
    // Restore to admin-active but hidden; admin can explicitly Show it after review.
    await setMenuItemFlags(existing.id, { isArchived: false, isVisible: false });
  } catch {
    return;
  }

  revalidateMenuItemPaths();
}

export async function reorderMenuItem(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = reorderMenuItemSchema.safeParse({
    id: formData.get("id"),
    direction: formData.get("direction"),
  });
  if (!parsed.success) return;

  const items = await listMenuItems({ archived: "active", take: 500 });
  const index = items.findIndex((item) => item.id === parsed.data.id);
  if (index === -1) return;

  const neighborIndex = parsed.data.direction === "up" ? index - 1 : index + 1;
  if (neighborIndex < 0 || neighborIndex >= items.length) return;

  const current = items[index];
  const neighbor = items[neighborIndex];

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
      updateMenuItemOrder(current.id, nextCurrentOrder),
      updateMenuItemOrder(neighbor.id, nextNeighborOrder),
    ]);
  } catch {
    return;
  }

  revalidateMenuItemPaths();
}

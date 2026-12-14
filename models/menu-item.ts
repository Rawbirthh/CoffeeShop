import { prisma } from "@/lib/prisma";
import type { MenuItemInput } from "@/validations/menu-item";

const menuItemSelect = {
  id: true,
  name: true,
  slug: true,
  shortDescription: true,
  longDescription: true,
  price: true,
  currency: true,
  categoryId: true,
  imageMediaId: true,
  isVisible: true,
  isAvailable: true,
  isFeatured: true,
  isArchived: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type MenuItemRecord = {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  longDescription: string;
  price: unknown; // Prisma Decimal; format for display at the edge
  currency: string;
  categoryId: number;
  imageMediaId: number | null;
  isVisible: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  isArchived: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

export type MenuItemListFilters = {
  query?: string;
  categoryId?: number | null;
  visibility?: "all" | "visible" | "hidden";
  availability?: "all" | "available" | "unavailable";
  archived?: "active" | "archived" | "all";
  take?: number;
  skip?: number;
};

export function listMenuItems({
  query,
  categoryId,
  visibility = "all",
  availability = "all",
  archived = "active",
  take = 200,
  skip = 0,
}: MenuItemListFilters = {}) {
  const trimmed = query?.trim();

  return prisma.menuItem.findMany({
    where: {
      ...(trimmed
        ? {
            OR: [
              { name: { contains: trimmed } },
              { slug: { contains: trimmed } },
              { shortDescription: { contains: trimmed } },
            ],
          }
        : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(visibility === "visible" ? { isVisible: true } : {}),
      ...(visibility === "hidden" ? { isVisible: false } : {}),
      ...(availability === "available" ? { isAvailable: true } : {}),
      ...(availability === "unavailable" ? { isAvailable: false } : {}),
      ...(archived === "active" ? { isArchived: false } : {}),
      ...(archived === "archived" ? { isArchived: true } : {}),
    },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    take,
    skip,
    select: menuItemSelect,
  });
}

export function getMenuItemById(id: number) {
  return prisma.menuItem.findUnique({
    where: { id },
    select: menuItemSelect,
  });
}

export function createMenuItem(data: MenuItemInput) {
  return prisma.menuItem.create({
    data: {
      name: data.name,
      slug: data.slug,
      shortDescription: data.shortDescription,
      longDescription: data.longDescription,
      price: data.price,
      currency: data.currency,
      categoryId: data.categoryId,
      imageMediaId: data.imageMediaId,
      isVisible: data.isVisible,
      isAvailable: data.isAvailable,
      isFeatured: data.isFeatured,
      displayOrder: data.displayOrder,
    },
    select: menuItemSelect,
  });
}

export function updateMenuItem(id: number, data: MenuItemInput) {
  return prisma.menuItem.update({
    where: { id },
    data: {
      name: data.name,
      slug: data.slug,
      shortDescription: data.shortDescription,
      longDescription: data.longDescription,
      price: data.price,
      currency: data.currency,
      categoryId: data.categoryId,
      imageMediaId: data.imageMediaId,
      isVisible: data.isVisible,
      isAvailable: data.isAvailable,
      isFeatured: data.isFeatured,
      displayOrder: data.displayOrder,
    },
    select: menuItemSelect,
  });
}

export function setMenuItemFlags(
  id: number,
  flags: Partial<Pick<MenuItemRecord, "isVisible" | "isAvailable" | "isFeatured" | "isArchived">>,
) {
  return prisma.menuItem.update({
    where: { id },
    data: flags,
    select: menuItemSelect,
  });
}

export function updateMenuItemOrder(id: number, displayOrder: number) {
  return prisma.menuItem.update({
    where: { id },
    data: { displayOrder },
    select: menuItemSelect,
  });
}

export function countMenuItemsForCategory(categoryId: number) {
  return prisma.menuItem.count({ where: { categoryId } });
}

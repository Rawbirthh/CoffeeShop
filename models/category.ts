import { prisma } from "@/lib/prisma";
import type { CategoryInput } from "@/validations/category";

const categorySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  imageMediaId: true,
  isActive: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type CategoryRecord = {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageMediaId: number | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

export function listCategories({
  query,
  take = 100,
  skip = 0,
}: {
  query?: string;
  take?: number;
  skip?: number;
} = {}) {
  const trimmed = query?.trim();

  return prisma.menuCategory.findMany({
    where: trimmed
      ? {
          OR: [
            { name: { contains: trimmed } },
            { slug: { contains: trimmed } },
          ],
        }
      : undefined,
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    take,
    skip,
    select: categorySelect,
  });
}

export function getCategoryById(id: number) {
  return prisma.menuCategory.findUnique({
    where: { id },
    select: categorySelect,
  });
}

export function createCategory(data: CategoryInput) {
  return prisma.menuCategory.create({
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description,
      imageMediaId: data.imageMediaId,
      isActive: data.isActive,
      displayOrder: data.displayOrder,
    },
    select: categorySelect,
  });
}

export function updateCategory(id: number, data: CategoryInput) {
  return prisma.menuCategory.update({
    where: { id },
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description,
      imageMediaId: data.imageMediaId,
      isActive: data.isActive,
      displayOrder: data.displayOrder,
    },
    select: categorySelect,
  });
}

export function setCategoryActive(id: number, isActive: boolean) {
  return prisma.menuCategory.update({
    where: { id },
    data: { isActive },
    select: categorySelect,
  });
}

export function updateCategoryOrder(id: number, displayOrder: number) {
  return prisma.menuCategory.update({
    where: { id },
    data: { displayOrder },
    select: categorySelect,
  });
}

// Real reference count (Feature 8). Used to keep category deletion/deactivation rules honest.
export function countMenuItemsForCategory(categoryId: number) {
  return prisma.menuItem.count({ where: { categoryId } });
}

const publicMediaSelect = {
  storedFilename: true,
  altText: true,
} as const;

const publicMenuCategorySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  imageMedia: { select: publicMediaSelect },
  menuItems: {
    where: {
      isVisible: true,
      isArchived: false,
    },
    orderBy: [{ displayOrder: "asc" as const }, { name: "asc" as const }],
    select: {
      id: true,
      name: true,
      slug: true,
      shortDescription: true,
      price: true,
      currency: true,
      isAvailable: true,
      isSeasonalSpecial: true,
      highlightLabel: true,
      displayOrder: true,
      imageMedia: { select: publicMediaSelect },
    },
  },
};

export type PublicMenuMedia = {
  storedFilename: string;
  altText: string;
};

export type PublicMenuItem = {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  price: unknown; // Prisma Decimal; format at the edge
  currency: string;
  isAvailable: boolean;
  isSeasonalSpecial: boolean;
  highlightLabel: string;
  displayOrder: number;
  imageMedia: PublicMenuMedia | null;
};

export type PublicMenuCategory = {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageMedia: PublicMenuMedia | null;
  menuItems: PublicMenuItem[];
};

// Public-safe menu read: active categories only, with visible/non-archived items.
// No internal timestamps/admin-only flags/secrets.
export function getPublicMenuCategories() {
  return prisma.menuCategory.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: publicMenuCategorySelect,
  });
}

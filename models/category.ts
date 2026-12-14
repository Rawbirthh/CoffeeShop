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

// No MenuItem table exists yet (Feature 8). This guard point makes the
// "no hard delete of referenced category" rule explicit and testable.
export async function countMenuItemsForCategory(categoryId: number): Promise<number> {
  void categoryId;
  return 0;
}

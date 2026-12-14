import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    menuCategory: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    menuItem: {
      count: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  countMenuItemsForCategory,
  createCategory,
  getCategoryById,
  listCategories,
  setCategoryActive,
  updateCategory,
  updateCategoryOrder,
} from "@/models/category";

const sample = {
  name: "Hot Drinks",
  slug: "hot-drinks",
  description: "Warm drinks",
  imageMediaId: 2,
  isActive: true,
  displayOrder: 1,
};

describe("category model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists categories with bounded order and optional search", async () => {
    mockPrisma.menuCategory.findMany.mockResolvedValue([]);

    await listCategories({ query: "  hot  ", take: 20, skip: 5 });

    expect(mockPrisma.menuCategory.findMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { name: { contains: "hot" } },
          { slug: { contains: "hot" } },
        ],
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      take: 20,
      skip: 5,
      select: expect.any(Object),
    });
  });

  it("lists without a where filter when query is empty", async () => {
    mockPrisma.menuCategory.findMany.mockResolvedValue([]);

    await listCategories();

    expect(mockPrisma.menuCategory.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: undefined, take: 100, skip: 0 }),
    );
  });

  it("gets a category by id", async () => {
    mockPrisma.menuCategory.findUnique.mockResolvedValue({ id: 3 });

    await getCategoryById(3);

    expect(mockPrisma.menuCategory.findUnique).toHaveBeenCalledWith({
      where: { id: 3 },
      select: expect.any(Object),
    });
  });

  it("creates and updates category data", async () => {
    mockPrisma.menuCategory.create.mockResolvedValue({ id: 1 });
    mockPrisma.menuCategory.update.mockResolvedValue({ id: 1 });

    await createCategory(sample);
    expect(mockPrisma.menuCategory.create).toHaveBeenCalledWith({
      data: sample,
      select: expect.any(Object),
    });

    await updateCategory(1, { ...sample, name: "Cold Drinks", slug: "cold-drinks" });
    expect(mockPrisma.menuCategory.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { ...sample, name: "Cold Drinks", slug: "cold-drinks" },
      select: expect.any(Object),
    });
  });

  it("toggles active state and updates order", async () => {
    mockPrisma.menuCategory.update.mockResolvedValue({ id: 1 });

    await setCategoryActive(1, false);
    expect(mockPrisma.menuCategory.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { isActive: false },
      select: expect.any(Object),
    });

    await updateCategoryOrder(1, 9);
    expect(mockPrisma.menuCategory.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { displayOrder: 9 },
      select: expect.any(Object),
    });
  });

  it("counts menu items referencing a category", async () => {
    mockPrisma.menuItem.count.mockResolvedValue(4);

    await expect(countMenuItemsForCategory(7)).resolves.toBe(4);
    expect(mockPrisma.menuItem.count).toHaveBeenCalledWith({
      where: { categoryId: 7 },
    });
  });
});

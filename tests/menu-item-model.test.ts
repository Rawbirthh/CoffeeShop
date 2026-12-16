import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    menuItem: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  countMenuItemsForCategory,
  createMenuItem,
  getMenuItemById,
  getPublicFeaturedMenuItems,
  getPublicHighlightedMenuItems,
  listMenuItems,
  setMenuItemFlags,
  updateMenuItem,
  updateMenuItemOrder,
} from "@/models/menu-item";
import { MENU_ITEM_CURRENCY } from "@/validations/menu-item";

const sample = {
  name: "Cappuccino",
  slug: "cappuccino",
  shortDescription: "Espresso with milk foam",
  longDescription: "Classic cup.",
  price: "4.50",
  currency: MENU_ITEM_CURRENCY,
  categoryId: 2,
  imageMediaId: 9,
  isVisible: true,
  isAvailable: true,
  isFeatured: false,
  isSeasonalSpecial: true,
  highlightLabel: "Seasonal",
  displayOrder: 1,
};

describe("menu item model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists menu items with filters and bounded order", async () => {
    mockPrisma.menuItem.findMany.mockResolvedValue([]);

    await listMenuItems({
      query: "  cap  ",
      categoryId: 2,
      visibility: "visible",
      availability: "available",
      archived: "active",
      take: 50,
      skip: 10,
    });

    expect(mockPrisma.menuItem.findMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { name: { contains: "cap" } },
          { slug: { contains: "cap" } },
          { shortDescription: { contains: "cap" } },
        ],
        categoryId: 2,
        isVisible: true,
        isAvailable: true,
        isArchived: false,
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      take: 50,
      skip: 10,
      select: expect.any(Object),
    });
  });

  it("lists with default active filter only", async () => {
    mockPrisma.menuItem.findMany.mockResolvedValue([]);

    await listMenuItems();

    expect(mockPrisma.menuItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { isArchived: false },
        take: 200,
        skip: 0,
      }),
    );
  });

  it("gets a menu item by id", async () => {
    mockPrisma.menuItem.findUnique.mockResolvedValue({ id: 5 });

    await getMenuItemById(5);

    expect(mockPrisma.menuItem.findUnique).toHaveBeenCalledWith({
      where: { id: 5 },
      select: expect.any(Object),
    });
  });

  it("creates and updates menu items with explicit data", async () => {
    mockPrisma.menuItem.create.mockResolvedValue({ id: 1 });
    mockPrisma.menuItem.update.mockResolvedValue({ id: 1 });

    await createMenuItem(sample);
    expect(mockPrisma.menuItem.create).toHaveBeenCalledWith({
      data: sample,
      select: expect.any(Object),
    });

    await updateMenuItem(1, { ...sample, name: "Latte", slug: "latte" });
    expect(mockPrisma.menuItem.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { ...sample, name: "Latte", slug: "latte" },
      select: expect.any(Object),
    });
  });

  it("updates flags and display order", async () => {
    mockPrisma.menuItem.update.mockResolvedValue({ id: 1 });

    await setMenuItemFlags(1, { isVisible: false, isArchived: true });
    expect(mockPrisma.menuItem.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { isVisible: false, isArchived: true },
      select: expect.any(Object),
    });

    await updateMenuItemOrder(1, 7);
    expect(mockPrisma.menuItem.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { displayOrder: 7 },
      select: expect.any(Object),
    });
  });

  it("counts menu items for a category", async () => {
    mockPrisma.menuItem.count.mockResolvedValue(3);

    await expect(countMenuItemsForCategory(9)).resolves.toBe(3);
    expect(mockPrisma.menuItem.count).toHaveBeenCalledWith({ where: { categoryId: 9 } });
  });

  it("lists public highlighted menu items with safe eligibility filters", async () => {
    mockPrisma.menuItem.findMany.mockResolvedValue([]);

    await getPublicHighlightedMenuItems();

    expect(mockPrisma.menuItem.findMany).toHaveBeenCalledWith({
      where: {
        isSeasonalSpecial: true,
        isVisible: true,
        isArchived: false,
        category: { isActive: true },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        price: true,
        currency: true,
        isAvailable: true,
        displayOrder: true,
        isSeasonalSpecial: true,
        highlightLabel: true,
        imageMedia: { select: { storedFilename: true, altText: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });
  });

  it("lists public Featured items with safe eligibility filters and fields", async () => {
    mockPrisma.menuItem.findMany.mockResolvedValue([]);

    await getPublicFeaturedMenuItems();

    expect(mockPrisma.menuItem.findMany).toHaveBeenCalledWith({
      where: {
        isFeatured: true,
        isVisible: true,
        isArchived: false,
        category: { isActive: true },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        price: true,
        currency: true,
        isAvailable: true,
        imageMedia: { select: { id: true, storedFilename: true, altText: true } },
        category: { select: { name: true, slug: true } },
      },
    });
  });
});

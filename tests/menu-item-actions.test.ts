import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: mockRequireAdmin,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("@/models/category", () => ({
  getCategoryById: vi.fn(),
}));

vi.mock("@/models/media", () => ({
  getMediaById: vi.fn(),
}));

vi.mock("@/models/menu-item", () => ({
  createMenuItem: vi.fn(),
  getMenuItemById: vi.fn(),
  listMenuItems: vi.fn(),
  setMenuItemFlags: vi.fn(),
  updateMenuItem: vi.fn(),
  updateMenuItemOrder: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  archiveMenuItem,
  reorderMenuItem,
  saveMenuItem,
  toggleMenuItemAvailability,
  toggleMenuItemFeatured,
  toggleMenuItemVisibility,
  unarchiveMenuItem,
} from "@/actions/menu-item";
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
import { MENU_ITEM_CURRENCY } from "@/validations/menu-item";

function makeFormData(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

const validValues = {
  name: "Cappuccino",
  slug: "cappuccino",
  shortDescription: "Espresso with milk foam",
  longDescription: "Classic cup.",
  price: "4.50",
  currency: MENU_ITEM_CURRENCY,
  categoryId: "2",
  imageMediaId: "",
  highlightLabel: "Seasonal",
  isVisible: "on",
  isAvailable: "on",
  isSeasonalSpecial: "on",
  displayOrder: "1",
};

const sampleItem = {
  id: 10,
  name: "Cappuccino",
  slug: "cappuccino",
  shortDescription: "Espresso with milk foam",
  longDescription: "Classic cup.",
  price: "4.50" as never,
  currency: MENU_ITEM_CURRENCY,
  categoryId: 2,
  imageMediaId: null,
  isVisible: true,
  isAvailable: true,
  isFeatured: false,
  isSeasonalSpecial: false,
  highlightLabel: "",
  isArchived: false,
  displayOrder: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("menu item actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("rejects save when admin auth fails", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(saveMenuItem(null, makeFormData(validValues))).rejects.toThrow("unauthorized");
    expect(createMenuItem).not.toHaveBeenCalled();
  });

  it("returns validation errors for invalid input", async () => {
    const result = await saveMenuItem(
      null,
      makeFormData({ ...validValues, name: "", slug: "Bad Slug", price: "-1", categoryId: "0" }),
    );

    expect(result?.errors?.name?.[0]).toContain("required");
    expect(result?.errors?.slug?.[0]).toContain("lowercase");
    expect(result?.errors?.price?.[0]).toContain("valid amount");
    expect(result?.errors?.categoryId?.[0]).toContain("valid category");
    expect(createMenuItem).not.toHaveBeenCalled();
  });

  it("rejects missing category reference", async () => {
    vi.mocked(getCategoryById).mockResolvedValue(null);

    const result = await saveMenuItem(null, makeFormData(validValues));

    expect(result?.errors?.categoryId?.[0]).toContain("not found");
    expect(createMenuItem).not.toHaveBeenCalled();
  });

  it("rejects inactive category for a new assignment", async () => {
    vi.mocked(getCategoryById).mockResolvedValue({ id: 2, name: "Old", slug: "old", description: "", imageMediaId: null, isActive: false, displayOrder: 0, createdAt: new Date(), updatedAt: new Date() });

    const result = await saveMenuItem(null, makeFormData(validValues));

    expect(result?.errors?.categoryId?.[0]).toContain("active category");
    expect(createMenuItem).not.toHaveBeenCalled();
  });

  it("rejects missing image reference", async () => {
    vi.mocked(getCategoryById).mockResolvedValue({ id: 2, name: "Coffee", slug: "coffee", description: "", imageMediaId: null, isActive: true, displayOrder: 0, createdAt: new Date(), updatedAt: new Date() });
    vi.mocked(getMediaById).mockResolvedValue(null);

    const result = await saveMenuItem(null, makeFormData({ ...validValues, imageMediaId: "99" }));

    expect(getMediaById).toHaveBeenCalledWith(99);
    expect(result?.errors?.imageMediaId?.[0]).toContain("not found");
    expect(createMenuItem).not.toHaveBeenCalled();
  });

  it("creates a menu item and revalidates", async () => {
    vi.mocked(getCategoryById).mockResolvedValue({ id: 2, name: "Coffee", slug: "coffee", description: "", imageMediaId: null, isActive: true, displayOrder: 0, createdAt: new Date(), updatedAt: new Date() });
    vi.mocked(createMenuItem).mockResolvedValue(sampleItem);

    await expect(saveMenuItem(null, makeFormData(validValues))).rejects.toThrow("REDIRECT:/admin/menu-items");

    expect(createMenuItem).toHaveBeenCalledWith(expect.objectContaining({
      name: "Cappuccino",
      slug: "cappuccino",
      price: "4.50",
      currency: MENU_ITEM_CURRENCY,
      categoryId: 2,
      imageMediaId: null,
      highlightLabel: "Seasonal",
      isVisible: true,
      isAvailable: true,
      isFeatured: false,
      isSeasonalSpecial: true,
    }));
    expect(revalidatePath).toHaveBeenCalledWith("/admin/menu-items");
    expect(revalidatePath).toHaveBeenCalledWith("/menu");
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(redirect).toHaveBeenCalledWith("/admin/menu-items");
  });

  it("rejects invalid highlight label before any write", async () => {
    const result = await saveMenuItem(
      null,
      makeFormData({ ...validValues, highlightLabel: "a".repeat(41) }),
    );

    expect(result?.errors?.highlightLabel?.[0]).toContain("40 characters");
    expect(getCategoryById).not.toHaveBeenCalled();
    expect(createMenuItem).not.toHaveBeenCalled();
  });

  it("updates an existing item after verifying it exists", async () => {
    vi.mocked(getMenuItemById).mockResolvedValue(sampleItem);
    vi.mocked(getCategoryById).mockResolvedValue({ id: 2, name: "Coffee", slug: "coffee", description: "", imageMediaId: null, isActive: true, displayOrder: 0, createdAt: new Date(), updatedAt: new Date() });
    vi.mocked(updateMenuItem).mockResolvedValue({ ...sampleItem, name: "Latte" });

    await expect(saveMenuItem(null, makeFormData({ ...validValues, id: "10", name: "Latte" }))).rejects.toThrow(
      "REDIRECT:/admin/menu-items",
    );

    expect(getMenuItemById).toHaveBeenCalledWith(10);
    expect(updateMenuItem).toHaveBeenCalledWith(10, expect.objectContaining({ name: "Latte" }));
  });

  it("returns safe not-found error for missing item on update", async () => {
    vi.mocked(getMenuItemById).mockResolvedValue(null);

    const result = await saveMenuItem(null, makeFormData({ ...validValues, id: "55" }));

    expect(result?.errors?.form?.[0]).toContain("not found");
    expect(updateMenuItem).not.toHaveBeenCalled();
  });

  it("maps Prisma unique slug conflict to a field error", async () => {
    vi.mocked(getCategoryById).mockResolvedValue({ id: 2, name: "Coffee", slug: "coffee", description: "", imageMediaId: null, isActive: true, displayOrder: 0, createdAt: new Date(), updatedAt: new Date() });
    vi.mocked(createMenuItem).mockRejectedValue({ code: "P2002", meta: { target: ["slug"] } });

    const result = await saveMenuItem(null, makeFormData(validValues));

    expect(result?.errors?.slug?.[0]).toContain("already in use");
  });

  it("returns a safe generic error on database failure", async () => {
    vi.mocked(getCategoryById).mockResolvedValue({ id: 2, name: "Coffee", slug: "coffee", description: "", imageMediaId: null, isActive: true, displayOrder: 0, createdAt: new Date(), updatedAt: new Date() });
    vi.mocked(createMenuItem).mockRejectedValue(new Error("db down"));

    const result = await saveMenuItem(null, makeFormData(validValues));

    expect(result?.errors?.form?.[0]).toContain("Could not save the menu item");
    expect(result?.errors?.form?.[0]).not.toContain("db down");
  });

  it("toggles visibility/availability/featured and archives", async () => {
    vi.mocked(getMenuItemById).mockResolvedValue(sampleItem);
    vi.mocked(setMenuItemFlags).mockResolvedValue(sampleItem);

    await toggleMenuItemVisibility(makeFormData({ id: "10" }));
    expect(setMenuItemFlags).toHaveBeenCalledWith(10, { isVisible: false });

    await toggleMenuItemAvailability(makeFormData({ id: "10" }));
    expect(setMenuItemFlags).toHaveBeenCalledWith(10, { isAvailable: false });

    await toggleMenuItemFeatured(makeFormData({ id: "10" }));
    expect(setMenuItemFlags).toHaveBeenCalledWith(10, { isFeatured: true });

    await archiveMenuItem(makeFormData({ id: "10" }));
    expect(setMenuItemFlags).toHaveBeenCalledWith(10, { isArchived: true, isVisible: false });

    expect(revalidatePath).toHaveBeenCalledWith("/admin/menu-items");
  });

  it("unarchives an archived item as hidden for review", async () => {
    vi.mocked(getMenuItemById).mockResolvedValue({ ...sampleItem, isArchived: true, isVisible: false });
    vi.mocked(setMenuItemFlags).mockResolvedValue(sampleItem);

    await unarchiveMenuItem(makeFormData({ id: "10" }));

    expect(setMenuItemFlags).toHaveBeenCalledWith(10, { isArchived: false, isVisible: false });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/menu-items");
  });

  it("rejects invalid toggle/archive ids", async () => {
    await toggleMenuItemVisibility(makeFormData({ id: "bad" }));
    await toggleMenuItemAvailability(makeFormData({ id: "bad" }));
    await toggleMenuItemFeatured(makeFormData({ id: "bad" }));
    await archiveMenuItem(makeFormData({ id: "bad" }));
    await unarchiveMenuItem(makeFormData({ id: "bad" }));

    expect(setMenuItemFlags).not.toHaveBeenCalled();
  });

  it("reorders menu items by swapping display orders", async () => {
    vi.mocked(listMenuItems).mockResolvedValue([
      { ...sampleItem, id: 1, displayOrder: 0 },
      { ...sampleItem, id: 2, displayOrder: 1 },
    ]);

    await reorderMenuItem(makeFormData({ id: "2", direction: "up" }));

    expect(updateMenuItemOrder).toHaveBeenCalledWith(2, 0);
    expect(updateMenuItemOrder).toHaveBeenCalledWith(1, 1);
  });

  it("does nothing when reorder is at edge or invalid", async () => {
    vi.mocked(listMenuItems).mockResolvedValue([{ ...sampleItem, id: 1, displayOrder: 0 }]);
    await reorderMenuItem(makeFormData({ id: "1", direction: "up" }));
    expect(updateMenuItemOrder).not.toHaveBeenCalled();

    await reorderMenuItem(makeFormData({ id: "1", direction: "sideways" }));
    expect(updateMenuItemOrder).not.toHaveBeenCalled();
  });
});

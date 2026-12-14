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

vi.mock("@/models/media", () => ({
  getMediaById: vi.fn(),
}));

vi.mock("@/models/category", () => ({
  createCategory: vi.fn(),
  getCategoryById: vi.fn(),
  listCategories: vi.fn(),
  setCategoryActive: vi.fn(),
  updateCategory: vi.fn(),
  updateCategoryOrder: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { reorderCategory, saveCategory, toggleCategoryActive } from "@/actions/category";
import { getMediaById } from "@/models/media";
import {
  createCategory,
  getCategoryById,
  listCategories,
  setCategoryActive,
  updateCategory,
  updateCategoryOrder,
} from "@/models/category";

function makeFormData(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

const validValues = {
  name: "Hot Drinks",
  slug: "hot-drinks",
  description: "Warm and cozy",
  imageMediaId: "",
  isActive: "on",
  displayOrder: "1",
};

const sampleCategory = {
  id: 1,
  name: "Hot Drinks",
  slug: "hot-drinks",
  description: "Warm and cozy",
  imageMediaId: null,
  isActive: true,
  displayOrder: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("category actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("rejects save when admin auth fails", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(saveCategory(null, makeFormData(validValues))).rejects.toThrow("unauthorized");
    expect(createCategory).not.toHaveBeenCalled();
  });

  it("returns validation errors for invalid input", async () => {
    const result = await saveCategory(
      null,
      makeFormData({ ...validValues, name: "", slug: "Bad Slug", displayOrder: "-1" }),
    );

    expect(result?.errors?.name?.[0]).toContain("required");
    expect(result?.errors?.slug?.[0]).toContain("lowercase");
    expect(result?.errors?.displayOrder?.[0]).toContain("0 or greater");
    expect(createCategory).not.toHaveBeenCalled();
  });

  it("rejects a missing image reference", async () => {
    vi.mocked(getMediaById).mockResolvedValue(null);

    const result = await saveCategory(null, makeFormData({ ...validValues, imageMediaId: "99" }));

    expect(getMediaById).toHaveBeenCalledWith(99);
    expect(result?.errors?.imageMediaId?.[0]).toContain("not found");
    expect(createCategory).not.toHaveBeenCalled();
  });

  it("creates a category and revalidates", async () => {
    vi.mocked(createCategory).mockResolvedValue(sampleCategory);

    await expect(saveCategory(null, makeFormData(validValues))).rejects.toThrow("REDIRECT:/admin/categories");

    expect(createCategory).toHaveBeenCalledWith({
      name: "Hot Drinks",
      slug: "hot-drinks",
      description: "Warm and cozy",
      imageMediaId: null,
      isActive: true,
      displayOrder: 1,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/categories");
    expect(revalidatePath).toHaveBeenCalledWith("/menu");
    expect(redirect).toHaveBeenCalledWith("/admin/categories");
  });

  it("updates an existing category after verifying it exists", async () => {
    vi.mocked(getCategoryById).mockResolvedValue(sampleCategory);
    vi.mocked(updateCategory).mockResolvedValue({ ...sampleCategory, name: "Cold Drinks" });

    await expect(
      saveCategory(null, makeFormData({ ...validValues, id: "1", name: "Cold Drinks" })),
    ).rejects.toThrow("REDIRECT:/admin/categories");

    expect(getCategoryById).toHaveBeenCalledWith(1);
    expect(updateCategory).toHaveBeenCalledWith(1, expect.objectContaining({ name: "Cold Drinks" }));
    expect(redirect).toHaveBeenCalledWith("/admin/categories");
  });

  it("returns safe not-found error for missing category on update", async () => {
    vi.mocked(getCategoryById).mockResolvedValue(null);

    const result = await saveCategory(null, makeFormData({ ...validValues, id: "55" }));

    expect(result?.errors?.form?.[0]).toContain("not found");
    expect(updateCategory).not.toHaveBeenCalled();
  });

  it("maps Prisma unique slug conflict to a field error", async () => {
    vi.mocked(createCategory).mockRejectedValue({ code: "P2002", meta: { target: ["slug"] } });

    const result = await saveCategory(null, makeFormData(validValues));

    expect(result?.errors?.slug?.[0]).toContain("already in use");
    expect(result?.errors?.form).toBeUndefined();
  });

  it("returns a safe generic error on database failure", async () => {
    vi.mocked(createCategory).mockRejectedValue(new Error("db down"));

    const result = await saveCategory(null, makeFormData(validValues));

    expect(result?.errors?.form?.[0]).toContain("Could not save the category");
    expect(result?.errors?.form?.[0]).not.toContain("db down");
  });

  it("toggles category active state", async () => {
    vi.mocked(getCategoryById).mockResolvedValue(sampleCategory);
    vi.mocked(setCategoryActive).mockResolvedValue({ ...sampleCategory, isActive: false });

    await toggleCategoryActive(makeFormData({ id: "1" }));

    expect(setCategoryActive).toHaveBeenCalledWith(1, false);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/categories");
    expect(revalidatePath).toHaveBeenCalledWith("/menu");
  });

  it("rejects invalid toggle id", async () => {
    await toggleCategoryActive(makeFormData({ id: "bad" }));

    expect(setCategoryActive).not.toHaveBeenCalled();
  });

  it("reorders a category up by swapping display orders", async () => {
    vi.mocked(listCategories).mockResolvedValue([
      { ...sampleCategory, id: 1, displayOrder: 0 },
      { ...sampleCategory, id: 2, displayOrder: 1 },
    ]);

    await reorderCategory(makeFormData({ id: "2", direction: "up" }));

    expect(updateCategoryOrder).toHaveBeenCalledWith(2, 0);
    expect(updateCategoryOrder).toHaveBeenCalledWith(1, 1);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/categories");
  });

  it("does nothing when reordering at the edge", async () => {
    vi.mocked(listCategories).mockResolvedValue([{ ...sampleCategory, id: 1, displayOrder: 0 }]);

    await reorderCategory(makeFormData({ id: "1", direction: "up" }));

    expect(updateCategoryOrder).not.toHaveBeenCalled();
  });

  it("rejects invalid reorder payload", async () => {
    await reorderCategory(makeFormData({ id: "1", direction: "sideways" }));
    expect(updateCategoryOrder).not.toHaveBeenCalled();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ requireAdmin: mockRequireAdmin }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/models/media", () => ({ getMediaById: vi.fn() }));
vi.mock("@/models/page-metadata", () => ({ savePageMetadata: vi.fn() }));

import { savePageMetadataAction } from "@/actions/page-metadata";
import { getMediaById } from "@/models/media";
import { savePageMetadata } from "@/models/page-metadata";
import { revalidatePath } from "next/cache";

function makeFormData(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

const valid = {
  defaultMetaTitle: "CoffeeShop",
  defaultMetaDescription: "Fresh coffee.",
  defaultShareImageMediaId: "",
  page_home_title: "Home",
  page_home_description: "Home desc",
  page_home_socialImageMediaId: "",
  page_menu_title: "",
  page_menu_description: "",
  page_menu_socialImageMediaId: "",
  page_about_title: "",
  page_about_description: "",
  page_about_socialImageMediaId: "",
  page_gallery_title: "",
  page_gallery_description: "",
  page_gallery_socialImageMediaId: "",
  page_faq_title: "",
  page_faq_description: "",
  page_faq_socialImageMediaId: "",
  page_contact_title: "",
  page_contact_description: "",
  page_contact_socialImageMediaId: "",
};

describe("savePageMetadataAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("rejects when admin auth fails", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(savePageMetadataAction(null, makeFormData(valid))).rejects.toThrow("unauthorized");
    expect(savePageMetadata).not.toHaveBeenCalled();
  });

  it("returns validation errors for invalid input", async () => {
    const result = await savePageMetadataAction(
      null,
      makeFormData({ ...valid, defaultMetaTitle: "a".repeat(121), page_home_socialImageMediaId: "-2" }),
    );

    expect(result?.errors?.defaultMetaTitle?.[0]).toContain("120");
    expect(savePageMetadata).not.toHaveBeenCalled();
  });

  it("rejects missing media references", async () => {
    vi.mocked(getMediaById).mockResolvedValue(null);

    const result = await savePageMetadataAction(
      null,
      makeFormData({ ...valid, defaultShareImageMediaId: "77" }),
    );

    expect(result?.errors?.defaultShareImageMediaId?.[0]).toContain("not found");
    expect(savePageMetadata).not.toHaveBeenCalled();
  });

  it("saves valid metadata and revalidates public/admin paths", async () => {
    vi.mocked(getMediaById).mockResolvedValue({ id: 1 } as never);
    vi.mocked(savePageMetadata).mockResolvedValue(undefined);

    const result = await savePageMetadataAction(
      null,
      makeFormData({ ...valid, defaultShareImageMediaId: "1", page_home_socialImageMediaId: "1" }),
    );

    expect(savePageMetadata).toHaveBeenCalledWith(expect.objectContaining({
      defaultMetaTitle: "CoffeeShop",
      defaultShareImageMediaId: 1,
    }));
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(revalidatePath).toHaveBeenCalledWith("/menu");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/metadata");
    expect(result?.success).toBe("Page metadata saved.");
  });

  it("returns a safe error when the database write fails", async () => {
    vi.mocked(savePageMetadata).mockRejectedValue(new Error("db down"));

    const result = await savePageMetadataAction(null, makeFormData(valid));

    expect(result?.errors?.form?.[0]).toContain("Could not save page metadata");
    expect(result?.errors?.form?.[0]).not.toContain("db down");
  });
});

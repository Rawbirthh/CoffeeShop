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

vi.mock("@/models/media", () => ({
  getMediaById: vi.fn(),
}));

vi.mock("@/models/site-settings", () => ({
  updateSiteSettings: vi.fn(),
}));

import { saveSiteSettings } from "@/actions/site-settings";
import { getMediaById } from "@/models/media";
import { updateSiteSettings } from "@/models/site-settings";
import { revalidatePath } from "next/cache";

function makeFormData(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

const validValues = {
  siteName: "CoffeeShop",
  tagline: "Fresh coffee daily",
  logoMediaId: "",
  faviconMediaId: "",
  primaryColor: "#6B4F3A",
  accentColor: "",
};

describe("saveSiteSettings action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("rejects when admin auth fails", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(saveSiteSettings(null, makeFormData(validValues))).rejects.toThrow("unauthorized");
    expect(updateSiteSettings).not.toHaveBeenCalled();
  });

  it("returns validation errors for invalid input", async () => {
    const result = await saveSiteSettings(
      null,
      makeFormData({
        ...validValues,
        siteName: "",
        primaryColor: "red; background:url(//evil)",
      }),
    );

    expect(result?.errors?.siteName?.[0]).toContain("required");
    expect(result?.errors?.primaryColor?.[0]).toContain("hex");
    expect(updateSiteSettings).not.toHaveBeenCalled();
  });

  it("rejects a missing logo media reference", async () => {
    vi.mocked(getMediaById).mockResolvedValue(null);

    const result = await saveSiteSettings(
      null,
      makeFormData({ ...validValues, logoMediaId: "99" }),
    );

    expect(getMediaById).toHaveBeenCalledWith(99);
    expect(result?.errors?.logoMediaId?.[0]).toContain("not found");
    expect(updateSiteSettings).not.toHaveBeenCalled();
  });

  it("saves valid settings and revalidates public/admin paths", async () => {
    vi.mocked(getMediaById).mockResolvedValue({
      id: 5,
      originalFilename: "logo.png",
      storedFilename: "logo.png",
      mimeType: "image/png",
      sizeBytes: 100,
      altText: "Logo",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(updateSiteSettings).mockResolvedValue({
      id: 1,
      siteName: "CoffeeShop",
      tagline: "Fresh coffee daily",
      logoMediaId: 5,
      faviconMediaId: null,
      defaultMetaTitle: "",
      defaultMetaDescription: "",
      defaultShareImageMediaId: null,
      primaryColor: "#6B4F3A",
      accentColor: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await saveSiteSettings(
      null,
      makeFormData({ ...validValues, logoMediaId: "5" }),
    );

    expect(updateSiteSettings).toHaveBeenCalledWith({
      siteName: "CoffeeShop",
      tagline: "Fresh coffee daily",
      logoMediaId: 5,
      faviconMediaId: null,
      primaryColor: "#6B4F3A",
      accentColor: null,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/settings");
    expect(result?.success).toBe("Site settings saved.");
  });

  it("returns a safe error when the database write fails", async () => {
    vi.mocked(updateSiteSettings).mockRejectedValue(new Error("db down"));

    const result = await saveSiteSettings(null, makeFormData(validValues));

    expect(result?.errors?.form?.[0]).toContain("Could not save site settings");
    expect(result?.errors?.form?.[0]).not.toContain("db down");
  });
});

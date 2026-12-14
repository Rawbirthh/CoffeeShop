import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    siteSettings: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  defaultPublicSiteSettings,
  getOrCreateSiteSettings,
  getPublicSiteSettings,
} from "@/models/site-settings";

describe("site settings model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns safe defaults when no settings row exists", async () => {
    mockPrisma.siteSettings.findUnique.mockResolvedValue(null);

    const result = await getPublicSiteSettings();

    expect(result).toEqual(defaultPublicSiteSettings);
  });

  it("returns only public-safe settings fields", async () => {
    mockPrisma.siteSettings.findUnique.mockResolvedValue({
      siteName: "Moon Bean",
      tagline: "Night coffee",
      primaryColor: "#112233",
      accentColor: null,
      logoMedia: { id: 2, storedFilename: "logo.webp", altText: "Moon Bean logo" },
      faviconMedia: null,
      defaultMetaTitle: "Moon Bean Coffee",
      defaultMetaDescription: "Best coffee at night.",
      defaultShareImage: { id: 9, storedFilename: "share.webp", altText: "Moon Bean share" },
    });

    const result = await getPublicSiteSettings();

    expect(result).toEqual({
      siteName: "Moon Bean",
      tagline: "Night coffee",
      primaryColor: "#112233",
      accentColor: null,
      logoMedia: { id: 2, storedFilename: "logo.webp", altText: "Moon Bean logo" },
      faviconMedia: null,
      defaultMetaTitle: "Moon Bean Coffee",
      defaultMetaDescription: "Best coffee at night.",
      defaultShareImage: { id: 9, storedFilename: "share.webp", altText: "Moon Bean share" },
    });
    expect(result).not.toHaveProperty("logoMediaId");
    expect(result).not.toHaveProperty("defaultShareImageMediaId");
    expect(result).not.toHaveProperty("createdAt");
  });

  it("creates default singleton settings when missing", async () => {
    mockPrisma.siteSettings.upsert.mockResolvedValue({
      id: 1,
      siteName: "CoffeeShop",
      tagline: "",
      logoMediaId: null,
      faviconMediaId: null,
      primaryColor: null,
      accentColor: null,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });

    const result = await getOrCreateSiteSettings();

    expect(mockPrisma.siteSettings.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        create: { id: 1 },
        update: {},
      }),
    );
    expect(result.siteName).toBe("CoffeeShop");
  });
});

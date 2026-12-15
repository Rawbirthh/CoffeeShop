import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    siteSettings: { upsert: vi.fn() },
    pageMetadata: { findMany: vi.fn(), findUnique: vi.fn(), upsert: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

import { getPageMetadataForAdmin, getPublicPageMetadataByKey, savePageMetadata } from "@/models/page-metadata";

describe("page metadata model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns admin metadata with defaults for missing page rows", async () => {
    mockPrisma.siteSettings.upsert.mockResolvedValue({
      defaultMetaTitle: "CoffeeShop",
      defaultMetaDescription: "Desc",
      defaultShareImageMediaId: null,
      defaultShareImage: null,
    });
    mockPrisma.pageMetadata.findMany.mockResolvedValue([
      { pageKey: "home", title: "Home", description: "", socialImageMediaId: 2, socialImage: { id: 2, storedFilename: "a.webp", altText: "A" } },
    ]);

    const result = await getPageMetadataForAdmin();

    expect(result.defaultMetaTitle).toBe("CoffeeShop");
    expect(result.pages).toHaveLength(6);
    expect(result.pages.find((p) => p.pageKey === "home")?.title).toBe("Home");
    expect(result.pages.find((p) => p.pageKey === "faq")?.title).toBe("");
    expect(result.pages.find((p) => p.pageKey === "menu")?.title).toBe("");
  });

  it("returns public-safe page metadata by key", async () => {
    mockPrisma.pageMetadata.findUnique.mockResolvedValue({
      pageKey: "about",
      title: "About us",
      description: "Story",
      socialImage: { id: 3, storedFilename: "s.webp", altText: "Share" },
    });

    const result = await getPublicPageMetadataByKey("about");

    expect(result).toEqual({
      pageKey: "about",
      title: "About us",
      description: "Story",
      socialImage: { id: 3, storedFilename: "s.webp", altText: "Share" },
    });
    expect(result).not.toHaveProperty("socialImageMediaId");
    expect(result).not.toHaveProperty("createdAt");
  });

  it("returns null for unsupported public key", async () => {
    const result = await getPublicPageMetadataByKey("admin" as never);
    expect(result).toBeNull();
    expect(mockPrisma.pageMetadata.findUnique).not.toHaveBeenCalled();
  });

  it("saves default metadata and page rows in a transaction", async () => {
    const tx = {
      siteSettings: { upsert: vi.fn() },
      pageMetadata: { upsert: vi.fn() },
    };
    mockPrisma.$transaction.mockImplementation(async (cb: (t: typeof tx) => Promise<void>) => cb(tx));

    await savePageMetadata({
      defaultMetaTitle: "CoffeeShop",
      defaultMetaDescription: "Desc",
      defaultShareImageMediaId: 9,
      pages: [
        { pageKey: "home", title: "Home", description: "H", socialImageMediaId: 1 },
        { pageKey: "menu", title: "", description: "", socialImageMediaId: null },
        { pageKey: "about", title: "", description: "", socialImageMediaId: null },
        { pageKey: "gallery", title: "", description: "", socialImageMediaId: null },
        { pageKey: "faq", title: "", description: "", socialImageMediaId: null },
        { pageKey: "contact", title: "", description: "", socialImageMediaId: null },
      ],
    });

    expect(tx.siteSettings.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 1 },
      update: expect.objectContaining({ defaultMetaTitle: "CoffeeShop", defaultShareImageMediaId: 9 }),
    }));
    expect(tx.pageMetadata.upsert).toHaveBeenCalledTimes(6);
    expect(tx.pageMetadata.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { pageKey: "home" },
      update: expect.objectContaining({ title: "Home", socialImageMediaId: 1 }),
    }));
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    siteSettings: { count: vi.fn() },
    menuCategory: { count: vi.fn() },
    menuItem: { count: vi.fn() },
    homepageContent: { count: vi.fn() },
    aboutContent: { count: vi.fn() },
    aboutSection: { count: vi.fn() },
    galleryEntry: { count: vi.fn() },
    pageMetadata: { count: vi.fn() },
    testimonial: { count: vi.fn() },
    announcement: { count: vi.fn() },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import { countMediaReferences } from "@/models/media";

describe("countMediaReferences", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("counts site settings, menu, homepage, about, gallery, metadata, testimonial, and announcement image references", async () => {
    mockPrisma.siteSettings.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1);
    mockPrisma.menuCategory.count.mockResolvedValue(2);
    mockPrisma.menuItem.count.mockResolvedValue(3);
    mockPrisma.homepageContent.count.mockResolvedValue(1);
    mockPrisma.aboutContent.count.mockResolvedValue(1);
    mockPrisma.aboutSection.count.mockResolvedValue(2);
    mockPrisma.galleryEntry.count.mockResolvedValue(4);
    mockPrisma.pageMetadata.count.mockResolvedValue(2);
    mockPrisma.testimonial.count.mockResolvedValue(1);
    mockPrisma.announcement.count.mockResolvedValue(2);

    const total = await countMediaReferences(7);

    expect(mockPrisma.siteSettings.count).toHaveBeenCalledWith({ where: { logoMediaId: 7 } });
    expect(mockPrisma.siteSettings.count).toHaveBeenCalledWith({ where: { faviconMediaId: 7 } });
    expect(mockPrisma.siteSettings.count).toHaveBeenCalledWith({ where: { defaultShareImageMediaId: 7 } });
    expect(mockPrisma.menuCategory.count).toHaveBeenCalledWith({ where: { imageMediaId: 7 } });
    expect(mockPrisma.menuItem.count).toHaveBeenCalledWith({ where: { imageMediaId: 7 } });
    expect(mockPrisma.homepageContent.count).toHaveBeenCalledWith({
      where: { OR: [{ heroImageMediaId: 7 }, { introImageMediaId: 7 }] },
    });
    expect(mockPrisma.aboutContent.count).toHaveBeenCalledWith({ where: { heroImageMediaId: 7 } });
    expect(mockPrisma.aboutSection.count).toHaveBeenCalledWith({ where: { imageMediaId: 7 } });
    expect(mockPrisma.galleryEntry.count).toHaveBeenCalledWith({ where: { imageMediaId: 7 } });
    expect(mockPrisma.pageMetadata.count).toHaveBeenCalledWith({ where: { socialImageMediaId: 7 } });
    expect(mockPrisma.testimonial.count).toHaveBeenCalledWith({ where: { imageMediaId: 7 } });
    expect(mockPrisma.announcement.count).toHaveBeenCalledWith({ where: { imageMediaId: 7 } });
    expect(total).toBe(20);
  });
});

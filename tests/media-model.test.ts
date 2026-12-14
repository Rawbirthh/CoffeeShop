import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    siteSettings: { count: vi.fn() },
    menuCategory: { count: vi.fn() },
    menuItem: { count: vi.fn() },
    homepageContent: { count: vi.fn() },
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

  it("counts site settings, category, menu item, and homepage image references", async () => {
    mockPrisma.siteSettings.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    mockPrisma.menuCategory.count.mockResolvedValue(2);
    mockPrisma.menuItem.count.mockResolvedValue(3);
    mockPrisma.homepageContent.count.mockResolvedValue(1);

    const total = await countMediaReferences(7);

    expect(mockPrisma.siteSettings.count).toHaveBeenCalledWith({ where: { logoMediaId: 7 } });
    expect(mockPrisma.siteSettings.count).toHaveBeenCalledWith({ where: { faviconMediaId: 7 } });
    expect(mockPrisma.menuCategory.count).toHaveBeenCalledWith({ where: { imageMediaId: 7 } });
    expect(mockPrisma.menuItem.count).toHaveBeenCalledWith({ where: { imageMediaId: 7 } });
    expect(mockPrisma.homepageContent.count).toHaveBeenCalledWith({
      where: { OR: [{ heroImageMediaId: 7 }, { introImageMediaId: 7 }] },
    });
    expect(total).toBe(7);
  });
});

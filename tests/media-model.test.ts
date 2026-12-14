import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    siteSettings: { count: vi.fn() },
    menuCategory: { count: vi.fn() },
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

  it("counts site settings and category image references", async () => {
    mockPrisma.siteSettings.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    mockPrisma.menuCategory.count.mockResolvedValue(2);

    const total = await countMediaReferences(7);

    expect(mockPrisma.siteSettings.count).toHaveBeenCalledWith({ where: { logoMediaId: 7 } });
    expect(mockPrisma.siteSettings.count).toHaveBeenCalledWith({ where: { faviconMediaId: 7 } });
    expect(mockPrisma.menuCategory.count).toHaveBeenCalledWith({ where: { imageMediaId: 7 } });
    expect(total).toBe(3);
  });
});

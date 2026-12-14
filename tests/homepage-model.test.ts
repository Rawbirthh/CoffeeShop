import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    homepageContent: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    homepageFeaturedItem: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  getOrCreateHomepageContent,
  getPublicHomepageContent,
  updateHomepageContent,
} from "@/models/homepage";

const sampleInput = {
  heroHeadline: "Brewed for slow mornings",
  heroSubheadline: "Specialty coffee, fresh pastries, and a place to settle in.",
  heroImageMediaId: 3,
  primaryCtaLabel: "View menu",
  primaryCtaHref: "/menu",
  secondaryCtaLabel: "",
  secondaryCtaHref: "",
  heroVisible: true,
  heroDisplayOrder: 0,
  announcementText: "Now serving seasonal drinks.",
  announcementLinkLabel: "See what's new",
  announcementLinkHref: "/menu",
  announcementVisible: true,
  announcementDisplayOrder: 1,
  featuredHeading: "Featured drinks",
  featuredVisible: true,
  featuredDisplayOrder: 2,
  featuredMenuItemIds: [5, 2],
  introHeading: "Made with care",
  introBody: "We source thoughtfully.",
  introImageMediaId: 4,
  introVisible: true,
  introDisplayOrder: 3,
};

describe("homepage model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (callback: (tx: typeof mockPrisma) => unknown) =>
      callback(mockPrisma),
    );
  });

  it("getOrCreateHomepageContent upserts singleton id=1", async () => {
    mockPrisma.homepageContent.upsert.mockResolvedValue({ id: 1, featuredItems: [] });

    await getOrCreateHomepageContent();

    expect(mockPrisma.homepageContent.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        create: { id: 1 },
        update: {},
      }),
    );
  });

  it("updateHomepageContent upserts singleton and replaces featured rows in order", async () => {
    mockPrisma.homepageContent.upsert.mockResolvedValue({ id: 1 });
    mockPrisma.homepageFeaturedItem.deleteMany.mockResolvedValue({ count: 1 });
    mockPrisma.homepageFeaturedItem.createMany.mockResolvedValue({ count: 2 });
    mockPrisma.homepageContent.findUniqueOrThrow.mockResolvedValue({ id: 1, featuredItems: [] });

    await updateHomepageContent(sampleInput);

    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
    expect(mockPrisma.homepageContent.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        update: expect.objectContaining({ heroHeadline: sampleInput.heroHeadline }),
        create: expect.objectContaining({ id: 1, heroHeadline: sampleInput.heroHeadline }),
      }),
    );
    expect(mockPrisma.homepageFeaturedItem.deleteMany).toHaveBeenCalledWith({ where: { homepageId: 1 } });
    expect(mockPrisma.homepageFeaturedItem.createMany).toHaveBeenCalledWith({
      data: [
        { homepageId: 1, menuItemId: 5, displayOrder: 0 },
        { homepageId: 1, menuItemId: 2, displayOrder: 1 },
      ],
    });
    expect(mockPrisma.homepageContent.findUniqueOrThrow).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 1 } }),
    );
  });

  it("getPublicHomepageContent returns safe defaults when missing", async () => {
    mockPrisma.homepageContent.findUnique.mockResolvedValue(null);

    const result = await getPublicHomepageContent();

    expect(result.heroHeadline).toBe("");
    expect(result.featuredItems).toEqual([]);
    expect(result.heroVisible).toBe(true);
  });

  it("getPublicHomepageContent maps eligible featured items only from query result", async () => {
    mockPrisma.homepageContent.findUnique.mockResolvedValue({
      heroHeadline: "Hello",
      heroSubheadline: "Sub",
      primaryCtaLabel: "Menu",
      primaryCtaHref: "/menu",
      secondaryCtaLabel: "",
      secondaryCtaHref: "",
      heroVisible: true,
      heroDisplayOrder: 0,
      announcementText: "",
      announcementLinkLabel: "",
      announcementLinkHref: "",
      announcementVisible: false,
      announcementDisplayOrder: 1,
      featuredHeading: "Featured",
      featuredVisible: true,
      featuredDisplayOrder: 2,
      introHeading: "",
      introBody: "",
      introVisible: false,
      introDisplayOrder: 3,
      heroImage: null,
      introImage: null,
      featuredItems: [
        {
          displayOrder: 0,
          menuItem: {
            id: 5,
            name: "Latte",
            slug: "latte",
            shortDescription: "Smooth",
            price: "4.50",
            currency: "USD",
            isAvailable: true,
            displayOrder: 0,
            category: { name: "Coffee", slug: "coffee" },
            imageMedia: { id: 1, storedFilename: "a.jpg", altText: "Latte" },
          },
        },
      ],
    });

    const result = await getPublicHomepageContent();

    expect(mockPrisma.homepageContent.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        select: expect.objectContaining({
          featuredItems: expect.objectContaining({
            where: {
              menuItem: {
                isVisible: true,
                isArchived: false,
                category: { isActive: true },
              },
            },
          }),
        }),
      }),
    );
    expect(result.featuredItems).toEqual([
      expect.objectContaining({ id: 5, name: "Latte", isAvailable: true }),
    ]);
  });
});

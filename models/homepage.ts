import { prisma } from "@/lib/prisma";
import { getPublicFeaturedMenuItems } from "@/models/menu-item";
import type { HomepageContentInput } from "@/validations/homepage";

const homepageFeaturedItemSelect = {
  id: true,
  menuItemId: true,
  displayOrder: true,
} as const;

const homepageContentSelect = {
  id: true,
  heroHeadline: true,
  heroSubheadline: true,
  heroImageMediaId: true,
  primaryCtaLabel: true,
  primaryCtaHref: true,
  secondaryCtaLabel: true,
  secondaryCtaHref: true,
  heroVisible: true,
  heroDisplayOrder: true,
  announcementText: true,
  announcementLinkLabel: true,
  announcementLinkHref: true,
  announcementVisible: true,
  announcementDisplayOrder: true,
  featuredHeading: true,
  featuredVisible: true,
  featuredDisplayOrder: true,
  introHeading: true,
  introBody: true,
  introImageMediaId: true,
  introVisible: true,
  introDisplayOrder: true,
  featuredItems: {
    orderBy: { displayOrder: "asc" as const },
    select: homepageFeaturedItemSelect,
  },
} as const;

const publicMediaSelect = {
  id: true,
  storedFilename: true,
  altText: true,
} as const;

const publicHomepageContentSelect = {
  heroHeadline: true,
  heroSubheadline: true,
  primaryCtaLabel: true,
  primaryCtaHref: true,
  secondaryCtaLabel: true,
  secondaryCtaHref: true,
  heroVisible: true,
  heroDisplayOrder: true,
  announcementText: true,
  announcementLinkLabel: true,
  announcementLinkHref: true,
  announcementVisible: true,
  announcementDisplayOrder: true,
  featuredHeading: true,
  featuredVisible: true,
  featuredDisplayOrder: true,
  introHeading: true,
  introBody: true,
  introVisible: true,
  introDisplayOrder: true,
  heroImage: { select: publicMediaSelect },
  introImage: { select: publicMediaSelect },
  featuredItems: {
    where: {
      menuItem: {
        isVisible: true,
        isArchived: false,
        category: { isActive: true },
      },
    },
    orderBy: { displayOrder: "asc" as const },
    select: {
      displayOrder: true,
      menuItem: {
        select: {
          id: true,
          name: true,
          slug: true,
          shortDescription: true,
          price: true,
          currency: true,
          isAvailable: true,
          displayOrder: true,
          category: { select: { name: true, slug: true } },
          imageMedia: { select: publicMediaSelect },
        },
      },
    },
  },
} as const;

export type HomepageContentRecord = {
  id: number;
  heroHeadline: string;
  heroSubheadline: string;
  heroImageMediaId: number | null;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  heroVisible: boolean;
  heroDisplayOrder: number;
  announcementText: string;
  announcementLinkLabel: string;
  announcementLinkHref: string;
  announcementVisible: boolean;
  announcementDisplayOrder: number;
  featuredHeading: string;
  featuredVisible: boolean;
  featuredDisplayOrder: number;
  introHeading: string;
  introBody: string;
  introImageMediaId: number | null;
  introVisible: boolean;
  introDisplayOrder: number;
  featuredItems: Array<{ id: number; menuItemId: number; displayOrder: number }>;
};

export type PublicHomepageMedia = {
  id: number;
  storedFilename: string;
  altText: string;
};

export type PublicHomepageFeaturedItem = {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  price: unknown; // Prisma Decimal; format at the edge
  currency: string;
  isAvailable: boolean;
  imageMedia: PublicHomepageMedia | null;
  category: { name: string; slug: string };
};

export type PublicHomepageContent = {
  heroHeadline: string;
  heroSubheadline: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  heroVisible: boolean;
  heroDisplayOrder: number;
  announcementText: string;
  announcementLinkLabel: string;
  announcementLinkHref: string;
  announcementVisible: boolean;
  announcementDisplayOrder: number;
  featuredHeading: string;
  featuredVisible: boolean;
  featuredDisplayOrder: number;
  introHeading: string;
  introBody: string;
  introVisible: boolean;
  introDisplayOrder: number;
  heroImage: PublicHomepageMedia | null;
  introImage: PublicHomepageMedia | null;
  featuredItems: PublicHomepageFeaturedItem[];
};

export const defaultPublicHomepageContent: PublicHomepageContent = {
  heroHeadline: "",
  heroSubheadline: "",
  primaryCtaLabel: "",
  primaryCtaHref: "",
  secondaryCtaLabel: "",
  secondaryCtaHref: "",
  heroVisible: true,
  heroDisplayOrder: 0,
  announcementText: "",
  announcementLinkLabel: "",
  announcementLinkHref: "",
  announcementVisible: false,
  announcementDisplayOrder: 1,
  featuredHeading: "Featured drinks",
  featuredVisible: true,
  featuredDisplayOrder: 2,
  introHeading: "",
  introBody: "",
  introVisible: false,
  introDisplayOrder: 3,
  heroImage: null,
  introImage: null,
  featuredItems: [],
};

export function getHomepageContent() {
  return prisma.homepageContent.findUnique({
    where: { id: 1 },
    select: homepageContentSelect,
  });
}

export async function getOrCreateHomepageContent(): Promise<HomepageContentRecord> {
  return prisma.homepageContent.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
    select: homepageContentSelect,
  });
}

function homepageData(data: HomepageContentInput) {
  return {
    heroHeadline: data.heroHeadline,
    heroSubheadline: data.heroSubheadline,
    heroImageMediaId: data.heroImageMediaId,
    primaryCtaLabel: data.primaryCtaLabel,
    primaryCtaHref: data.primaryCtaHref,
    secondaryCtaLabel: data.secondaryCtaLabel,
    secondaryCtaHref: data.secondaryCtaHref,
    heroVisible: data.heroVisible,
    heroDisplayOrder: data.heroDisplayOrder,
    announcementText: data.announcementText,
    announcementLinkLabel: data.announcementLinkLabel,
    announcementLinkHref: data.announcementLinkHref,
    announcementVisible: data.announcementVisible,
    announcementDisplayOrder: data.announcementDisplayOrder,
    featuredHeading: data.featuredHeading,
    featuredVisible: data.featuredVisible,
    featuredDisplayOrder: data.featuredDisplayOrder,
    introHeading: data.introHeading,
    introBody: data.introBody,
    introImageMediaId: data.introImageMediaId,
    introVisible: data.introVisible,
    introDisplayOrder: data.introDisplayOrder,
  };
}

export async function updateHomepageContent(
  data: HomepageContentInput,
): Promise<HomepageContentRecord> {
  return prisma.$transaction(async (tx) => {
    await tx.homepageContent.upsert({
      where: { id: 1 },
      update: homepageData(data),
      create: { id: 1, ...homepageData(data) },
      select: { id: true },
    });

    await tx.homepageFeaturedItem.deleteMany({ where: { homepageId: 1 } });

    if (data.featuredMenuItemIds.length > 0) {
      await tx.homepageFeaturedItem.createMany({
        data: data.featuredMenuItemIds.map((menuItemId, index) => ({
          homepageId: 1,
          menuItemId,
          displayOrder: index,
        })),
      });
    }

    return tx.homepageContent.findUniqueOrThrow({
      where: { id: 1 },
      select: homepageContentSelect,
    });
  });
}

// Public-safe read: no internal timestamps, no secrets, no hidden/ineligible menu items.
// Used by the admin action to validate selected featured items server-side.
export function getEligibleFeaturedMenuItemsByIds(ids: number[]) {
  if (ids.length === 0) return Promise.resolve([]);

  return prisma.menuItem.findMany({
    where: {
      id: { in: ids },
      isVisible: true,
      isArchived: false,
      category: { isActive: true },
    },
    select: {
      id: true,
    },
  });
}

// Admin selection list: only items that are safe to feature publicly.
export function listEligibleFeaturedMenuItems() {
  return prisma.menuItem.findMany({
    where: {
      isVisible: true,
      isArchived: false,
      category: { isActive: true },
    },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    take: 200,
    select: {
      id: true,
      name: true,
      shortDescription: true,
      price: true,
      currency: true,
      isAvailable: true,
      category: { select: { name: true } },
      imageMedia: { select: { id: true, storedFilename: true, altText: true } },
    },
  });
}

// Curated (Homepage page) picks keep their saved order; the per-item Featured
// checkbox adds anything else. Deduplicate by id so an item appears only once.
function mergeFeaturedItems(
  curated: PublicHomepageFeaturedItem[],
  flagged: PublicHomepageFeaturedItem[],
): PublicHomepageFeaturedItem[] {
  const seen = new Set<number>();
  const merged: PublicHomepageFeaturedItem[] = [];
  for (const item of [...curated, ...flagged]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    merged.push(item);
  }
  return merged;
}

export async function getPublicHomepageContent(): Promise<PublicHomepageContent> {
  const [content, flagged] = await Promise.all([
    prisma.homepageContent.findUnique({
      where: { id: 1 },
      select: publicHomepageContentSelect,
    }),
    getPublicFeaturedMenuItems(),
  ]);

  if (!content) {
    return { ...defaultPublicHomepageContent, featuredItems: mergeFeaturedItems([], flagged) };
  }

  return {
    heroHeadline: content.heroHeadline,
    heroSubheadline: content.heroSubheadline,
    primaryCtaLabel: content.primaryCtaLabel,
    primaryCtaHref: content.primaryCtaHref,
    secondaryCtaLabel: content.secondaryCtaLabel,
    secondaryCtaHref: content.secondaryCtaHref,
    heroVisible: content.heroVisible,
    heroDisplayOrder: content.heroDisplayOrder,
    announcementText: content.announcementText,
    announcementLinkLabel: content.announcementLinkLabel,
    announcementLinkHref: content.announcementLinkHref,
    announcementVisible: content.announcementVisible,
    announcementDisplayOrder: content.announcementDisplayOrder,
    featuredHeading: content.featuredHeading,
    featuredVisible: content.featuredVisible,
    featuredDisplayOrder: content.featuredDisplayOrder,
    introHeading: content.introHeading,
    introBody: content.introBody,
    introVisible: content.introVisible,
    introDisplayOrder: content.introDisplayOrder,
    heroImage: content.heroImage,
    introImage: content.introImage,
    featuredItems: mergeFeaturedItems(
      content.featuredItems.map((entry) => ({
        id: entry.menuItem.id,
        name: entry.menuItem.name,
        slug: entry.menuItem.slug,
        shortDescription: entry.menuItem.shortDescription,
        price: entry.menuItem.price,
        currency: entry.menuItem.currency,
        isAvailable: entry.menuItem.isAvailable,
        imageMedia: entry.menuItem.imageMedia,
        category: entry.menuItem.category,
      })),
      flagged,
    ),
  };
}

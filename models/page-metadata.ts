import { prisma } from "@/lib/prisma";
import {
  PAGE_METADATA_KEYS,
  type PageMetadataInput,
  type PageMetadataKey,
} from "@/validations/page-metadata";

const publicMediaSelect = {
  id: true,
  storedFilename: true,
  altText: true,
} as const;

const adminPageMetadataSelect = {
  pageKey: true,
  title: true,
  description: true,
  socialImageMediaId: true,
  socialImage: { select: publicMediaSelect },
} as const;

const publicPageMetadataSelect = {
  pageKey: true,
  title: true,
  description: true,
  socialImage: { select: publicMediaSelect },
} as const;

const adminDefaultMetadataSelect = {
  defaultMetaTitle: true,
  defaultMetaDescription: true,
  defaultShareImageMediaId: true,
  defaultShareImage: { select: publicMediaSelect },
} as const;

export type PublicMetadataImage = {
  id: number;
  storedFilename: string;
  altText: string;
};

export type AdminPageMetadataEntry = {
  pageKey: PageMetadataKey;
  title: string;
  description: string;
  socialImageMediaId: number | null;
  socialImage: PublicMetadataImage | null;
};

export type AdminPageMetadata = {
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  defaultShareImageMediaId: number | null;
  defaultShareImage: PublicMetadataImage | null;
  pages: AdminPageMetadataEntry[];
};

export type PublicPageMetadata = {
  pageKey: PageMetadataKey;
  title: string;
  description: string;
  socialImage: PublicMetadataImage | null;
};

function emptyAdminEntry(pageKey: PageMetadataKey): AdminPageMetadataEntry {
  return {
    pageKey,
    title: "",
    description: "",
    socialImageMediaId: null,
    socialImage: null,
  };
}

function normalizeAdminEntry(
  entry: {
    pageKey: string;
    title: string;
    description: string;
    socialImageMediaId: number | null;
    socialImage: PublicMetadataImage | null;
  },
): AdminPageMetadataEntry | null {
  if (!PAGE_METADATA_KEYS.includes(entry.pageKey as PageMetadataKey)) return null;
  return {
    pageKey: entry.pageKey as PageMetadataKey,
    title: entry.title,
    description: entry.description,
    socialImageMediaId: entry.socialImageMediaId,
    socialImage: entry.socialImage,
  };
}

export async function getPageMetadataForAdmin(): Promise<AdminPageMetadata> {
  const [settings, rows] = await Promise.all([
    prisma.siteSettings.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
      select: adminDefaultMetadataSelect,
    }),
    prisma.pageMetadata.findMany({
      where: { pageKey: { in: [...PAGE_METADATA_KEYS] } },
      select: adminPageMetadataSelect,
    }),
  ]);

  const byKey = new Map<PageMetadataKey, AdminPageMetadataEntry>();
  for (const row of rows) {
    const normalized = normalizeAdminEntry(row);
    if (normalized) byKey.set(normalized.pageKey, normalized);
  }

  return {
    defaultMetaTitle: settings.defaultMetaTitle,
    defaultMetaDescription: settings.defaultMetaDescription,
    defaultShareImageMediaId: settings.defaultShareImageMediaId,
    defaultShareImage: settings.defaultShareImage,
    pages: PAGE_METADATA_KEYS.map((key) => byKey.get(key) ?? emptyAdminEntry(key)),
  };
}

export async function getPublicPageMetadataByKey(
  pageKey: PageMetadataKey,
): Promise<PublicPageMetadata | null> {
  if (!PAGE_METADATA_KEYS.includes(pageKey)) return null;

  const row = await prisma.pageMetadata.findUnique({
    where: { pageKey },
    select: publicPageMetadataSelect,
  });

  if (!row) return null;

  return {
    pageKey,
    title: row.title,
    description: row.description,
    socialImage: row.socialImage,
  };
}

export async function getPublicMetadataMap(): Promise<Partial<Record<PageMetadataKey, PublicPageMetadata>>> {
  const rows = await prisma.pageMetadata.findMany({
    where: { pageKey: { in: [...PAGE_METADATA_KEYS] } },
    select: publicPageMetadataSelect,
  });

  const map: Partial<Record<PageMetadataKey, PublicPageMetadata>> = {};
  for (const row of rows) {
    if (!PAGE_METADATA_KEYS.includes(row.pageKey as PageMetadataKey)) continue;
    const key = row.pageKey as PageMetadataKey;
    map[key] = {
      pageKey: key,
      title: row.title,
      description: row.description,
      socialImage: row.socialImage,
    };
  }
  return map;
}

export async function savePageMetadata(data: PageMetadataInput): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.siteSettings.upsert({
      where: { id: 1 },
      update: {
        defaultMetaTitle: data.defaultMetaTitle,
        defaultMetaDescription: data.defaultMetaDescription,
        defaultShareImageMediaId: data.defaultShareImageMediaId,
      },
      create: {
        id: 1,
        defaultMetaTitle: data.defaultMetaTitle,
        defaultMetaDescription: data.defaultMetaDescription,
        defaultShareImageMediaId: data.defaultShareImageMediaId,
      },
    });

    for (const page of data.pages) {
      await tx.pageMetadata.upsert({
        where: { pageKey: page.pageKey },
        update: {
          title: page.title,
          description: page.description,
          socialImageMediaId: page.socialImageMediaId,
        },
        create: {
          pageKey: page.pageKey,
          title: page.title,
          description: page.description,
          socialImageMediaId: page.socialImageMediaId,
        },
      });
    }
  });
}

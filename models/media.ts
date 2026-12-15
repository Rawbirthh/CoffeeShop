import { prisma } from "@/lib/prisma";

const mediaSelect = {
  id: true,
  originalFilename: true,
  storedFilename: true,
  mimeType: true,
  sizeBytes: true,
  altText: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type MediaRecord = {
  id: number;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  createdAt: Date;
  updatedAt: Date;
};

export function listMedia({ take = 100, skip = 0 }: { take?: number; skip?: number } = {}) {
  return prisma.media.findMany({
    orderBy: { createdAt: "desc" },
    take,
    skip,
    select: mediaSelect,
  });
}

export function getMediaById(id: number) {
  return prisma.media.findUnique({
    where: { id },
    select: mediaSelect,
  });
}

export function getMediaByStoredFilename(storedFilename: string) {
  return prisma.media.findUnique({
    where: { storedFilename },
    select: mediaSelect,
  });
}

export function createMedia(data: {
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
}) {
  return prisma.media.create({ data, select: mediaSelect });
}

export function updateMediaAlt(id: number, altText: string) {
  return prisma.media.update({
    where: { id },
    data: { altText },
    select: mediaSelect,
  });
}

export function replaceMediaFile(
  id: number,
  data: {
    originalFilename: string;
    storedFilename: string;
    mimeType: string;
    sizeBytes: number;
  },
) {
  return prisma.media.update({
    where: { id },
    data,
    select: mediaSelect,
  });
}

export function deleteMedia(id: number) {
  return prisma.media.delete({ where: { id }, select: mediaSelect });
}

// Counts references from content that uses this media. Delete is blocked when > 0.
export async function countMediaReferences(id: number): Promise<number> {
  const [
    logoCount,
    faviconCount,
    defaultShareCount,
    categoryImageCount,
    menuItemImageCount,
    homepageImageCount,
    aboutHeroImageCount,
    aboutSectionImageCount,
    galleryEntryCount,
    pageMetadataImageCount,
    testimonialImageCount,
    announcementImageCount,
  ] = await Promise.all([
    prisma.siteSettings.count({ where: { logoMediaId: id } }),
    prisma.siteSettings.count({ where: { faviconMediaId: id } }),
    prisma.siteSettings.count({ where: { defaultShareImageMediaId: id } }),
    prisma.menuCategory.count({ where: { imageMediaId: id } }),
    prisma.menuItem.count({ where: { imageMediaId: id } }),
    prisma.homepageContent.count({
      where: { OR: [{ heroImageMediaId: id }, { introImageMediaId: id }] },
    }),
    prisma.aboutContent.count({ where: { heroImageMediaId: id } }),
    prisma.aboutSection.count({ where: { imageMediaId: id } }),
    prisma.galleryEntry.count({ where: { imageMediaId: id } }),
    prisma.pageMetadata.count({ where: { socialImageMediaId: id } }),
    prisma.testimonial.count({ where: { imageMediaId: id } }),
    prisma.announcement.count({ where: { imageMediaId: id } }),
  ]);

  return (
    logoCount +
    faviconCount +
    defaultShareCount +
    categoryImageCount +
    menuItemImageCount +
    homepageImageCount +
    aboutHeroImageCount +
    aboutSectionImageCount +
    galleryEntryCount +
    pageMetadataImageCount +
    testimonialImageCount +
    announcementImageCount
  );
}

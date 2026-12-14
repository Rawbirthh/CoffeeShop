import { prisma } from "@/lib/prisma";
import type { GalleryEntryInput } from "@/validations/gallery";

const galleryEntrySelect = {
  id: true,
  imageMediaId: true,
  caption: true,
  altText: true,
  isVisible: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type GalleryEntryRecord = {
  id: number;
  imageMediaId: number;
  caption: string;
  altText: string;
  isVisible: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

const publicGalleryEntrySelect = {
  id: true,
  caption: true,
  altText: true,
  displayOrder: true,
  imageMedia: {
    select: {
      storedFilename: true,
      altText: true,
    },
  },
} as const;

export type PublicGalleryEntry = {
  id: number;
  caption: string;
  altText: string;
  displayOrder: number;
  imageMedia: {
    storedFilename: string;
    altText: string;
  };
};

export function listGalleryEntries({
  take = 200,
  skip = 0,
}: {
  take?: number;
  skip?: number;
} = {}) {
  return prisma.galleryEntry.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    take,
    skip,
    select: galleryEntrySelect,
  });
}

export function getGalleryEntryById(id: number) {
  return prisma.galleryEntry.findUnique({
    where: { id },
    select: galleryEntrySelect,
  });
}

export function createGalleryEntry(data: GalleryEntryInput) {
  return prisma.galleryEntry.create({
    data: {
      imageMediaId: data.imageMediaId,
      caption: data.caption,
      altText: data.altText,
      isVisible: data.isVisible,
      displayOrder: data.displayOrder,
    },
    select: galleryEntrySelect,
  });
}

export function updateGalleryEntry(id: number, data: GalleryEntryInput) {
  return prisma.galleryEntry.update({
    where: { id },
    data: {
      imageMediaId: data.imageMediaId,
      caption: data.caption,
      altText: data.altText,
      isVisible: data.isVisible,
      displayOrder: data.displayOrder,
    },
    select: galleryEntrySelect,
  });
}

export function setGalleryEntryVisible(id: number, isVisible: boolean) {
  return prisma.galleryEntry.update({
    where: { id },
    data: { isVisible },
    select: galleryEntrySelect,
  });
}

export function updateGalleryEntryOrder(id: number, displayOrder: number) {
  return prisma.galleryEntry.update({
    where: { id },
    data: { displayOrder },
    select: galleryEntrySelect,
  });
}

// Deletes only the gallery entry row. Media rows/files are never deleted here.
export function deleteGalleryEntry(id: number) {
  return prisma.galleryEntry.delete({ where: { id }, select: galleryEntrySelect });
}

// Public-safe read: visible entries only, in saved order, with safe image fields.
export function getPublicGalleryEntries() {
  return prisma.galleryEntry.findMany({
    where: { isVisible: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    select: publicGalleryEntrySelect,
  });
}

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

// Future features (site settings, menu items, gallery) will add reference checks
// here before allowing delete. For now no other table references Media.
export async function countMediaReferences(_id: number): Promise<number> {
  return 0;
}

import { prisma } from "@/lib/prisma";
import type { AnnouncementInput } from "@/validations/announcement";

const announcementSelect = {
  id: true,
  title: true,
  description: true,
  eventDateText: true,
  imageMediaId: true,
  ctaLabel: true,
  ctaHref: true,
  isVisible: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type AnnouncementRecord = {
  id: number;
  title: string;
  description: string;
  eventDateText: string;
  imageMediaId: number | null;
  ctaLabel: string;
  ctaHref: string;
  isVisible: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

const publicAnnouncementSelect = {
  id: true,
  title: true,
  description: true,
  eventDateText: true,
  ctaLabel: true,
  ctaHref: true,
  displayOrder: true,
  imageMedia: {
    select: {
      storedFilename: true,
      altText: true,
    },
  },
} as const;

export type PublicAnnouncement = {
  id: number;
  title: string;
  description: string;
  eventDateText: string;
  ctaLabel: string;
  ctaHref: string;
  displayOrder: number;
  imageMedia: {
    storedFilename: string;
    altText: string;
  } | null;
};

export function listAnnouncements({
  take = 200,
  skip = 0,
}: {
  take?: number;
  skip?: number;
} = {}) {
  return prisma.announcement.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    take,
    skip,
    select: announcementSelect,
  });
}

export function getAnnouncementById(id: number) {
  return prisma.announcement.findUnique({
    where: { id },
    select: announcementSelect,
  });
}

export function createAnnouncement(data: AnnouncementInput) {
  return prisma.announcement.create({
    data: {
      title: data.title,
      description: data.description,
      eventDateText: data.eventDateText,
      imageMediaId: data.imageMediaId,
      ctaLabel: data.ctaLabel,
      ctaHref: data.ctaHref,
      isVisible: data.isVisible,
      displayOrder: data.displayOrder,
    },
    select: announcementSelect,
  });
}

export function updateAnnouncement(id: number, data: AnnouncementInput) {
  return prisma.announcement.update({
    where: { id },
    data: {
      title: data.title,
      description: data.description,
      eventDateText: data.eventDateText,
      imageMediaId: data.imageMediaId,
      ctaLabel: data.ctaLabel,
      ctaHref: data.ctaHref,
      isVisible: data.isVisible,
      displayOrder: data.displayOrder,
    },
    select: announcementSelect,
  });
}

export function setAnnouncementVisible(id: number, isVisible: boolean) {
  return prisma.announcement.update({
    where: { id },
    data: { isVisible },
    select: announcementSelect,
  });
}

export function updateAnnouncementOrder(id: number, displayOrder: number) {
  return prisma.announcement.update({
    where: { id },
    data: { displayOrder },
    select: announcementSelect,
  });
}

// Deletes only the announcement row. Media rows/files are never deleted here.
export function deleteAnnouncement(id: number) {
  return prisma.announcement.delete({ where: { id }, select: announcementSelect });
}

// Public-safe read: visible announcements only, in saved order, with safe image fields.
export function getPublicAnnouncements() {
  return prisma.announcement.findMany({
    where: { isVisible: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    select: publicAnnouncementSelect,
  });
}

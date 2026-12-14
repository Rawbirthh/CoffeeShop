import { prisma } from "@/lib/prisma";
import type { ShopContactInput } from "@/validations/shop-contact";
import { DAY_LABELS } from "@/validations/shop-contact";

export { DAY_LABELS };

const openingHourSelect = {
  dayOfWeek: true,
  isClosed: true,
  openTime: true,
  closeTime: true,
} as const;

const shopContactSelect = {
  id: true,
  phone: true,
  email: true,
  address: true,
  mapUrl: true,
  facebookUrl: true,
  instagramUrl: true,
  tiktokUrl: true,
  xUrl: true,
  timezone: true,
  temporaryNoticeEnabled: true,
  temporaryNotice: true,
  createdAt: true,
  updatedAt: true,
  openingHours: {
    select: openingHourSelect,
    orderBy: { dayOfWeek: "asc" as const },
  },
} as const;

const publicShopContactSelect = {
  phone: true,
  email: true,
  address: true,
  mapUrl: true,
  facebookUrl: true,
  instagramUrl: true,
  tiktokUrl: true,
  xUrl: true,
  timezone: true,
  temporaryNoticeEnabled: true,
  temporaryNotice: true,
  openingHours: {
    select: openingHourSelect,
    orderBy: { dayOfWeek: "asc" as const },
  },
} as const;

export type OpeningHourRecord = {
  dayOfWeek: number;
  isClosed: boolean;
  openTime: string | null;
  closeTime: string | null;
};

export type ShopContactRecord = {
  id: number;
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  xUrl: string;
  timezone: string;
  temporaryNoticeEnabled: boolean;
  temporaryNotice: string;
  createdAt: Date;
  updatedAt: Date;
  openingHours: OpeningHourRecord[];
};

export type PublicOpeningHour = {
  dayOfWeek: number;
  label: string;
  isClosed: boolean;
  openTime: string | null;
  closeTime: string | null;
};

export type PublicShopContact = {
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  xUrl: string;
  timezone: string;
  temporaryNotice: string | null;
  openingHours: PublicOpeningHour[];
};

export const DEFAULT_TIMEZONE = "UTC";

function defaultOpeningHours(): OpeningHourRecord[] {
  return DAY_LABELS.map((_, dayOfWeek) => ({
    dayOfWeek,
    isClosed: true,
    openTime: null,
    closeTime: null,
  }));
}

export const defaultPublicShopContact: PublicShopContact = {
  phone: "",
  email: "",
  address: "",
  mapUrl: "",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  xUrl: "",
  timezone: DEFAULT_TIMEZONE,
  temporaryNotice: null,
  openingHours: defaultOpeningHours().map((hour) => ({
    ...hour,
    label: DAY_LABELS[hour.dayOfWeek],
  })),
};

function normalizeHours(hours: OpeningHourRecord[]): OpeningHourRecord[] {
  const byDay = new Map(hours.map((hour) => [hour.dayOfWeek, hour]));
  return DAY_LABELS.map((_, dayOfWeek) => {
    const found = byDay.get(dayOfWeek);
    if (!found) {
      return { dayOfWeek, isClosed: true, openTime: null, closeTime: null };
    }
    return {
      dayOfWeek: found.dayOfWeek,
      isClosed: found.isClosed,
      openTime: found.isClosed ? null : found.openTime,
      closeTime: found.isClosed ? null : found.closeTime,
    };
  });
}

function toPublicShopContact(record: {
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  xUrl: string;
  timezone: string;
  temporaryNoticeEnabled: boolean;
  temporaryNotice: string;
  openingHours: OpeningHourRecord[];
}): PublicShopContact {
  const hours = normalizeHours(record.openingHours);
  const notice =
    record.temporaryNoticeEnabled && record.temporaryNotice.trim() !== ""
      ? record.temporaryNotice
      : null;

  return {
    phone: record.phone,
    email: record.email,
    address: record.address,
    mapUrl: record.mapUrl,
    facebookUrl: record.facebookUrl,
    instagramUrl: record.instagramUrl,
    tiktokUrl: record.tiktokUrl,
    xUrl: record.xUrl,
    timezone: record.timezone || DEFAULT_TIMEZONE,
    temporaryNotice: notice,
    openingHours: hours.map((hour) => ({
      ...hour,
      label: DAY_LABELS[hour.dayOfWeek],
    })),
  };
}

export async function getShopContact(): Promise<ShopContactRecord | null> {
  const record = await prisma.shopContact.findUnique({
    where: { id: 1 },
    select: shopContactSelect,
  });
  if (!record) return null;
  return { ...record, openingHours: normalizeHours(record.openingHours) };
}

export async function getOrCreateShopContact(): Promise<ShopContactRecord> {
  const existing = await getShopContact();
  if (existing) return existing;

  await prisma.shopContact.create({
    data: {
      id: 1,
      timezone: DEFAULT_TIMEZONE,
      openingHours: {
        create: defaultOpeningHours().map((hour) => ({
          dayOfWeek: hour.dayOfWeek,
          isClosed: hour.isClosed,
          openTime: hour.openTime,
          closeTime: hour.closeTime,
        })),
      },
    },
  });

  const created = await getShopContact();
  if (!created) {
    throw new Error("Failed to create shop contact record");
  }
  return created;
}

export async function updateShopContact(data: ShopContactInput): Promise<ShopContactRecord> {
  await prisma.$transaction(async (tx) => {
    await tx.shopContact.upsert({
      where: { id: 1 },
      update: {
        phone: data.phone,
        email: data.email,
        address: data.address,
        mapUrl: data.mapUrl,
        facebookUrl: data.facebookUrl,
        instagramUrl: data.instagramUrl,
        tiktokUrl: data.tiktokUrl,
        xUrl: data.xUrl,
        timezone: data.timezone,
        temporaryNoticeEnabled: data.temporaryNoticeEnabled,
        temporaryNotice: data.temporaryNotice,
      },
      create: {
        id: 1,
        phone: data.phone,
        email: data.email,
        address: data.address,
        mapUrl: data.mapUrl,
        facebookUrl: data.facebookUrl,
        instagramUrl: data.instagramUrl,
        tiktokUrl: data.tiktokUrl,
        xUrl: data.xUrl,
        timezone: data.timezone,
        temporaryNoticeEnabled: data.temporaryNoticeEnabled,
        temporaryNotice: data.temporaryNotice,
      },
    });

    for (const hour of data.hours) {
      await tx.openingHour.upsert({
        where: {
          shopContactId_dayOfWeek: { shopContactId: 1, dayOfWeek: hour.dayOfWeek },
        },
        update: {
          isClosed: hour.isClosed,
          openTime: hour.isClosed ? null : hour.openTime,
          closeTime: hour.isClosed ? null : hour.closeTime,
        },
        create: {
          shopContactId: 1,
          dayOfWeek: hour.dayOfWeek,
          isClosed: hour.isClosed,
          openTime: hour.isClosed ? null : hour.openTime,
          closeTime: hour.isClosed ? null : hour.closeTime,
        },
      });
    }
  });

  const updated = await getShopContact();
  if (!updated) {
    throw new Error("Failed to load shop contact after update");
  }
  return updated;
}

// Public-safe read: no internal timestamps, no secrets, no admin-only fields.
export async function getPublicShopContact(): Promise<PublicShopContact> {
  const record = await prisma.shopContact.findUnique({
    where: { id: 1 },
    select: publicShopContactSelect,
  });

  if (!record) return defaultPublicShopContact;
  return toPublicShopContact(record);
}

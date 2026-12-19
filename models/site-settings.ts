import { prisma } from "@/lib/prisma";
import type { SiteSettingsInput } from "@/validations/site-settings";

const siteSettingsSelect = {
  id: true,
  siteName: true,
  tagline: true,
  logoMediaId: true,
  faviconMediaId: true,
  defaultMetaTitle: true,
  defaultMetaDescription: true,
  defaultShareImageMediaId: true,
  primaryColor: true,
  accentColor: true,
  createdAt: true,
  updatedAt: true,
} as const;

const publicMediaSelect = {
  id: true,
  storedFilename: true,
  altText: true,
} as const;

const publicSiteSettingsSelect = {
  siteName: true,
  tagline: true,
  primaryColor: true,
  accentColor: true,
  logoMedia: { select: publicMediaSelect },
  faviconMedia: { select: publicMediaSelect },
  defaultMetaTitle: true,
  defaultMetaDescription: true,
  defaultShareImage: { select: publicMediaSelect },
} as const;

export type SiteSettingsRecord = {
  id: number;
  siteName: string;
  tagline: string;
  logoMediaId: number | null;
  faviconMediaId: number | null;
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  defaultShareImageMediaId: number | null;
  primaryColor: string | null;
  accentColor: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type PublicMediaRef = {
  id: number;
  storedFilename: string;
  altText: string;
};

export type PublicSiteSettings = {
  siteName: string;
  tagline: string;
  primaryColor: string | null;
  accentColor: string | null;
  logoMedia: PublicMediaRef | null;
  faviconMedia: PublicMediaRef | null;
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  defaultShareImage: PublicMediaRef | null;
};

export const DEFAULT_SITE_NAME = "CoffeeShop";

export const defaultPublicSiteSettings: PublicSiteSettings = {
  siteName: DEFAULT_SITE_NAME,
  tagline: "",
  primaryColor: null,
  accentColor: null,
  logoMedia: null,
  faviconMedia: null,
  defaultMetaTitle: "",
  defaultMetaDescription: "",
  defaultShareImage: null,
};

export function getSiteSettings() {
  return prisma.siteSettings
    .findUnique({
      where: { id: 1 },
      select: siteSettingsSelect,
    })
    .catch((error: unknown) => {
      // TEMP DEBUG — remove after diagnosing the production connection failure.
      console.error(
        "DB_DEBUG_CAUSE",
        JSON.stringify(
          (error as { meta?: { driverAdapterError?: { cause?: unknown } } })?.meta
            ?.driverAdapterError?.cause ?? (error as Error)?.message,
        ),
      );
      throw error;
    });
}

export async function getOrCreateSiteSettings(): Promise<SiteSettingsRecord> {
  return prisma.siteSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
    select: siteSettingsSelect,
  });
}

export async function updateSiteSettings(data: SiteSettingsInput): Promise<SiteSettingsRecord> {
  return prisma.siteSettings.upsert({
    where: { id: 1 },
    update: {
      siteName: data.siteName,
      tagline: data.tagline,
      logoMediaId: data.logoMediaId,
      faviconMediaId: data.faviconMediaId,
      primaryColor: data.primaryColor,
      accentColor: data.accentColor,
    },
    create: {
      id: 1,
      siteName: data.siteName,
      tagline: data.tagline,
      logoMediaId: data.logoMediaId,
      faviconMediaId: data.faviconMediaId,
      primaryColor: data.primaryColor,
      accentColor: data.accentColor,
    },
    select: siteSettingsSelect,
  });
}

// Public-safe read: no internal timestamps, no secrets, no admin-only fields.
export async function getPublicSiteSettings(): Promise<PublicSiteSettings> {
  const settings = await prisma.siteSettings
    .findUnique({
      where: { id: 1 },
      select: publicSiteSettingsSelect,
    })
    .catch((error: unknown) => {
      // TEMP DEBUG — remove after diagnosing the production connection failure.
      console.error(
        "DB_DEBUG_CAUSE",
        JSON.stringify(
          (error as { meta?: { driverAdapterError?: { cause?: unknown } } })?.meta
            ?.driverAdapterError?.cause ?? (error as Error)?.message,
        ),
      );
      throw error;
    });

  if (!settings) return defaultPublicSiteSettings;

  return {
    siteName: settings.siteName || DEFAULT_SITE_NAME,
    tagline: settings.tagline,
    primaryColor: settings.primaryColor,
    accentColor: settings.accentColor,
    logoMedia: settings.logoMedia,
    faviconMedia: settings.faviconMedia,
    defaultMetaTitle: settings.defaultMetaTitle,
    defaultMetaDescription: settings.defaultMetaDescription,
    defaultShareImage: settings.defaultShareImage,
  };
}

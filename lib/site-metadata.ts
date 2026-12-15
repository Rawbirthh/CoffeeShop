import type { Metadata } from "next";

export type PublicMetadataImage = {
  storedFilename: string;
  altText: string;
};

export type PublicMetadataRecord = {
  title: string;
  description: string;
  socialImage: PublicMetadataImage | null;
};

export type MetadataFallback = {
  title: string;
  description: string;
  image?: PublicMetadataImage | null;
};

export const EMPTY_PUBLIC_METADATA: PublicMetadataRecord = {
  title: "",
  description: "",
  socialImage: null,
};

function clean(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

export function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

export function getSiteUrl(): string | null {
  const raw = process.env.SITE_URL?.trim();
  if (!raw) return null;

  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function resolveMetadataText(
  ...values: Array<string | null | undefined>
): string {
  for (const value of values) {
    const cleaned = clean(value);
    if (cleaned) return cleaned;
  }
  return "";
}

export function buildPageMetadata({
  page,
  defaultMeta,
  fallback,
  siteName,
  path,
}: {
  page: PublicMetadataRecord | null | undefined;
  defaultMeta: PublicMetadataRecord | null | undefined;
  fallback: MetadataFallback;
  siteName: string;
  path: "/" | "/menu" | "/about" | "/gallery" | "/faq" | "/contact";
}): Metadata {
  const title = resolveMetadataText(page?.title, fallback.title, defaultMeta?.title, siteName);
  const description = resolveMetadataText(
    page?.description,
    fallback.description,
    defaultMeta?.description,
  );
  const image = page?.socialImage ?? fallback.image ?? defaultMeta?.socialImage ?? null;
  const imageUrl = image ? mediaPath(image.storedFilename) : null;
  const siteUrl = getSiteUrl();

  const metadata: Metadata = {
    // Home uses absolute title so the root template doesn't produce "CoffeeShop | CoffeeShop".
    title: path === "/" ? { absolute: title } : title,
    description: description || undefined,
    alternates: siteUrl ? { canonical: path } : undefined,
    openGraph: {
      type: "website",
      siteName,
      title,
      description: description || undefined,
      url: siteUrl ? path : undefined,
      images: imageUrl
        ? [
            {
              url: imageUrl,
              alt: image?.altText || title,
            },
          ]
        : undefined,
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title,
      description: description || undefined,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };

  return metadata;
}

export function buildRootMetadata({
  defaultMeta,
  siteName,
  tagline,
  favicon,
}: {
  defaultMeta: PublicMetadataRecord | null | undefined;
  siteName: string;
  tagline: string;
  favicon: PublicMetadataImage | null;
}): Metadata {
  const title = resolveMetadataText(defaultMeta?.title, siteName);
  const description = resolveMetadataText(defaultMeta?.description, tagline);
  const image = defaultMeta?.socialImage ?? null;
  const imageUrl = image ? mediaPath(image.storedFilename) : null;
  const siteUrl = getSiteUrl();

  return {
    metadataBase: siteUrl ? new URL(siteUrl) : undefined,
    title: {
      default: title,
      template: `%s | ${siteName}`,
    },
    description: description || undefined,
    icons: favicon ? { icon: [{ url: mediaPath(favicon.storedFilename) }] } : undefined,
    openGraph: {
      type: "website",
      siteName,
      title,
      description: description || undefined,
      url: siteUrl ? "/" : undefined,
      images: imageUrl
        ? [
            {
              url: imageUrl,
              alt: image?.altText || title,
            },
          ]
        : undefined,
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title,
      description: description || undefined,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

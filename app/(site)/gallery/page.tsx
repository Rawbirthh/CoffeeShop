import type { Metadata } from "next";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { Reveal } from "@/components/site/reveal";
import { getPublicGalleryEntries } from "@/models/gallery";
import { getPublicPageMetadataByKey } from "@/models/page-metadata";
import { getPublicSiteSettings } from "@/models/site-settings";
import { buildPageMetadata } from "@/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, pageMeta] = await Promise.all([
    getPublicSiteSettings(),
    getPublicPageMetadataByKey("gallery"),
  ]);

  return buildPageMetadata({
    page: pageMeta,
    defaultMeta: {
      title: settings.defaultMetaTitle,
      description: settings.defaultMetaDescription,
      socialImage: settings.defaultShareImage,
    },
    fallback: {
      title: "Gallery",
      description: `Photos from ${settings.siteName}. Take a look at our coffee, space, and everyday moments.`,
    },
    siteName: settings.siteName,
    path: "/gallery",
  });
}

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

export default async function GalleryPage() {
  const [settings, entries] = await Promise.all([
    getPublicSiteSettings(),
    getPublicGalleryEntries(),
  ]);

  const images = entries.map((entry) => ({
    id: entry.id,
    src: mediaPath(entry.imageMedia.storedFilename),
    alt: entry.altText,
    caption: entry.caption,
  }));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:gap-16 lg:px-8 lg:py-20">
      <Reveal className="max-w-3xl space-y-5">
        <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Gallery
        </h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
          {settings.tagline || `A few moments from ${settings.siteName}.`}
        </p>
      </Reveal>

      {images.length === 0 ? (
        <section className="rounded-2xl border border-dashed bg-secondary/30 px-6 py-14 text-center sm:px-10">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">Photos coming soon</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
            We&apos;re gathering photos of our coffee shop. Please check back soon.
          </p>
        </section>
      ) : (
        <section aria-label="Gallery photos">
          <GalleryGrid items={images} />
        </section>
      )}
    </div>
  );
}

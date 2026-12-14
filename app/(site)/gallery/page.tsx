import type { Metadata } from "next";
import Image from "next/image";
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:gap-14 lg:px-8 lg:py-20">
      <Reveal className="max-w-3xl space-y-5" y={20}>
        <p className="text-sm font-medium tracking-wide text-muted-foreground">{settings.siteName}</p>
        <div className="space-y-4">
          <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Gallery
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            A few moments from our coffee shop &mdash; the drinks, the space, and the people who make it feel
            welcoming.
          </p>
        </div>
      </Reveal>

      {entries.length === 0 ? (
        <section className="rounded-2xl border border-dashed bg-secondary/30 px-6 py-14 text-center sm:px-10">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">Photos coming soon</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
            We&apos;re gathering photos of our coffee shop. Please check back soon.
          </p>
        </section>
      ) : (
        <Reveal delay={0.04}>
          <section aria-label="Gallery photos">
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <figure className="group overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none">
                    <div className="overflow-hidden border-b bg-muted/20">
                      <Image
                        src={mediaPath(entry.imageMedia.storedFilename)}
                        alt={entry.altText}
                        width={900}
                        height={900}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="aspect-[4/4] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:transform-none"
                        unoptimized
                      />
                    </div>
                    {entry.caption.trim() !== "" ? (
                      <figcaption className="px-4 py-3 text-sm leading-6 text-muted-foreground">
                        {entry.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
      )}
    </div>
  );
}

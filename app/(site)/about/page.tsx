import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/site/reveal";
import { getPublicAboutContent } from "@/models/about";
import { getPublicPageMetadataByKey } from "@/models/page-metadata";
import { getPublicSiteSettings } from "@/models/site-settings";
import { buildPageMetadata } from "@/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [content, settings, pageMeta] = await Promise.all([
    getPublicAboutContent(),
    getPublicSiteSettings(),
    getPublicPageMetadataByKey("about"),
  ]);
  const fallbackTitle = content.title || `About ${settings.siteName}`;
  const fallbackDescription = content.intro || settings.tagline || `Learn more about ${settings.siteName}.`;

  return buildPageMetadata({
    page: pageMeta,
    defaultMeta: {
      title: settings.defaultMetaTitle,
      description: settings.defaultMetaDescription,
      socialImage: settings.defaultShareImage,
    },
    fallback: {
      title: fallbackTitle,
      description: fallbackDescription,
      image: content.heroImage,
    },
    siteName: settings.siteName,
    path: "/about",
  });
}

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

export default async function AboutPage() {
  const [content, settings] = await Promise.all([getPublicAboutContent(), getPublicSiteSettings()]);

  const title = content.title || `About ${settings.siteName}`;
  const intro = content.intro || settings.tagline || "Our story is brewing. Check back soon.";
  const hasMission = content.missionTitle.trim() !== "" || content.missionBody.trim() !== "";
  const hasValues = content.valuesTitle.trim() !== "" || content.valuesBody.trim() !== "";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-10 sm:px-6 sm:py-14 lg:gap-20 lg:px-8 lg:py-20">
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-end lg:gap-12">
        <Reveal className="space-y-5 py-2 sm:py-4" y={20}>
          <p className="text-sm font-medium tracking-wide text-muted-foreground">{settings.siteName}</p>
          <h1 className="max-w-4xl font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            {title}
          </h1>
          <p className="max-w-2xl whitespace-pre-line text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {intro}
          </p>
          <div className="pt-2">
            <Link
              href="/menu"
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/90 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:transform-none"
            >
              View the menu
            </Link>
          </div>
        </Reveal>

        {content.heroImage ? (
          <Reveal delay={0.12}>
            <div className="overflow-hidden rounded-2xl border bg-muted/20 shadow-sm">
              <div className="relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5]">
                <Image
                  src={mediaPath(content.heroImage.storedFilename)}
                  alt={content.heroImage.altText || `${title} image`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                  priority
                  unoptimized
                />
              </div>
            </div>
          </Reveal>
        ) : null}
      </section>

      {content.sections.length > 0 ? (
        <Reveal>
          <section className="space-y-8">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                The story behind the cup
              </h2>
              <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                The people, places, and moments that shape {settings.siteName}.
              </p>
            </div>

            <div className="space-y-8">
              {content.sections.map((section, index) => (
                <article
                  key={`${section.displayOrder}-${section.heading}-${index}`}
                  className="grid gap-6 rounded-2xl border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:transform-none sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] lg:items-start"
                >
                  <div className="space-y-3">
                    <h3 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                      {section.heading}
                    </h3>
                    <p className="whitespace-pre-line text-base leading-7 text-muted-foreground">{section.body}</p>
                  </div>

                  {section.imageMedia ? (
                    <div className="overflow-hidden rounded-xl border bg-muted/20">
                      <Image
                        src={mediaPath(section.imageMedia.storedFilename)}
                        alt={section.imageMedia.altText || section.heading}
                        width={900}
                        height={900}
                        sizes="(max-width: 1024px) 100vw, 340px"
                        className="aspect-[4/4] w-full object-cover sm:aspect-[5/4]"
                        unoptimized
                      />
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </section>
        </Reveal>
      ) : null}

      {hasMission || hasValues ? (
        <Reveal>
          <section className="grid gap-6 md:grid-cols-2">
            {hasMission ? (
              <div className="space-y-3 rounded-2xl border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:transform-none sm:p-8">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {content.missionTitle || "Our mission"}
                </h2>
                {content.missionBody ? (
                  <p className="whitespace-pre-line text-base leading-7 text-muted-foreground">{content.missionBody}</p>
                ) : null}
              </div>
            ) : null}

            {hasValues ? (
              <div className="space-y-3 rounded-2xl border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:transform-none sm:p-8">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {content.valuesTitle || "Our values"}
                </h2>
                {content.valuesBody ? (
                  <p className="whitespace-pre-line text-base leading-7 text-muted-foreground">{content.valuesBody}</p>
                ) : null}
              </div>
            ) : null}
          </section>
        </Reveal>
      ) : null}
    </div>
  );
}

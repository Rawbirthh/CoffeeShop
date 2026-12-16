import type { Metadata } from "next";
import { Fragment } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { hoverCardClass } from "@/components/site/card-styles";
import { CtaLink } from "@/components/site/cta-link";
import { HeroMedia } from "@/components/site/hero-media";
import { HoverLift } from "@/components/site/hover-lift";
import { Reveal } from "@/components/site/reveal";
import { ScrollCue } from "@/components/site/scroll-cue";
import { Stagger, StaggerItem } from "@/components/site/stagger";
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
    <div className="flex w-full flex-col">
      {/* Photo-led hero: every word comes from the About CMS. */}
      <section aria-labelledby="about-heading" className="relative isolate overflow-hidden border-b border-border">
        <div className="relative h-[56vh] min-h-[380px] w-full sm:h-[64vh]">
          {content.heroImage ? (
            <HeroMedia className="absolute inset-0">
              <Image
                src={mediaPath(content.heroImage.storedFilename)}
                alt={content.heroImage.altText || `${title} image`}
                fill
                sizes="100vw"
                className="object-cover"
                priority
                unoptimized
              />
            </HeroMedia>
          ) : (
            <div className="absolute inset-0 bg-primary" />
          )}
          <div className="absolute inset-0 bg-[var(--hero-scrim)]" aria-hidden="true" />
          <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-end px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
            <Stagger className="max-w-2xl space-y-5">
              <StaggerItem>
                <h1
                  id="about-heading"
                  className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-[var(--on-image)] sm:text-5xl lg:text-6xl"
                >
                  <Stagger step={0.07}>
                    {title.split(/\s+/).filter(Boolean).map((word, index, words) => (
                      <Fragment key={`${word}-${index}`}>
                        <StaggerItem as="span" className="inline-block" y={24}>
                          {word}
                        </StaggerItem>
                        {index < words.length - 1 ? " " : null}
                      </Fragment>
                    ))}
                  </Stagger>
                </h1>
              </StaggerItem>
              <StaggerItem>
                <p className="max-w-xl whitespace-pre-line text-base leading-7 text-[var(--on-image-muted)] sm:text-lg sm:leading-8">
                  {intro}
                </p>
              </StaggerItem>
              <StaggerItem>
                <CtaLink href="/menu" label="View the menu" />
              </StaggerItem>
            </Stagger>
            <ScrollCue />
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-14 sm:px-6 sm:py-16 lg:gap-20 lg:px-8 lg:py-20">
        {content.sections.length > 0 ? (
          <section className="space-y-10" aria-labelledby="story-heading">
            <Reveal>
              <h2
                id="story-heading"
                className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
              >
                {settings.siteName}
              </h2>
            </Reveal>
            <div className="space-y-10">
              {content.sections.map((section, index) => (
                <article
                  key={`${section.displayOrder}-${section.heading}-${index}`}
                  className={`grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-center ${hoverCardClass} ${
                    index % 2 === 1 ? "lg:[&>div:first-child]:order-2" : ""
                  }`}
                >
                  <Reveal className="space-y-3" delay={0.18}>
                    <h3 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                      {section.heading}
                    </h3>
                    <p className="whitespace-pre-line text-base leading-7 text-muted-foreground">{section.body}</p>
                    <ArrowRight aria-hidden="true" className="h-4 w-4 text-primary" />
                  </Reveal>
                  {section.imageMedia ? (
                    <Reveal delay={0} className="group overflow-hidden rounded-xl border bg-muted/20">
                      <Image
                        src={mediaPath(section.imageMedia.storedFilename)}
                        alt={section.imageMedia.altText || section.heading}
                        width={900}
                        height={900}
                        sizes="(max-width: 1024px) 100vw, 340px"
                        className="aspect-[4/4] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.08] motion-reduce:transition-none motion-reduce:transform-none"
                        unoptimized
                      />
                    </Reveal>
                  ) : null}
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {hasMission || hasValues ? (
          <Stagger className="grid gap-5 md:grid-cols-2" step={0.1}>
            {hasMission ? (
              <StaggerItem>
                <HoverLift className="group h-full">
                  <div className={`flex h-full flex-col p-6 sm:p-8 ${hoverCardClass}`}>
                    <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                      {content.missionTitle || "Our mission"}
                    </h2>
                    {content.missionBody ? (
                      <p className="mt-4 whitespace-pre-line text-base leading-7 text-muted-foreground">
                        {content.missionBody}
                      </p>
                    ) : null}
                    <ArrowRight
                      aria-hidden="true"
                      className="mt-auto h-4 w-4 -translate-x-2 text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 motion-reduce:transition-none motion-reduce:transform-none"
                    />
                  </div>
                </HoverLift>
              </StaggerItem>
            ) : null}
            {hasValues ? (
              <StaggerItem>
                <HoverLift className="group h-full">
                  <div className={`flex h-full flex-col p-6 sm:p-8 ${hoverCardClass}`}>
                    <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                      {content.valuesTitle || "Our values"}
                    </h2>
                    {content.valuesBody ? (
                      <p className="mt-4 whitespace-pre-line text-base leading-7 text-muted-foreground">
                        {content.valuesBody}
                      </p>
                    ) : null}
                    <ArrowRight
                      aria-hidden="true"
                      className="mt-auto h-4 w-4 -translate-x-2 text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 motion-reduce:transition-none motion-reduce:transform-none"
                    />
                  </div>
                </HoverLift>
              </StaggerItem>
            ) : null}
          </Stagger>
        ) : null}
      </div>
    </div>
  );
}

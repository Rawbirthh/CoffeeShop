import type { Metadata } from "next";
import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { hoverCardClass } from "@/components/site/card-styles";
import { CtaLink } from "@/components/site/cta-link";
import { HeroMedia } from "@/components/site/hero-media";
import { HoverLift } from "@/components/site/hover-lift";
import { Reveal } from "@/components/site/reveal";
import { ScrollCue } from "@/components/site/scroll-cue";
import { Stagger, StaggerItem } from "@/components/site/stagger";
import { TestimonialsSection } from "@/components/site/testimonials-section";
import { getEnabledPublicNavItems } from "@/components/site/public-nav";
import { getPublicAnnouncements } from "@/models/announcement";
import { getPublicMenuCategories } from "@/models/category";
import { getPublicGalleryEntries } from "@/models/gallery";
import { getPublicHomepageContent } from "@/models/homepage";
import { getPublicHighlightedMenuItems } from "@/models/menu-item";
import { getPublicPageMetadataByKey } from "@/models/page-metadata";
import { getPublicShopContact } from "@/models/shop-contact";
import { getPublicSiteSettings } from "@/models/site-settings";
import { getPublicTestimonials } from "@/models/testimonial";
import { buildPageMetadata } from "@/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, pageMeta] = await Promise.all([
    getPublicSiteSettings(),
    getPublicPageMetadataByKey("home"),
  ]);

  return buildPageMetadata({
    page: pageMeta,
    defaultMeta: {
      title: settings.defaultMetaTitle,
      description: settings.defaultMetaDescription,
      socialImage: settings.defaultShareImage,
    },
    fallback: {
      title: "",
      description: settings.tagline || "A small coffee shop website, managed from a protected admin panel.",
      image: null,
    },
    siteName: settings.siteName,
    path: "/",
  });
}

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function formatPrice(value: unknown, currency: string): string {
  const amount =
    typeof value === "object" && value !== null && "toString" in value
      ? Number((value as { toString(): string }).toString())
      : Number(value);
  if (!Number.isFinite(amount)) return `${currency} 0.00`;
  return `${currency} ${amount.toFixed(2)}`;
}

function isExternalHref(href: string): boolean {
  return href.startsWith("https://");
}

export default async function HomePage() {
  const [settings, content, testimonials, announcements, seasonalSpecials, galleryEntries, categories, contact] =
    await Promise.all([
      getPublicSiteSettings(),
      getPublicHomepageContent(),
      getPublicTestimonials(),
      getPublicAnnouncements(),
      getPublicHighlightedMenuItems(),
      getPublicGalleryEntries(),
      getPublicMenuCategories(),
      getPublicShopContact(),
    ]);

  // Only implemented public routes are linked (no broken placeholder routes).
  const exploreLinks = getEnabledPublicNavItems().filter((item) => item.href !== "/");
  const menuLink = exploreLinks.find((item) => item.href === "/menu");
  const aboutLink = exploreLinks.find((item) => item.href === "/about");
  const galleryLink = exploreLinks.find((item) => item.href === "/gallery");
  const contactLink = exploreLinks.find((item) => item.href === "/contact");

  const hasHeroContent =
    content.heroHeadline.trim() !== "" ||
    content.heroSubheadline.trim() !== "" ||
    content.primaryCtaLabel.trim() !== "" ||
    content.secondaryCtaLabel.trim() !== "" ||
    !!content.heroImage;

  const hasStoryContent =
    content.introHeading.trim() !== "" || content.introBody.trim() !== "" || !!content.introImage;

  const hasAnyHomeSection =
    (content.heroVisible && hasHeroContent) ||
    (content.announcementVisible && content.announcementText.trim() !== "") ||
    (content.featuredVisible && (content.featuredHeading.trim() !== "" || content.featuredItems.length > 0)) ||
    (content.introVisible && hasStoryContent);

  // Up to three CMS images tell the story: the intro image first, then gallery picks.
  const storyPhotos = [
    ...(content.introImage
      ? [
          {
            id: "intro",
            src: mediaPath(content.introImage.storedFilename),
            alt: content.introImage.altText || `${settings.siteName} story image`,
            caption: "",
          },
        ]
      : []),
    ...galleryEntries
      .slice(0, content.introImage ? 2 : 3)
      .map((entry) => ({
        id: `gallery-${entry.id}`,
        src: mediaPath(entry.imageMedia.storedFilename),
        alt: entry.altText,
        caption: entry.caption,
      })),
  ].slice(0, 3);

  const highlights = announcements.slice(0, 3);
  const hasVisitContent =
    contact.address.trim() !== "" ||
    contact.phone.trim() !== "" ||
    contact.email.trim() !== "" ||
    contact.mapUrl.trim() !== "";

  return (
    <div className="flex w-full flex-col">
      {/* Full-width photo hero: staggered copy, buttons, then a smooth photo reveal. */}
      {content.heroVisible && hasHeroContent ? (
        <section
          aria-labelledby="hero-heading"
          className="relative isolate overflow-hidden border-b border-border"
        >
          <div className="relative h-[64vh] min-h-[420px] w-full sm:h-[72vh]">
            {content.heroImage ? (
              <HeroMedia className="absolute inset-0">
                <Image
                  src={mediaPath(content.heroImage.storedFilename)}
                  alt={content.heroImage.altText || `${settings.siteName} hero image`}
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
                    id="hero-heading"
                    className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-[var(--on-image)] sm:text-5xl lg:text-6xl"
                  >
                    <Stagger step={0.07}>
                      {(content.heroHeadline || settings.siteName)
                        .split(/\s+/)
                        .filter(Boolean)
                        .map((word, index, words) => (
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
                {content.heroSubheadline ? (
                  <StaggerItem>
                    <p className="max-w-xl text-base leading-7 text-[var(--on-image-muted)] sm:text-lg sm:leading-8">
                      {content.heroSubheadline}
                    </p>
                  </StaggerItem>
                ) : null}
                {content.primaryCtaLabel && content.primaryCtaHref ? (
                  <StaggerItem>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <CtaLink
                        href={content.primaryCtaHref}
                        label={content.primaryCtaLabel}
                        variant="primary"
                      />
                      {content.secondaryCtaLabel && content.secondaryCtaHref ? (
                        <CtaLink
                          href={content.secondaryCtaHref}
                          label={content.secondaryCtaLabel}
                          variant="secondary"
                        />
                      ) : null}
                    </div>
                  </StaggerItem>
                ) : null}
              </Stagger>
              <ScrollCue />
            </div>
          </div>
        </section>
      ) : null}

      {!hasAnyHomeSection ? (
        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-6 text-center">
            <h1 className="font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Welcome to {settings.siteName}
            </h1>
            <p className="mx-auto max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              {settings.tagline || "Fresh coffee, served daily. Check back soon for our latest updates."}
            </p>
            {exploreLinks.length > 0 ? (
              <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
                {exploreLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-background px-5 py-3 text-sm font-medium text-foreground transition-transform duration-300 active:translate-y-px hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-14 sm:px-6 sm:py-16 lg:gap-20 lg:px-8 lg:py-20">
        {/* Three short highlights, straight from the CMS announcements. */}
        {content.announcementVisible && content.announcementText.trim() ? (
          <Reveal>
            <section
              className="flex flex-col gap-3 rounded-xl border bg-secondary/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              aria-label="Announcement"
            >
              <p className="max-w-2xl text-sm leading-6 text-foreground sm:text-base">{content.announcementText}</p>
              {content.announcementLinkLabel && content.announcementLinkHref ? (
                isExternalHref(content.announcementLinkHref) ? (
                  <a
                    href={content.announcementLinkHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {content.announcementLinkLabel}
                  </a>
                ) : (
                  <Link
                    href={content.announcementLinkHref}
                    className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {content.announcementLinkLabel}
                  </Link>
                )
              ) : null}
            </section>
          </Reveal>
        ) : null}

        {highlights.length > 0 ? (
          <section className="space-y-6" aria-label="Highlights">
            <Stagger as="ul" className="grid gap-5 sm:grid-cols-3" step={0.12} trigger="inView">
              {highlights.map((item) => {
                const hasCta = item.ctaLabel.trim() !== "" && item.ctaHref.trim() !== "";
                return (
                  <StaggerItem as="li" key={item.id} className="h-full">
                    <HoverLift className="h-full">
                      <article className={`flex h-full flex-col ${hoverCardClass}`}>
                        {item.imageMedia ? (
                          <div className="overflow-hidden border-b bg-muted/20">
                            <Image
                              src={mediaPath(item.imageMedia.storedFilename)}
                              alt={item.imageMedia.altText || item.title}
                              width={800}
                              height={500}
                              sizes="(max-width: 640px) 100vw, 33vw"
                              className="aspect-[16/10] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.08] group-focus-within:scale-[1.08] motion-reduce:transition-none motion-reduce:transform-none"
                              unoptimized
                            />
                          </div>
                        ) : null}
                        <div className="flex flex-1 flex-col p-6">
                        {item.eventDateText ? (
                          <p className="text-xs text-muted-foreground">{item.eventDateText}</p>
                        ) : null}
                        <h2 className="font-heading text-xl font-semibold leading-snug tracking-tight text-foreground">
                          {item.title}
                        </h2>
                        <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">{item.description}</p>
                        {hasCta ? (
                          isExternalHref(item.ctaHref) ? (
                            <a
                              href={item.ctaHref}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {item.ctaLabel}
                            </a>
                          ) : (
                            <Link
                              href={item.ctaHref}
                              className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {item.ctaLabel}
                            </Link>
                          )
                        ) : null}
                        </div>
                      </article>
                    </HoverLift>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </section>
        ) : null}

        {/* Story: CMS copy beside three CMS photos, with guest quotes nearby. */}
        {content.introVisible && (hasStoryContent || storyPhotos.length > 0) ? (
          <section className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
            {storyPhotos.length > 0 ? (
              <Reveal className="lg:order-2" delay={0}>
                <Stagger className="grid grid-cols-3 gap-3" step={0.12} trigger="inView">
                  {storyPhotos.map((photo, index) => (
                    <StaggerItem
                      key={photo.id}
                      className={`relative overflow-hidden rounded-xl border bg-muted/20 ${
                        index === 0 ? "col-span-3 aspect-[16/9] sm:col-span-2" : "aspect-[4/5]"
                      }`}
                    >
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        fill
                        sizes={index === 0 ? "(max-width: 1024px) 100vw, 50vw" : "33vw"}
                        className="object-cover"
                        unoptimized
                      />
                    </StaggerItem>
                  ))}
                </Stagger>
              </Reveal>
            ) : null}
            <Reveal className="max-w-xl space-y-5 lg:order-1" delay={0.18}>
              {content.introHeading ? (
                <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {content.introHeading}
                </h2>
              ) : null}
              {content.introBody ? (
                <p className="whitespace-pre-line text-base leading-7 text-muted-foreground">
                  {content.introBody}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-6">
                {aboutLink ? (
                  <Link
                    href={aboutLink.href}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Read our story
                  </Link>
                ) : null}
                {galleryLink && storyPhotos.length > 0 ? (
                  <Link
                    href={galleryLink.href}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {galleryLink.label}
                  </Link>
                ) : null}
              </div>
            </Reveal>
          </section>
        ) : null}

        {testimonials.length > 0 ? (
          <Reveal>
            <TestimonialsSection testimonials={testimonials} />
          </Reveal>
        ) : null}

        {/* Featured drinks from the CMS selection. */}
        {content.featuredVisible &&
        (content.featuredItems.length > 0 || content.featuredHeading.trim() !== "") ? (
          <section className="space-y-7" aria-labelledby="featured-heading">
            <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              {content.featuredHeading.trim() ? (
                <h2
                  id="featured-heading"
                  className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
                >
                  {content.featuredHeading}
                </h2>
              ) : null}
              {menuLink ? (
                <Link
                  href={menuLink.href}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  View full menu
                </Link>
              ) : null}
            </Reveal>

            {content.featuredItems.length === 0 ? null : (
              <Stagger className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" step={0.1} trigger="inView">
                {content.featuredItems.map((item) => (
                  <StaggerItem key={item.id}>
                  <HoverLift className="group h-full">
                    <article className={`flex h-full flex-col ${hoverCardClass}`}>
                      {item.imageMedia ? (
                        <div className="overflow-hidden border-b bg-muted/20">
                          <Image
                            src={mediaPath(item.imageMedia.storedFilename)}
                            alt={item.imageMedia.altText || item.name}
                            width={800}
                            height={600}
                            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                            className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.08] group-focus-within:scale-[1.08] motion-reduce:transition-none motion-reduce:transform-none"
                            unoptimized
                          />
                        </div>
                      ) : null}
                      <div className="flex flex-1 flex-col space-y-3 p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">{item.category.name}</p>
                            <h3 className="text-lg font-semibold tracking-tight text-foreground">{item.name}</h3>
                          </div>
                          <p className="shrink-0 text-sm font-medium text-foreground">
                            {formatPrice(item.price, item.currency)}
                          </p>
                        </div>
                        {item.shortDescription ? (
                          <p className="text-sm leading-6 text-muted-foreground">{item.shortDescription}</p>
                        ) : null}
                        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                          {!item.isAvailable ? (
                            <p className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                              Unavailable
                            </p>
                          ) : (
                            <span />
                          )}
                          <ArrowRight
                            aria-hidden="true"
                            className="h-4 w-4 -translate-x-2 text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 motion-reduce:transition-none motion-reduce:transform-none"
                          />
                        </div>
                      </div>
                    </article>
                  </HoverLift>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </section>
        ) : null}

        {/* Seasonal picks stay visible here as well as on the menu page. */}
        {seasonalSpecials.length > 0 ? (
          <section className="space-y-7" aria-labelledby="seasonal-specials-heading">
            <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <h2
                id="seasonal-specials-heading"
                className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
              >
                Seasonal specials
              </h2>
              {menuLink ? (
                <Link
                  href={menuLink.href}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  View full menu
                </Link>
              ) : null}
            </Reveal>
            <Stagger className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" step={0.1} trigger="inView">
              {seasonalSpecials.map((item) => (
                <StaggerItem key={item.id}>
                <HoverLift className="group h-full">
                  <article className={`flex h-full flex-col ${hoverCardClass}`}>
                    {item.imageMedia ? (
                      <div className="overflow-hidden border-b bg-muted/20">
                        <Image
                          src={mediaPath(item.imageMedia.storedFilename)}
                          alt={item.imageMedia.altText || item.name}
                          width={800}
                          height={600}
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                          className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.08] group-focus-within:scale-[1.08] motion-reduce:transition-none motion-reduce:transform-none"
                          unoptimized
                        />
                      </div>
                    ) : null}
                    <div className="flex flex-1 flex-col space-y-3 p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">{item.category.name}</p>
                          <h3 className="text-lg font-semibold tracking-tight text-foreground">{item.name}</h3>
                        </div>
                        <p className="shrink-0 text-sm font-medium text-foreground">
                          {formatPrice(item.price, item.currency)}
                        </p>
                      </div>
                      {item.shortDescription ? (
                        <p className="text-sm leading-6 text-muted-foreground">{item.shortDescription}</p>
                      ) : null}
                      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                        <p className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                          {item.highlightLabel.trim() || "Special"}
                        </p>
                        {!item.isAvailable ? (
                          <p className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                            Unavailable
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </article>
                </HoverLift>
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        ) : null}

        {/* Menu categories, each linking into the matching menu section. */}
        {categories.length > 0 ? (
          <section className="space-y-7" aria-label="Menu categories">
            <Stagger as="ul" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" step={0.1} trigger="inView">
              {categories.slice(0, 6).map((category) => (
                <StaggerItem as="li" key={category.id} className="h-full">
                  <HoverLift className="group h-full">
                    <Link
                      href={`/menu#category-${category.slug}`}
                      className={`flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${hoverCardClass}`}
                    >
                      {category.imageMedia ? (
                        <div className="overflow-hidden border-b bg-muted/20">
                          <Image
                            src={mediaPath(category.imageMedia.storedFilename)}
                            alt={category.imageMedia.altText || category.name}
                            width={800}
                            height={500}
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="aspect-[16/10] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.08] group-focus-within:scale-[1.08] motion-reduce:transition-none motion-reduce:transform-none"
                            unoptimized
                          />
                        </div>
                      ) : null}
                      <div className="flex flex-1 flex-col p-5">
                        <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                          {category.name}
                        </h2>
                        {category.description ? (
                          <p className="mt-2 text-sm leading-6 text-muted-foreground">{category.description}</p>
                        ) : null}
                        <ArrowRight
                          aria-hidden="true"
                          className="mt-5 h-4 w-4 -translate-x-2 text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 motion-reduce:transition-none motion-reduce:transform-none"
                        />
                      </div>
                    </Link>
                  </HoverLift>
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        ) : null}

        {/* Visit: location, hours, and a CMS-labelled way to get in touch. */}
        {hasVisitContent ? (
          <Reveal>
            <section
              aria-label="Visit"
              className="grid gap-8 rounded-2xl border bg-card p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
            >
              <div className="space-y-5">
                <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {settings.siteName}
                </h2>
                {contact.address ? (
                  <p className="whitespace-pre-line text-base leading-7 text-muted-foreground">{contact.address}</p>
                ) : null}
                <div className="flex flex-col gap-2 text-sm">
                  {contact.phone ? (
                    <a
                      href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                      className="inline-flex min-h-11 w-fit items-center text-foreground transition-colors duration-300 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {contact.phone}
                    </a>
                  ) : null}
                  {contact.email ? (
                    <a
                      href={`mailto:${contact.email}`}
                      className="inline-flex min-h-11 w-fit items-center text-foreground transition-colors duration-300 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {contact.email}
                    </a>
                  ) : null}
                  {contact.mapUrl ? (
                    <a
                      href={contact.mapUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex min-h-11 w-fit items-center text-foreground underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {settings.siteName}
                    </a>
                  ) : null}
                </div>
                {contactLink ? <CtaLink href={contactLink.href} label={contactLink.label} /> : null}
              </div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {contact.openingHours.map((hour) => (
                  <li
                    key={hour.dayOfWeek}
                    className="flex items-baseline justify-between gap-4 border-b border-border/60 pb-2 last:border-b-0 last:pb-0"
                  >
                    <span>{hour.label}</span>
                    <span className="text-right text-foreground">
                      {hour.isClosed ? "Closed" : `${hour.openTime} - ${hour.closeTime}`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        ) : null}
      </div>
    </div>
  );
}

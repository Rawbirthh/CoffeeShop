import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/site/reveal";
import { AnnouncementsSection } from "@/components/site/announcements-section";
import { TestimonialsSection } from "@/components/site/testimonials-section";
import { getEnabledPublicNavItems } from "@/components/site/public-nav";
import { getPublicAnnouncements } from "@/models/announcement";
import { getPublicHomepageContent } from "@/models/homepage";
import { getPublicHighlightedMenuItems } from "@/models/menu-item";
import { getPublicPageMetadataByKey } from "@/models/page-metadata";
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

function CtaLink({
  href,
  label,
  variant,
}: {
  href: string;
  label: string;
  variant: "primary" | "secondary";
}) {
  const className =
    variant === "primary"
      ? "inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/90 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:transform-none sm:w-auto"
      : "inline-flex min-h-11 w-full items-center justify-center rounded-md border border-border bg-background px-5 py-3 text-sm font-medium text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:bg-secondary active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:transform-none sm:w-auto";

  if (isExternalHref(href)) {
    return (
      <a href={href} className={className} target="_blank" rel="noreferrer noopener">
        {label}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {label}
    </Link>
  );
}

export default async function HomePage() {
  const [settings, content, testimonials, announcements, seasonalSpecials] = await Promise.all([
    getPublicSiteSettings(),
    getPublicHomepageContent(),
    getPublicTestimonials(),
    getPublicAnnouncements(),
    getPublicHighlightedMenuItems(),
  ]);

  // Only implemented public routes are linked (no broken placeholder routes).
  const exploreLinks = getEnabledPublicNavItems().filter((item) => item.href !== "/");
  const menuLink = exploreLinks.find((item) => item.href === "/menu");
  const aboutLink = exploreLinks.find((item) => item.href === "/about");

  const sections = [
    { key: "hero" as const, order: content.heroDisplayOrder, visible: content.heroVisible },
    { key: "announcement" as const, order: content.announcementDisplayOrder, visible: content.announcementVisible },
    { key: "featured" as const, order: content.featuredDisplayOrder, visible: content.featuredVisible },
    { key: "intro" as const, order: content.introDisplayOrder, visible: content.introVisible },
  ]
    .filter((section) => section.visible)
    .sort((a, b) => a.order - b.order);

  const hasHeroContent =
    content.heroHeadline.trim() !== "" ||
    content.heroSubheadline.trim() !== "" ||
    content.primaryCtaLabel.trim() !== "" ||
    content.secondaryCtaLabel.trim() !== "" ||
    !!content.heroImage;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-10 sm:px-6 sm:py-14 lg:gap-20 lg:px-8 lg:py-20">
      {sections.length === 0 ? (
        <section className="rounded-2xl border bg-card px-6 py-16 text-center sm:px-10 sm:py-24">
          <div className="mx-auto max-w-2xl space-y-6">
            <p className="text-sm font-medium tracking-wide text-muted-foreground">{settings.siteName}</p>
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
                    className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-background px-5 py-3 text-sm font-medium text-foreground transition-colors duration-200 hover:bg-secondary active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {sections.map((section) => {
        if (section.key === "announcement") {
          if (!content.announcementText.trim()) return null;
          return (
            <Reveal key="announcement">
              <section
                aria-label="Announcement"
                className="rounded-xl border border-border bg-secondary/50 px-5 py-4 sm:px-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm leading-6 text-foreground sm:text-base">
                    {content.announcementText}
                  </p>
                  {content.announcementLinkLabel && content.announcementLinkHref ? (
                    isExternalHref(content.announcementLinkHref) ? (
                      <a
                        href={content.announcementLinkHref}
                        className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-200 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        {content.announcementLinkLabel}
                      </a>
                    ) : (
                      <Link
                        href={content.announcementLinkHref}
                        className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-200 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {content.announcementLinkLabel}
                      </Link>
                    )
                  ) : null}
                </div>
              </section>
            </Reveal>
          );
        }

        if (section.key === "hero") {
          if (!hasHeroContent) return null;
          return (
            <section
              key="hero"
              className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-end lg:gap-12"
            >
              <Reveal className="space-y-7 py-2 sm:py-4" y={20}>
                <div className="space-y-5">
                  <h1 className="max-w-4xl font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                    {content.heroHeadline || `Welcome to ${settings.siteName}`}
                  </h1>
                  {content.heroSubheadline ? (
                    <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                      {content.heroSubheadline}
                    </p>
                  ) : null}
                </div>

                {(content.primaryCtaLabel && content.primaryCtaHref) ||
                (content.secondaryCtaLabel && content.secondaryCtaHref) ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    {content.primaryCtaLabel && content.primaryCtaHref ? (
                      <CtaLink
                        href={content.primaryCtaHref}
                        label={content.primaryCtaLabel}
                        variant="primary"
                      />
                    ) : null}
                    {content.secondaryCtaLabel && content.secondaryCtaHref ? (
                      <CtaLink
                        href={content.secondaryCtaHref}
                        label={content.secondaryCtaLabel}
                        variant="secondary"
                      />
                    ) : null}
                  </div>
                ) : null}

                {exploreLinks.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm text-muted-foreground">
                    {exploreLinks.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4 transition-colors duration-200 hover:text-foreground hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </Reveal>

              {content.heroImage ? (
                <Reveal delay={0.12}>
                  <div className="overflow-hidden rounded-2xl border bg-muted/20 shadow-sm">
                    <div className="relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5]">
                      <Image
                        src={mediaPath(content.heroImage.storedFilename)}
                        alt={content.heroImage.altText || `${settings.siteName} hero image`}
                        fill
                        sizes="(max-width: 1024px) 100vw, 45vw"
                        className="object-cover"
                        priority
                        unoptimized
                      />
                    </div>
                  </div>
                </Reveal>
              ) : (
                <div className="hidden rounded-2xl border bg-secondary/40 lg:block">
                  <div className="flex aspect-[4/5] items-end p-8">
                    <p className="max-w-xs text-sm leading-6 text-muted-foreground">
                      {settings.tagline || "A welcoming place for good coffee and unhurried moments."}
                    </p>
                  </div>
                </div>
              )}
            </section>
          );
        }

        if (section.key === "featured") {
          if (content.featuredItems.length === 0 && !content.featuredHeading.trim()) return null;
          return (
            <Reveal key="featured">
              <section className="space-y-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="max-w-2xl space-y-3">
                    <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                      {content.featuredHeading || "Featured drinks"}
                    </h2>
                    <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                      A few favorites from the menu, made with care.
                    </p>
                  </div>
                  {menuLink ? (
                    <Link
                      href={menuLink.href}
                      className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-200 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      View full menu
                    </Link>
                  ) : null}
                </div>

                {content.featuredItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed bg-secondary/30 px-6 py-10 text-center">
                    <p className="text-sm text-muted-foreground">Featured items will appear here soon.</p>
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {content.featuredItems.map((item) => (
                      <article
                        key={item.id}
                        className="group overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none"
                      >
                        {item.imageMedia ? (
                          <div className="overflow-hidden border-b bg-muted/20">
                            <Image
                              src={mediaPath(item.imageMedia.storedFilename)}
                              alt={item.imageMedia.altText || item.name}
                              width={800}
                              height={600}
                              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                              className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] group-focus-within:scale-[1.03]"
                              unoptimized
                            />
                          </div>
                        ) : (
                          <div className="flex aspect-[4/3] items-center justify-center border-b bg-secondary/40 px-6 text-center text-sm text-muted-foreground">
                            Photo coming soon
                          </div>
                        )}
                        <div className="space-y-3 p-5">
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1">
                              <p className="text-xs font-medium tracking-wide text-muted-foreground">
                                {item.category.name}
                              </p>
                              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                                {item.name}
                              </h3>
                            </div>
                            <p className="shrink-0 text-sm font-medium text-foreground">
                              {formatPrice(item.price, item.currency)}
                            </p>
                          </div>
                          <p className="text-sm leading-6 text-muted-foreground">{item.shortDescription}</p>
                          {!item.isAvailable ? (
                            <p className="inline-flex rounded-full border border-[#d8c9a8] bg-[#f6f1e6] px-2.5 py-1 text-xs font-medium text-[#6a5a3a]">
                              Unavailable
                            </p>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </Reveal>
          );
        }

        if (section.key === "intro") {
          if (!content.introHeading.trim() && !content.introBody.trim() && !content.introImage) return null;
          return (
            <Reveal key="intro">
              <section className="grid gap-8 rounded-2xl border bg-card p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-center lg:gap-10">
                <div className="space-y-5">
                  <div className="space-y-3">
                    <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                      {content.introHeading || `About ${settings.siteName}`}
                    </h2>
                    {content.introBody ? (
                      <p className="max-w-2xl whitespace-pre-line text-base leading-7 text-muted-foreground">
                        {content.introBody}
                      </p>
                    ) : null}
                  </div>
                  {aboutLink ? (
                    <div>
                      <Link
                        href={aboutLink.href}
                        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-200 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Read our story
                      </Link>
                    </div>
                  ) : null}
                </div>

                {content.introImage ? (
                  <div className="overflow-hidden rounded-xl border bg-muted/20">
                    <Image
                      src={mediaPath(content.introImage.storedFilename)}
                      alt={content.introImage.altText || `${settings.siteName} intro image`}
                      width={1000}
                      height={1000}
                      sizes="(max-width: 1024px) 100vw, 420px"
                      className="aspect-[4/4] w-full object-cover sm:aspect-[5/4] lg:aspect-[4/5]"
                      unoptimized
                    />
                  </div>
                ) : null}
              </section>
            </Reveal>
          );
        }

        return null;
      })}

      {seasonalSpecials.length > 0 ? (
        <Reveal>
          <section className="space-y-7" aria-labelledby="seasonal-specials-heading">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl space-y-3">
                <p className="text-sm font-medium tracking-wide text-muted-foreground">From the menu</p>
                <h2
                  id="seasonal-specials-heading"
                  className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
                >
                  Seasonal specials
                </h2>
                <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                  Limited picks and favorites to try right now.
                </p>
              </div>
              {menuLink ? (
                <Link
                  href={menuLink.href}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-200 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  View full menu
                </Link>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {seasonalSpecials.map((item) => (
                <article
                  key={item.id}
                  className="group overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none"
                >
                  {item.imageMedia ? (
                    <div className="overflow-hidden border-b bg-muted/20">
                      <Image
                        src={mediaPath(item.imageMedia.storedFilename)}
                        alt={item.imageMedia.altText || item.name}
                        width={800}
                        height={600}
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] group-focus-within:scale-[1.03]"
                        unoptimized
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center border-b bg-secondary/40 px-6 text-center text-sm text-muted-foreground">
                      Photo coming soon
                    </div>
                  )}
                  <div className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-medium tracking-wide text-muted-foreground">
                          {item.category.name}
                        </p>
                        <h3 className="text-lg font-semibold tracking-tight text-foreground">
                          {item.name}
                        </h3>
                      </div>
                      <p className="shrink-0 text-sm font-medium text-foreground">
                        {formatPrice(item.price, item.currency)}
                      </p>
                    </div>
                    <p className="text-sm leading-6 text-muted-foreground">{item.shortDescription}</p>
                    <div className="flex flex-wrap gap-2">
                      <p className="inline-flex rounded-full border border-[#d8c9a8] bg-[#f6f1e6] px-2.5 py-1 text-xs font-medium text-[#6a5a3a]">
                        {item.highlightLabel.trim() || "Special"}
                      </p>
                      {!item.isAvailable ? (
                        <p className="inline-flex rounded-full border border-[#d8c9a8] bg-[#f6f1e6] px-2.5 py-1 text-xs font-medium text-[#6a5a3a]">
                          Unavailable
                        </p>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </Reveal>
      ) : null}

      {announcements.length > 0 ? (
        <Reveal>
          <AnnouncementsSection announcements={announcements} />
        </Reveal>
      ) : null}

      {testimonials.length > 0 ? (
        <Reveal>
          <TestimonialsSection testimonials={testimonials} />
        </Reveal>
      ) : null}
    </div>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPublicHomepageContent } from "@/models/homepage";
import { getPublicSiteSettings } from "@/models/site-settings";

export const metadata: Metadata = {
  title: "CoffeeShop",
  description: "A small coffee shop website, managed from a protected admin panel.",
};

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
      ? "inline-flex items-center rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background"
      : "inline-flex items-center rounded-md border px-4 py-2 text-sm font-medium text-foreground";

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
  const [settings, content] = await Promise.all([
    getPublicSiteSettings(),
    getPublicHomepageContent(),
  ]);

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
    content.primaryCtaLabel.trim() !== "";

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-6 py-16">
      {sections.length === 0 ? (
        <section className="space-y-6 py-10 text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
            {settings.siteName}
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground">
            Welcome to {settings.siteName}
          </h1>
          <p className="mx-auto max-w-2xl text-muted-foreground">
            {settings.tagline || "Fresh coffee, served daily. Check back soon for our latest updates."}
          </p>
        </section>
      ) : null}

      {sections.map((section) => {
        if (section.key === "announcement") {
          if (!content.announcementText.trim()) return null;
          return (
            <section key="announcement" className="rounded-lg border bg-muted/30 px-5 py-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-foreground">{content.announcementText}</p>
                {content.announcementLinkLabel && content.announcementLinkHref ? (
                  isExternalHref(content.announcementLinkHref) ? (
                    <a href={content.announcementLinkHref} className="text-sm font-medium underline underline-offset-4" target="_blank" rel="noreferrer noopener">
                      {content.announcementLinkLabel}
                    </a>
                  ) : (
                    <Link href={content.announcementLinkHref} className="text-sm font-medium underline underline-offset-4">
                      {content.announcementLinkLabel}
                    </Link>
                  )
                ) : null}
              </div>
            </section>
          );
        }

        if (section.key === "hero") {
          if (!hasHeroContent) return null;
          return (
            <section key="hero" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-center">
              <div className="space-y-6">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
                  {settings.siteName}
                </p>
                <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                  {content.heroHeadline || `Welcome to ${settings.siteName}`}
                </h1>
                {content.heroSubheadline ? (
                  <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
                    {content.heroSubheadline}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-3">
                  {content.primaryCtaLabel && content.primaryCtaHref ? (
                    <CtaLink href={content.primaryCtaHref} label={content.primaryCtaLabel} variant="primary" />
                  ) : null}
                  {content.secondaryCtaLabel && content.secondaryCtaHref ? (
                    <CtaLink href={content.secondaryCtaHref} label={content.secondaryCtaLabel} variant="secondary" />
                  ) : null}
                </div>
              </div>

              {content.heroImage ? (
                <div className="overflow-hidden rounded-2xl border bg-muted/20">
                  <Image
                    src={mediaPath(content.heroImage.storedFilename)}
                    alt={content.heroImage.altText || `${settings.siteName} hero image`}
                    width={1200}
                    height={900}
                    className="h-full w-full object-cover"
                    priority
                    unoptimized
                  />
                </div>
              ) : null}
            </section>
          );
        }

        if (section.key === "featured") {
          if (content.featuredItems.length === 0 && !content.featuredHeading.trim()) return null;
          return (
            <section key="featured" className="space-y-5">
              <div className="space-y-2">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">From the menu</p>
                <h2 className="text-3xl font-semibold tracking-tight text-foreground">
                  {content.featuredHeading || "Featured drinks"}
                </h2>
              </div>

              {content.featuredItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">Featured items will appear here soon.</p>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {content.featuredItems.map((item) => (
                    <article key={item.id} className="overflow-hidden rounded-lg border bg-background">
                      {item.imageMedia ? (
                        <Image
                          src={mediaPath(item.imageMedia.storedFilename)}
                          alt={item.imageMedia.altText || item.name}
                          width={800}
                          height={600}
                          className="aspect-[4/3] w-full object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="flex aspect-[4/3] items-center justify-center bg-muted/30 text-sm text-muted-foreground">
                          Photo coming soon
                        </div>
                      )}
                      <div className="space-y-2 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs text-muted-foreground">{item.category.name}</p>
                            <h3 className="text-lg font-semibold text-foreground">{item.name}</h3>
                          </div>
                          <p className="text-sm font-medium text-foreground">{formatPrice(item.price, item.currency)}</p>
                        </div>
                        <p className="text-sm leading-6 text-muted-foreground">{item.shortDescription}</p>
                        {!item.isAvailable ? (
                          <p className="text-xs font-medium uppercase tracking-wide text-amber-700">Unavailable</p>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          );
        }

        if (section.key === "intro") {
          if (!content.introHeading.trim() && !content.introBody.trim() && !content.introImage) return null;
          return (
            <section key="intro" className="grid gap-8 rounded-lg border p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-center">
              <div className="space-y-3">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">Our story</p>
                <h2 className="text-3xl font-semibold tracking-tight text-foreground">
                  {content.introHeading || `About ${settings.siteName}`}
                </h2>
                {content.introBody ? (
                  <p className="max-w-2xl leading-7 text-muted-foreground">{content.introBody}</p>
                ) : null}
              </div>
              {content.introImage ? (
                <div className="overflow-hidden rounded-lg border bg-muted/20">
                  <Image
                    src={mediaPath(content.introImage.storedFilename)}
                    alt={content.introImage.altText || `${settings.siteName} intro image`}
                    width={900}
                    height={900}
                    className="h-full w-full object-cover"
                    unoptimized
                  />
                </div>
              ) : null}
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}

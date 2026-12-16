import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { HoverLift } from "@/components/site/hover-lift";
import { MenuCategoryNav } from "@/components/site/menu-category-nav";
import { Reveal } from "@/components/site/reveal";
import { Stagger, StaggerItem } from "@/components/site/stagger";
import { getPublicMenuCategories } from "@/models/category";
import { getPublicPageMetadataByKey } from "@/models/page-metadata";
import { getPublicSiteSettings } from "@/models/site-settings";
import { buildPageMetadata } from "@/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, pageMeta] = await Promise.all([
    getPublicSiteSettings(),
    getPublicPageMetadataByKey("menu"),
  ]);

  return buildPageMetadata({
    page: pageMeta,
    defaultMeta: {
      title: settings.defaultMetaTitle,
      description: settings.defaultMetaDescription,
      socialImage: settings.defaultShareImage,
    },
    fallback: {
      title: "Menu",
      description: `Browse ${settings.siteName}'s menu by category.`,
    },
    siteName: settings.siteName,
    path: "/menu",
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

function sectionId(slug: string): string {
  return `category-${slug}`;
}

export default async function MenuPage() {
  const [settings, categories] = await Promise.all([
    getPublicSiteSettings(),
    getPublicMenuCategories(),
  ]);

  // Public menu shows only active categories that currently have eligible items.
  const visibleCategories = categories.filter((category) => category.menuItems.length > 0);
  const itemCount = visibleCategories.reduce((sum, category) => sum + category.menuItems.length, 0);
  const seasonalSpecials = visibleCategories.flatMap((category) =>
    category.menuItems
      .filter((item) => item.isSeasonalSpecial)
      .map((item) => ({ ...item, categoryName: category.name })),
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:gap-16 lg:px-8 lg:py-20">
      <Reveal className="max-w-3xl space-y-5">
        <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Our menu
        </h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
          {settings.tagline || "Explore our drinks and treats, made for everyday moments."}
        </p>
      </Reveal>

      {visibleCategories.length === 0 ? (
        <section className="rounded-2xl border border-dashed bg-secondary/30 px-6 py-14 text-center sm:px-10">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">Menu coming soon</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
            We&apos;re getting our menu ready. Please check back soon for fresh drinks and treats.
          </p>
        </section>
      ) : (
        <>
          <Reveal className="space-y-4" delay={0.08}>
            <p className="text-sm text-muted-foreground">
              {itemCount} {itemCount === 1 ? "item" : "items"} across {visibleCategories.length}{" "}
              {visibleCategories.length === 1 ? "category" : "categories"}
            </p>
            <MenuCategoryNav categories={visibleCategories.map(({ id, name, slug }) => ({ id, name, slug }))} />
          </Reveal>

          {seasonalSpecials.length > 0 ? (
            <section aria-labelledby="seasonal-specials-heading" className="space-y-6">
              <Reveal>
                <h2
                  id="seasonal-specials-heading"
                  className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
                >
                  Seasonal specials
                </h2>
              </Reveal>
              <Stagger className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" step={0.1} trigger="inView">
                {seasonalSpecials.map((item) => (
                  <StaggerItem key={`special-${item.id}`} className="h-full">
                    <HoverLift className="group h-full">
                      <article className="relative flex h-full flex-col overflow-hidden rounded-xl border bg-card p-5 before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:ring-1 before:ring-inset before:ring-ring before:opacity-0 before:transition-opacity before:duration-300 hover:before:opacity-100 focus-within:before:opacity-100">
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">{item.categoryName}</p>
                            <h3 className="text-lg font-semibold tracking-tight text-foreground">{item.name}</h3>
                          </div>
                          <p className="shrink-0 text-sm font-medium text-foreground">
                            {formatPrice(item.price, item.currency)}
                          </p>
                        </div>
                        {item.shortDescription ? (
                          <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.shortDescription}</p>
                        ) : null}
                        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                          <p className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                            {item.highlightLabel.trim() || "Special"}
                          </p>
                          {!item.isAvailable ? (
                            <p className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                              Unavailable
                            </p>
                          ) : null}
                        </div>
                      </article>
                    </HoverLift>
                  </StaggerItem>
                ))}
              </Stagger>
            </section>
          ) : null}

          <div className="space-y-14 lg:space-y-16">
            {visibleCategories.map((category) => (
              <section
                key={category.id}
                id={sectionId(category.slug)}
                aria-labelledby={`${sectionId(category.slug)}-heading`}
                className="scroll-mt-32 space-y-6"
              >
                <Reveal className="max-w-2xl space-y-3">
                  <h2
                    id={`${sectionId(category.slug)}-heading`}
                    className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
                  >
                    {category.name}
                  </h2>
                  {category.description ? (
                    <p className="text-sm leading-6 text-muted-foreground sm:text-base">{category.description}</p>
                  ) : null}
                </Reveal>

                <Stagger as="ul" className="divide-y divide-border/70 border-y border-border/70" step={0.1} trigger="inView">
                  {category.menuItems.map((item) => (
                    <StaggerItem
                      as="li"
                      key={item.id}
                      className="group relative flex gap-4 py-4 transition-colors duration-300 hover:bg-secondary/50 focus-within:bg-secondary/50 sm:gap-6"
                    >
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border bg-muted/20 sm:h-24 sm:w-24">
                        {item.imageMedia ? (
                          <Image
                            src={mediaPath(item.imageMedia.storedFilename)}
                            alt={item.imageMedia.altText || item.name}
                            fill
                            sizes="96px"
                            className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.08] group-focus-within:scale-[1.08] motion-reduce:transition-none motion-reduce:transform-none"
                            unoptimized
                          />
                        ) : (
                          <span className="flex h-full items-center justify-center px-2 text-center text-xs text-muted-foreground">
                            Photo coming soon
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-4">
                          <h3 className="text-lg font-semibold tracking-tight text-foreground">{item.name}</h3>
                          <p className="shrink-0 text-sm font-medium text-foreground">
                            {formatPrice(item.price, item.currency)}
                          </p>
                        </div>
                        {item.shortDescription ? (
                          <p className="text-sm leading-6 text-muted-foreground">{item.shortDescription}</p>
                        ) : null}
                        {item.isSeasonalSpecial || !item.isAvailable ? (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {item.isSeasonalSpecial ? (
                              <p className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                                {item.highlightLabel.trim() || "Special"}
                              </p>
                            ) : null}
                            {!item.isAvailable ? (
                              <p className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                                Unavailable
                              </p>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <ArrowRight
                        aria-hidden="true"
                        className="hidden h-4 w-4 shrink-0 -translate-x-2 self-center text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 motion-reduce:transition-none motion-reduce:transform-none sm:block"
                      />
                    </StaggerItem>
                  ))}
                </Stagger>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

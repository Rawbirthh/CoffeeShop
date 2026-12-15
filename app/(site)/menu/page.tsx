import type { Metadata } from "next";
import Image from "next/image";
import { MenuCategoryNav } from "@/components/site/menu-category-nav";
import { Reveal } from "@/components/site/reveal";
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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:gap-14 lg:px-8 lg:py-20">
      <Reveal className="max-w-3xl space-y-5" y={20}>
        <p className="text-sm font-medium tracking-wide text-muted-foreground">{settings.siteName}</p>
        <div className="space-y-4">
          <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Our menu
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {settings.tagline || "Explore our drinks and treats, made for everyday moments."}
          </p>
        </div>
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
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                {itemCount} {itemCount === 1 ? "item" : "items"} across {visibleCategories.length}{" "}
                {visibleCategories.length === 1 ? "category" : "categories"}
              </p>
            </div>
            <MenuCategoryNav categories={visibleCategories.map(({ id, name, slug }) => ({ id, name, slug }))} />
          </div>

          {seasonalSpecials.length > 0 ? (
            <Reveal>
              <section aria-labelledby="seasonal-specials-heading" className="space-y-6">
                <div className="max-w-2xl space-y-3">
                  <p className="text-sm font-medium tracking-wide text-muted-foreground">From the menu</p>
                  <div className="space-y-2">
                    <h2
                      id="seasonal-specials-heading"
                      className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
                    >
                      Seasonal specials
                    </h2>
                    <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                      A few limited picks our team is excited to share right now.
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {seasonalSpecials.map((item) => (
                    <article
                      key={`special-${item.id}`}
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
                            className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] group-focus-within:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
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
                            <p className="text-xs font-medium tracking-wide text-muted-foreground">{item.categoryName}</p>
                            <h3 className="text-lg font-semibold tracking-tight text-foreground">{item.name}</h3>
                          </div>
                          <p className="shrink-0 text-sm font-medium text-foreground">
                            {formatPrice(item.price, item.currency)}
                          </p>
                        </div>

                        {item.shortDescription ? (
                          <p className="text-sm leading-6 text-muted-foreground">{item.shortDescription}</p>
                        ) : null}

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

          <div className="space-y-14 lg:space-y-16">
            {visibleCategories.map((category, index) => (
              <Reveal key={category.id} delay={index === 0 ? 0.04 : 0}>
                <section
                  id={sectionId(category.slug)}
                  aria-labelledby={`${sectionId(category.slug)}-heading`}
                  className="scroll-mt-24 space-y-6"
                >
                  <div className="max-w-2xl space-y-3">
                    <p className="text-sm font-medium tracking-wide text-muted-foreground">Category</p>
                    <div className="space-y-2">
                      <h2
                        id={`${sectionId(category.slug)}-heading`}
                        className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
                      >
                        {category.name}
                      </h2>
                      {category.description ? (
                        <p className="text-sm leading-6 text-muted-foreground sm:text-base">{category.description}</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {category.menuItems.map((item) => (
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
                              className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] group-focus-within:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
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
                              <p className="text-xs font-medium tracking-wide text-muted-foreground">{category.name}</p>
                              <h3 className="text-lg font-semibold tracking-tight text-foreground">{item.name}</h3>
                            </div>
                            <p className="shrink-0 text-sm font-medium text-foreground">
                              {formatPrice(item.price, item.currency)}
                            </p>
                          </div>

                          {item.shortDescription ? (
                            <p className="text-sm leading-6 text-muted-foreground">{item.shortDescription}</p>
                          ) : null}

                          {item.isSeasonalSpecial || !item.isAvailable ? (
                            <div className="flex flex-wrap gap-2">
                              {item.isSeasonalSpecial ? (
                                <p className="inline-flex rounded-full border border-[#d8c9a8] bg-[#f6f1e6] px-2.5 py-1 text-xs font-medium text-[#6a5a3a]">
                                  {item.highlightLabel.trim() || "Special"}
                                </p>
                              ) : null}
                              {!item.isAvailable ? (
                                <p className="inline-flex rounded-full border border-[#d8c9a8] bg-[#f6f1e6] px-2.5 py-1 text-xs font-medium text-[#6a5a3a]">
                                  Unavailable
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </Reveal>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

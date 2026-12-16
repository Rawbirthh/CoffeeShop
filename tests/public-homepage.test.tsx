// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { unoptimized, priority, fill, ...rest } = props;
    void unoptimized;
    void priority;
    void fill;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt="" {...rest} />;
  },
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/models/homepage", () => ({
  getPublicHomepageContent: vi.fn(),
}));

vi.mock("@/models/site-settings", () => ({
  getPublicSiteSettings: vi.fn(),
}));

vi.mock("@/models/testimonial", () => ({
  getPublicTestimonials: vi.fn(),
}));

vi.mock("@/models/announcement", () => ({
  getPublicAnnouncements: vi.fn(),
}));

vi.mock("@/models/menu-item", () => ({
  getPublicHighlightedMenuItems: vi.fn(),
}));

vi.mock("@/models/gallery", () => ({
  getPublicGalleryEntries: vi.fn(),
}));

vi.mock("@/models/category", () => ({
  getPublicMenuCategories: vi.fn(),
}));

vi.mock("@/models/shop-contact", () => ({
  getPublicShopContact: vi.fn(),
}));

import HomePage from "@/app/(site)/page";
import { getPublicHomepageContent } from "@/models/homepage";
import { getPublicSiteSettings } from "@/models/site-settings";
import { getPublicTestimonials } from "@/models/testimonial";
import { getPublicAnnouncements } from "@/models/announcement";
import { getPublicHighlightedMenuItems } from "@/models/menu-item";
import { getPublicGalleryEntries } from "@/models/gallery";
import { getPublicMenuCategories } from "@/models/category";
import { getPublicShopContact } from "@/models/shop-contact";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const emptyContact = {
  phone: "",
  email: "",
  address: "123 Coffee St",
  mapUrl: "",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  xUrl: "",
  timezone: "UTC",
  temporaryNotice: null,
  openingHours: [],
};

beforeEach(() => {
  vi.mocked(getPublicTestimonials).mockResolvedValue([] as never);
  vi.mocked(getPublicAnnouncements).mockResolvedValue([] as never);
  vi.mocked(getPublicHighlightedMenuItems).mockResolvedValue([] as never);
  vi.mocked(getPublicGalleryEntries).mockResolvedValue([] as never);
  vi.mocked(getPublicMenuCategories).mockResolvedValue([] as never);
  vi.mocked(getPublicShopContact).mockResolvedValue(emptyContact as never);
});

const settings = {
  siteName: "CoffeeShop",
  tagline: "Brewed with care",
  logoMedia: null,
  faviconMedia: null,
  primaryColor: null,
  accentColor: null,
  defaultMetaTitle: "",
  defaultMetaDescription: "",
  defaultShareImage: null,
};

function makeContent(overrides: Record<string, unknown> = {}) {
  return {
    heroHeadline: "Fresh coffee, every morning",
    heroSubheadline: "Small-batch brews and warm seats.",
    primaryCtaLabel: "Visit us",
    primaryCtaHref: "/about",
    secondaryCtaLabel: "See story",
    secondaryCtaHref: "https://example.com/story",
    heroVisible: true,
    heroDisplayOrder: 0,
    announcementText: "Holiday hours this weekend.",
    announcementLinkLabel: "Read more",
    announcementLinkHref: "https://example.com/notice",
    announcementVisible: true,
    announcementDisplayOrder: 1,
    featuredHeading: "Featured drinks",
    featuredVisible: true,
    featuredDisplayOrder: 2,
    introHeading: "Made for your daily pause",
    introBody: "We brew with care and keep things simple.",
    introVisible: true,
    introDisplayOrder: 3,
    heroImage: { id: 10, storedFilename: "hero.webp", altText: "Coffee bar" },
    introImage: { id: 11, storedFilename: "intro.webp", altText: "Pour over" },
    featuredItems: [
      {
        id: 1,
        name: "Latte",
        slug: "latte",
        shortDescription: "Smooth and balanced.",
        price: "4.50",
        currency: "USD",
        isAvailable: true,
        imageMedia: { id: 20, storedFilename: "latte.webp", altText: "Latte" },
        category: { name: "Coffee", slug: "coffee" },
      },
      {
        id: 2,
        name: "Mocha",
        slug: "mocha",
        shortDescription: "Chocolate and espresso.",
        price: "5.00",
        currency: "USD",
        isAvailable: false,
        imageMedia: null,
        category: { name: "Coffee", slug: "coffee" },
      },
    ],
    ...overrides,
  };
}

describe("Public homepage", () => {
  it("renders CMS-managed homepage content", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);

    const ui = await HomePage();
    render(ui);

    expect(screen.getByRole("heading", { name: "Fresh coffee, every morning", level: 1 })).toBeTruthy();
    expect(screen.getByText("Small-batch brews and warm seats.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Visit us" }).getAttribute("href")).toBe("/about");
    expect(screen.getByRole("link", { name: "See story" }).getAttribute("href")).toBe("https://example.com/story");
    expect(screen.getByText("Holiday hours this weekend.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Read more" }).getAttribute("href")).toBe("https://example.com/notice");
    expect(screen.getByRole("heading", { name: "Featured drinks" })).toBeTruthy();
    expect(screen.getByText("Latte")).toBeTruthy();
    expect(screen.getByText("Smooth and balanced.")).toBeTruthy();
    expect(screen.getByText("USD 4.50")).toBeTruthy();
    expect(screen.getAllByText("Coffee").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "Made for your daily pause" })).toBeTruthy();
    expect(screen.getByText("We brew with care and keep things simple.")).toBeTruthy();
    expect(screen.getByAltText("Coffee bar")).toBeTruthy();
    expect(screen.getByAltText("Pour over")).toBeTruthy();
    expect(screen.getByAltText("Latte")).toBeTruthy();
  });

  it("uses the approved section order and hides invisible homepage sections", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(
      makeContent({
        announcementVisible: false,
        featuredVisible: false,
      }) as never,
    );

    const { container } = render(await HomePage());

    expect(screen.queryByText("Holiday hours this weekend.")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Featured drinks" })).toBeNull();
    const headings = Array.from(container.querySelectorAll("h1, h2")).map((node) => node.textContent?.trim());
    expect(headings.indexOf("Fresh coffee, every morning")).toBeLessThan(
      headings.indexOf("Made for your daily pause"),
    );
  });

  it("shows unavailable label for visible unavailable featured items and no order controls", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);

    const { container } = render(await HomePage());

    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(container.textContent).not.toMatch(/add to cart|checkout|order now|buy now/i);
    expect(screen.queryByRole("button", { name: /add to cart|order/i })).toBeNull();
  });

  it("uses safe link handling for internal and external links", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);

    render(await HomePage());

    const internal = screen.getByRole("link", { name: "Visit us" });
    expect(internal.getAttribute("href")).toBe("/about");
    expect(internal.getAttribute("target")).toBeNull();

    const external = screen.getByRole("link", { name: "See story" });
    expect(external.getAttribute("href")).toBe("https://example.com/story");
    expect(external.getAttribute("target")).toBe("_blank");
    expect(external.getAttribute("rel")).toContain("noopener");
    expect(external.getAttribute("rel")).toContain("noreferrer");

    const announcement = screen.getByRole("link", { name: "Read more" });
    expect(announcement.getAttribute("target")).toBe("_blank");
    expect(announcement.getAttribute("rel")).toContain("noreferrer");
  });

  it("renders graceful fallbacks when optional content is missing or sections are hidden", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(
      makeContent({
        heroHeadline: "",
        heroSubheadline: "",
        primaryCtaLabel: "",
        primaryCtaHref: "",
        secondaryCtaLabel: "",
        secondaryCtaHref: "",
        heroImage: null,
        announcementText: "",
        announcementLinkLabel: "",
        announcementLinkHref: "",
        featuredHeading: "",
        featuredItems: [],
        introHeading: "",
        introBody: "",
        introImage: null,
        heroVisible: false,
        announcementVisible: false,
        featuredVisible: false,
        introVisible: false,
      }) as never,
    );

    const { container } = render(await HomePage());

    expect(screen.getByRole("heading", { name: `Welcome to ${settings.siteName}`, level: 1 })).toBeTruthy();
    expect(screen.getByText("Brewed with care")).toBeTruthy();
    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(screen.queryByText("Unavailable")).toBeNull();
  });

  it("does not leak admin/private data and has no broken placeholder route links", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);

    const { container } = render(await HomePage());
    const html = container.innerHTML;

    expect(html).not.toContain("passwordHash");
    expect(html).not.toContain("JWT_SECRET");
    expect(html).not.toContain("sessionId");
    expect(html).not.toContain("/admin/");
    expect(html).not.toContain("Dashboard");

    const hrefs = Array.from(container.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/menu");
    expect(hrefs).toContain("/gallery");
    expect(hrefs).toContain("/contact");
  });

  it("renders meaningful image alt text and a clear page heading structure", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);

    render(await HomePage());

    expect(screen.getByRole("heading", { level: 1, name: "Fresh coffee, every morning" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Featured drinks" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Made for your daily pause" })).toBeTruthy();
    const hero = screen.getByAltText("Coffee bar");
    expect(hero.getAttribute("src")).toContain("/media/hero.webp");
  });

  it("renders visible testimonials and hides the section when there are none", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);
    vi.mocked(getPublicTestimonials).mockResolvedValue([
      {
        id: 1,
        name: "Alex M.",
        quote: "Best latte in town.",
        roleLabel: "Regular customer",
        displayOrder: 0,
        imageMedia: { storedFilename: "guest.webp", altText: "Alex smiling" },
      },
      {
        id: 2,
        name: "Sam",
        quote: "Warm vibes and great coffee.",
        roleLabel: "",
        displayOrder: 1,
        imageMedia: null,
      },
    ] as never);

    const { container } = render(await HomePage());

    expect(screen.getByRole("heading", { level: 2, name: "What guests say" })).toBeTruthy();
    expect(screen.getAllByText("Alex M.").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Regular customer").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Best latte in town\./).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Warm vibes and great coffee.").length).toBeGreaterThan(0);
    expect(screen.getAllByAltText("Alex smiling")[0]?.getAttribute("src")).toContain("/media/guest.webp");
    expect(container.innerHTML).not.toContain("dangerouslySetInnerHTML");

    cleanup();
    vi.mocked(getPublicTestimonials).mockResolvedValue([] as never);
    render(await HomePage());
    expect(screen.queryByRole("heading", { name: "What guests say" })).toBeNull();
  });

  it("renders visible announcements and hides the section when there are none", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);
    vi.mocked(getPublicAnnouncements).mockResolvedValue([
      {
        id: 1,
        title: "Live Music Night",
        description: "Acoustic sets and seasonal drinks.",
        eventDateText: "Friday, 7:00 PM",
        ctaLabel: "See menu",
        ctaHref: "/menu",
        displayOrder: 0,
        imageMedia: { storedFilename: "event.webp", altText: "Musician at the cafe" },
      },
      {
        id: 2,
        title: "Holiday promotion",
        description: "Try our seasonal latte.",
        eventDateText: "",
        ctaLabel: "Details",
        ctaHref: "https://example.com/promo",
        displayOrder: 1,
        imageMedia: null,
      },
    ] as never);

    const { container } = render(await HomePage());

    expect(screen.getByRole("heading", { level: 2, name: "Live Music Night" })).toBeTruthy();
    expect(screen.getByText("Live Music Night")).toBeTruthy();
    expect(screen.getByText("Acoustic sets and seasonal drinks.")).toBeTruthy();
    expect(screen.getByText("Friday, 7:00 PM")).toBeTruthy();
    expect(screen.getByAltText("Musician at the cafe").getAttribute("src")).toContain("/media/event.webp");

    const internalCta = screen.getByRole("link", { name: "See menu" });
    expect(internalCta.getAttribute("href")).toBe("/menu");
    expect(internalCta.getAttribute("target")).toBeNull();

    const externalCta = screen.getByRole("link", { name: "Details" });
    expect(externalCta.getAttribute("href")).toBe("https://example.com/promo");
    expect(externalCta.getAttribute("target")).toBe("_blank");
    expect(externalCta.getAttribute("rel")).toContain("noopener");
    expect(externalCta.getAttribute("rel")).toContain("noreferrer");

    expect(container.innerHTML).not.toContain("dangerouslySetInnerHTML");

    cleanup();
    vi.mocked(getPublicAnnouncements).mockResolvedValue([] as never);
    render(await HomePage());
    expect(screen.queryByRole("heading", { name: "Live Music Night" })).toBeNull();
  });

  it("renders seasonal specials section when eligible highlighted items exist", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);
    vi.mocked(getPublicHighlightedMenuItems).mockResolvedValue([
      {
        id: 7,
        name: "Maple Latte",
        slug: "maple-latte",
        shortDescription: "Sweet and cozy.",
        price: "5.50",
        currency: "USD",
        isAvailable: true,
        displayOrder: 0,
        isSeasonalSpecial: true,
        highlightLabel: "Seasonal",
        imageMedia: null,
        category: { id: 10, name: "Coffee", slug: "coffee" },
      },
    ] as never);

    render(await HomePage());

    expect(screen.getByRole("heading", { level: 2, name: "Seasonal specials" })).toBeTruthy();
    expect(screen.getByText("Maple Latte")).toBeTruthy();
    expect(screen.getAllByText("Seasonal").length).toBeGreaterThan(0);
    expect(screen.getByText("USD 5.50")).toBeTruthy();
  });

  it("hides seasonal specials section when there are no highlighted items", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);
    vi.mocked(getPublicHighlightedMenuItems).mockResolvedValue([] as never);

    render(await HomePage());

    expect(screen.queryByRole("heading", { name: "Seasonal specials" })).toBeNull();
  });

  it("renders CMS menu categories and the visit block with safe links", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);
    vi.mocked(getPublicMenuCategories).mockResolvedValue([
      {
        id: 1,
        name: "Coffee",
        slug: "coffee",
        description: "Espresso drinks.",
        imageMedia: { storedFilename: "coffee.webp", altText: "Coffee bar" },
      },
    ] as never);
    vi.mocked(getPublicShopContact).mockResolvedValue({
      ...emptyContact,
      email: "hello@coffeeshop.test",
      mapUrl: "https://maps.example.com/shop",
      openingHours: [{ dayOfWeek: 0, label: "Monday", isClosed: false, openTime: "08:00", closeTime: "17:00" }],
    } as never);

    const { container } = render(await HomePage());

    expect(screen.getByRole("heading", { name: "Coffee" })).toBeTruthy();
    expect(container.querySelector('a[href="/menu#category-coffee"]')).toBeTruthy();
    expect(screen.getByText("Espresso drinks.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "hello@coffeeshop.test" }).getAttribute("href")).toBe(
      "mailto:hello@coffeeshop.test",
    );
    expect(screen.getByText("Monday")).toBeTruthy();
    expect(screen.getByText("08:00 - 17:00")).toBeTruthy();
  });

  it("renders a Featured-flagged item using the safe public shape", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(
      makeContent({
        featuredHeading: "Featured drinks",
        featuredItems: [
          {
            id: 12,
            name: "Cortado",
            slug: "cortado",
            shortDescription: "Short and strong.",
            price: "3.50",
            currency: "USD",
            isAvailable: true,
            imageMedia: { id: 30, storedFilename: "cortado.webp", altText: "Cortado glass" },
            category: { name: "Coffee", slug: "coffee" },
          },
        ],
      }) as never,
    );

    render(await HomePage());

    expect(screen.getByRole("heading", { level: 2, name: "Featured drinks" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Cortado" })).toBeTruthy();
    expect(screen.getByText("USD 3.50")).toBeTruthy();
    expect(screen.getByAltText("Cortado glass").getAttribute("src")).toContain("/media/cortado.webp");
  });

  it("uses visible gallery photos in the story section and hides them when empty", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicHomepageContent).mockResolvedValue(makeContent() as never);
    vi.mocked(getPublicGalleryEntries).mockResolvedValue([
      { id: 3, caption: "Our corner", altText: "Corner seat", imageMedia: { storedFilename: "corner.webp", altText: "Media alt" } },
      { id: 4, caption: "", altText: "Latte art", imageMedia: { storedFilename: "latte.webp", altText: "Media alt" } },
    ] as never);

    const { container } = render(await HomePage());

    expect(screen.getByAltText("Corner seat")).toBeTruthy();
    expect(screen.getByAltText("Latte art")).toBeTruthy();
    expect(container.querySelectorAll("img").length).toBeGreaterThanOrEqual(4);

    cleanup();
    vi.mocked(getPublicGalleryEntries).mockResolvedValue([] as never);
    render(await HomePage());
    expect(screen.queryByAltText("Corner seat")).toBeNull();
  });
});

// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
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

vi.mock("@/models/category", () => ({
  getPublicMenuCategories: vi.fn(),
}));

vi.mock("@/models/site-settings", () => ({
  getPublicSiteSettings: vi.fn(),
}));

import MenuPage from "@/app/(site)/menu/page";
import { getPublicMenuCategories } from "@/models/category";
import { getPublicSiteSettings } from "@/models/site-settings";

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

function makeCategories() {
  return [
    {
      id: 10,
      name: "Coffee",
      slug: "coffee",
      description: "Classic espresso drinks.",
      imageMedia: null,
      menuItems: [
        {
          id: 1,
          name: "Latte",
          slug: "latte",
          shortDescription: "Smooth and balanced.",
          price: "4.50",
          currency: "USD",
          isAvailable: true,
          isSeasonalSpecial: false,
          highlightLabel: "",
          displayOrder: 0,
          imageMedia: { storedFilename: "latte.webp", altText: "Latte in a cup" },
        },
        {
          id: 2,
          name: "Mocha",
          slug: "mocha",
          shortDescription: "Chocolate and espresso.",
          price: "5.00",
          currency: "USD",
          isAvailable: false,
          isSeasonalSpecial: false,
          highlightLabel: "",
          displayOrder: 1,
          imageMedia: null,
        },
      ],
    },
    {
      id: 11,
      name: "Tea",
      slug: "tea",
      description: "",
      imageMedia: null,
      menuItems: [
        {
          id: 3,
          name: "Jasmine Tea",
          slug: "jasmine-tea",
          shortDescription: "Light and floral.",
          price: { toString: () => "3.25" },
          currency: "USD",
          isAvailable: true,
          isSeasonalSpecial: false,
          highlightLabel: "",
          displayOrder: 0,
          imageMedia: null,
        },
      ],
    },
  ];
}

beforeEach(() => {
  // MenuCategoryNav uses IntersectionObserver for active section tracking.
  class MockIntersectionObserver {
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("Public menu page", () => {
  it("renders active categories and visible items with prices and category navigation", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicMenuCategories).mockResolvedValue(makeCategories() as never);

    const ui = await MenuPage();
    render(ui);

    expect(screen.getByRole("heading", { name: "Our menu", level: 1 })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Coffee", level: 2 })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Tea", level: 2 })).toBeTruthy();
    expect(screen.getByText("Classic espresso drinks.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Latte", level: 3 })).toBeTruthy();
    expect(screen.getByText("Smooth and balanced.")).toBeTruthy();
    expect(screen.getByText("USD 4.50")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Mocha", level: 3 })).toBeTruthy();
    expect(screen.getByText("USD 5.00")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Jasmine Tea", level: 3 })).toBeTruthy();
    expect(screen.getByText("USD 3.25")).toBeTruthy();

    const nav = screen.getByRole("navigation", { name: "Menu categories" });
    expect(within(nav).getByRole("link", { name: "Coffee" }).getAttribute("href")).toBe("#category-coffee");
    expect(within(nav).getByRole("link", { name: "Tea" }).getAttribute("href")).toBe("#category-tea");

    expect(document.getElementById("category-coffee")).toBeTruthy();
    expect(document.getElementById("category-tea")).toBeTruthy();

    const img = screen.getByAltText("Latte in a cup") as HTMLImageElement;
    expect(img.getAttribute("src")).toContain("/media/latte.webp");
  });

  it("shows unavailable label for visible unavailable items and has no cart/order controls", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicMenuCategories).mockResolvedValue(makeCategories() as never);

    const { container } = render(await MenuPage());

    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(container.textContent).not.toMatch(/add to cart|checkout|order now|buy now/i);
    expect(screen.queryByRole("button", { name: /add to cart|order|checkout|buy/i })).toBeNull();
  });

  it("renders safe fallback when there are no public menu categories/items", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicMenuCategories).mockResolvedValue([] as never);

    render(await MenuPage());

    expect(screen.getByRole("heading", { name: "Our menu", level: 1 })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Menu coming soon" })).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "Menu categories" })).toBeNull();
  });

  it("hides active categories that have no eligible items and keeps item order/sections stable", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicMenuCategories).mockResolvedValue([
      { id: 10, name: "Coffee", slug: "coffee", description: "", imageMedia: null, menuItems: [] },
      {
        id: 11,
        name: "Tea",
        slug: "tea",
        description: "",
        imageMedia: null,
        menuItems: [
          {
            id: 3,
            name: "Jasmine Tea",
            slug: "jasmine-tea",
            shortDescription: "Light and floral.",
            price: "3.00",
            currency: "USD",
            isAvailable: true,
            isSeasonalSpecial: false,
            highlightLabel: "",
            displayOrder: 0,
            imageMedia: null,
          },
        ],
      },
    ] as never);

    const { container } = render(await MenuPage());

    expect(screen.queryByRole("heading", { name: "Coffee", level: 2 })).toBeNull();
    expect(screen.getByRole("heading", { name: "Tea", level: 2 })).toBeTruthy();
    const headings = Array.from(container.querySelectorAll("h2")).map((n) => n.textContent?.trim());
    expect(headings).toContain("Tea");
    expect(headings).not.toContain("Coffee");
  });

  it("does not leak admin/private data or unsafe markup", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicMenuCategories).mockResolvedValue([
      {
        id: 10,
        name: "Coffee",
        slug: "coffee",
        description: "Hello <script>alert('xss')</script>",
        imageMedia: null,
        menuItems: [
          {
            id: 1,
            name: "Latte <b>bold</b>",
            slug: "latte",
            shortDescription: "Safe <img src=x onerror=alert(1)> text",
            price: "4.50",
            currency: "USD",
            isAvailable: true,
            isSeasonalSpecial: false,
            highlightLabel: "",
            displayOrder: 0,
            imageMedia: null,
          },
        ],
      },
    ] as never);

    const { container } = render(await MenuPage());
    const html = container.innerHTML;

    expect(screen.getByText("Hello <script>alert('xss')</script>")).toBeTruthy();
    expect(screen.getByText("Latte <b>bold</b>")).toBeTruthy();
    expect(container.querySelector("script")).toBeNull();
    expect(html).not.toContain("passwordHash");
    expect(html).not.toContain("JWT_SECRET");
    expect(html).not.toContain("sessionId");
    expect(html).not.toContain("/admin/");
    expect(html).not.toContain("Dashboard");
    expect(html).not.toContain("dangerouslySetInnerHTML");
  });

  it("renders image fallback when no item image exists", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicMenuCategories).mockResolvedValue(makeCategories() as never);

    render(await MenuPage());

    expect(screen.getAllByText("Photo coming soon").length).toBeGreaterThan(0);
  });

  it("shows seasonal specials section and badges for eligible highlighted items only", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicMenuCategories).mockResolvedValue([
      {
        id: 10,
        name: "Coffee",
        slug: "coffee",
        description: "",
        imageMedia: null,
        menuItems: [
          {
            id: 1,
            name: "Latte",
            slug: "latte",
            shortDescription: "Smooth and balanced.",
            price: "4.50",
            currency: "USD",
            isAvailable: true,
            isSeasonalSpecial: true,
            highlightLabel: "Seasonal",
            displayOrder: 0,
            imageMedia: null,
          },
          {
            id: 2,
            name: "Americano",
            slug: "americano",
            shortDescription: "Simple and bold.",
            price: "3.00",
            currency: "USD",
            isAvailable: true,
            isSeasonalSpecial: false,
            highlightLabel: "",
            displayOrder: 1,
            imageMedia: null,
          },
        ],
      },
    ] as never);

    render(await MenuPage());

    expect(screen.getByRole("heading", { name: "Seasonal specials", level: 2 })).toBeTruthy();
    expect(screen.getAllByText("Seasonal").length).toBeGreaterThan(0);
    // Highlighted item appears in both the specials section and its normal category section.
    expect(screen.getAllByRole("heading", { name: "Latte", level: 3 }).length).toBeGreaterThan(1);
    expect(screen.getByRole("heading", { name: "Americano", level: 3 })).toBeTruthy();
    // Non-special item should not get the special badge text as its own badge label in this setup.
    expect(screen.queryByText("Special")).toBeNull();
  });
});


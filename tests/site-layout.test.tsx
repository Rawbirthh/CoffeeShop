// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getPublicSiteSettings: vi.fn(),
  getPublicShopContact: vi.fn(),
  usePathname: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: mocks.usePathname,
}));

// Render next/image as a plain img in jsdom tests.
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { unoptimized, priority, ...rest } = props;
    void unoptimized;
    void priority;
    return <img alt="" {...(rest as Record<string, unknown>)} />;
  },
}));

vi.mock("@/models/site-settings", () => ({
  getPublicSiteSettings: mocks.getPublicSiteSettings,
}));

vi.mock("@/models/shop-contact", () => ({
  getPublicShopContact: mocks.getPublicShopContact,
}));

import SiteLayout from "@/app/(site)/layout";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getEnabledPublicNavItems } from "@/components/site/public-nav";

const baseSettings = {
  siteName: "CoffeeShop",
  tagline: "Fresh coffee, served daily.",
  primaryColor: null,
  accentColor: null,
  logoMedia: null,
  faviconMedia: null,
  defaultMetaTitle: "",
  defaultMetaDescription: "",
  defaultShareImage: null,
};

const baseContact = {
  phone: "+855 12 345 678",
  email: "hello@coffeeshop.test",
  address: "123 Coffee St\nPhnom Penh",
  mapUrl: "https://maps.example.com/shop",
  facebookUrl: "https://facebook.com/coffeeshop",
  instagramUrl: "https://instagram.com/coffeeshop",
  tiktokUrl: "",
  xUrl: "https://x.com/coffeeshop",
  timezone: "Asia/Phnom_Penh",
  temporaryNotice: "Holiday hours this week.",
  openingHours: [
    { dayOfWeek: 0, label: "Monday", isClosed: false, openTime: "08:00", closeTime: "17:00" },
    { dayOfWeek: 1, label: "Tuesday", isClosed: false, openTime: "08:00", closeTime: "17:00" },
    { dayOfWeek: 2, label: "Wednesday", isClosed: true, openTime: null, closeTime: null },
    { dayOfWeek: 3, label: "Thursday", isClosed: false, openTime: "08:00", closeTime: "17:00" },
    { dayOfWeek: 4, label: "Friday", isClosed: false, openTime: "08:00", closeTime: "17:00" },
    { dayOfWeek: 5, label: "Saturday", isClosed: false, openTime: "09:00", closeTime: "16:00" },
    { dayOfWeek: 6, label: "Sunday", isClosed: true, openTime: null, closeTime: null },
  ],
};

beforeEach(() => {
  mocks.usePathname.mockReturnValue("/");
  mocks.getPublicSiteSettings.mockResolvedValue(baseSettings);
  mocks.getPublicShopContact.mockResolvedValue(baseContact);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("SiteHeader", () => {
  it("renders site name and enabled nav links, with logo when present", () => {
    render(
      <SiteHeader
        settings={{
          ...baseSettings,
          logoMedia: { id: 10, storedFilename: "logo.png", altText: "CoffeeShop logo" },
        }}
        navItems={getEnabledPublicNavItems()}
      />,
    );

    expect(screen.getByRole("link", { name: /CoffeeShop/i }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("img", { name: "CoffeeShop logo" }).getAttribute("src")).toContain(
      "/media/logo.png",
    );
    expect(screen.getAllByRole("link", { name: "Home" })[0]?.getAttribute("href")).toBe("/");
    expect(screen.getAllByRole("link", { name: "About" })[0]?.getAttribute("href")).toBe("/about");
  });
});

describe("SiteFooter", () => {
  it("renders contact, social links, opening hours, and temporary notice", () => {
    render(<SiteFooter settings={baseSettings} contact={baseContact} />);

    expect(screen.getByText("Fresh coffee, served daily.")).toBeTruthy();
    expect(screen.getByText("Holiday hours this week.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "+855 12 345 678" }).getAttribute("href")).toBe("tel:+85512345678");
    expect(screen.getByRole("link", { name: "hello@coffeeshop.test" }).getAttribute("href")).toBe(
      "mailto:hello@coffeeshop.test",
    );
    expect(screen.getByText(/123 Coffee St/)).toBeTruthy();

    const facebook = screen.getByRole("link", { name: "Facebook" });
    expect(facebook.getAttribute("href")).toBe("https://facebook.com/coffeeshop");
    expect(facebook.getAttribute("target")).toBe("_blank");
    expect(facebook.getAttribute("rel")).toContain("noreferrer");
    expect(facebook.getAttribute("rel")).toContain("noopener");

    expect(screen.getByText("Monday")).toBeTruthy();
    expect(screen.getAllByText("08:00 - 17:00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Closed").length).toBeGreaterThan(0);
    expect(screen.getByText("Times shown in Asia/Phnom_Penh.")).toBeTruthy();
  });

  it("hides optional content when values are empty", () => {
    render(
      <SiteFooter
        settings={{ ...baseSettings, tagline: "" }}
        contact={{
          ...baseContact,
          phone: "",
          email: "",
          address: "",
          facebookUrl: "",
          instagramUrl: "",
          tiktokUrl: "",
          xUrl: "",
          temporaryNotice: null,
        }}
      />,
    );

    expect(screen.queryByRole("link", { name: "Facebook" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Instagram" })).toBeNull();
    expect(screen.queryByText("Holiday hours this week.")).toBeNull();
    expect(screen.getByText("Contact details coming soon.")).toBeTruthy();
  });
});

describe("Public nav and layout safety", () => {
  it("renders only implemented routes and no broken placeholder nav links", async () => {
    const ui = await SiteLayout({ children: <div>Page content</div> });
    render(ui);

    expect(screen.getAllByRole("link", { name: "Home" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Menu" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "About" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Gallery" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Contact" }).length).toBeGreaterThan(0);

    const menuLinks = screen.getAllByRole("link", { name: "Menu" });
    for (const link of menuLinks) {
      expect(link.getAttribute("href")).toBe("/menu");
    }
    const galleryLinks = screen.getAllByRole("link", { name: "Gallery" });
    for (const link of galleryLinks) {
      expect(link.getAttribute("href")).toBe("/gallery");
    }
    const contactLinks = screen.getAllByRole("link", { name: "Contact" });
    for (const link of contactLinks) {
      expect(link.getAttribute("href")).toBe("/contact");
    }
  });

  it("does not expose admin controls/data in the primary public nav", async () => {
    const ui = await SiteLayout({ children: <div>Page content</div> });
    render(ui);

    const header = screen.getByRole("banner");
    expect(within(header).queryByRole("link", { name: /admin sign in/i })).toBeNull();
    expect(within(header).queryByRole("link", { name: /dashboard/i })).toBeNull();
    expect(within(header).queryByRole("button", { name: /sign out/i })).toBeNull();

    // Discreet footer utility link is allowed; primary nav must not link to /admin.
    expect(screen.getByRole("link", { name: "Admin" }).getAttribute("href")).toBe("/login");

    const text = document.body.textContent ?? "";
    for (const forbidden of ["passwordHash", "JWT_SECRET", "sessionId", "Dashboard"]) {
      expect(text).not.toContain(forbidden);
    }
  });

  it("renders skip link and main landmark", async () => {
    const ui = await SiteLayout({ children: <div>Page content</div> });
    render(ui);

    const skip = screen.getByRole("link", { name: "Skip to content" });
    expect(skip.getAttribute("href")).toBe("#main-content");
    expect(screen.getByRole("main").getAttribute("id")).toBe("main-content");
  });
});

describe("MobileNav", () => {
  it("toggles with accessible state and Escape closes it", async () => {
    const user = userEvent.setup();
    render(<SiteHeader settings={baseSettings} navItems={getEnabledPublicNavItems()} />);

    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-controls")).toBe("public-mobile-nav");

    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Close menu" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("navigation", { name: "Mobile primary" })).toBeTruthy();

    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
  });
});

describe("Site layout source guard", () => {
  it("keeps force-dynamic and wires header/footer/skip target", () => {
    const source = readFileSync(join(process.cwd(), "app", "(site)", "layout.tsx"), "utf8");

    expect(source).toContain('export const dynamic = "force-dynamic"');
    expect(source).toContain("SiteHeader");
    expect(source).toContain("SiteFooter");
    expect(source).toContain("getPublicSiteSettings");
    expect(source).toContain("getPublicShopContact");
    expect(source).toContain('id="main-content"');
    expect(source).toContain("Skip to content");
  });
});

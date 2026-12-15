// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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

vi.mock("@/models/shop-contact", () => ({
  getPublicShopContact: vi.fn(),
}));

vi.mock("@/models/site-settings", () => ({
  getPublicSiteSettings: vi.fn(),
}));

vi.mock("@/actions/contact-form", () => ({
  submitContactMessage: vi.fn(),
}));

import ContactPage from "@/app/(site)/contact/page";
import { getPublicShopContact } from "@/models/shop-contact";
import { getPublicSiteSettings } from "@/models/site-settings";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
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

describe("Public contact page", () => {
  it("renders contact details, opening hours, notice, and safe external links", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicShopContact).mockResolvedValue(baseContact as never);

    const ui = await ContactPage();
    const { container } = render(ui);

    expect(screen.getByRole("heading", { name: "Contact & location", level: 1 })).toBeTruthy();
    expect(screen.getByText("Holiday hours this week.")).toBeTruthy();
    expect(screen.getByText(/123 Coffee St/)).toBeTruthy();

    const phone = screen.getByRole("link", { name: "+855 12 345 678" });
    expect(phone.getAttribute("href")).toBe("tel:+85512345678");

    const email = screen.getByRole("link", { name: "hello@coffeeshop.test" });
    expect(email.getAttribute("href")).toBe("mailto:hello@coffeeshop.test");

    const map = screen.getByRole("link", { name: "Get directions" });
    expect(map.getAttribute("href")).toBe("https://maps.example.com/shop");
    expect(map.getAttribute("target")).toBe("_blank");
    expect(map.getAttribute("rel")).toContain("noreferrer");
    expect(map.getAttribute("rel")).toContain("noopener");

    const facebook = screen.getByRole("link", { name: "Facebook" });
    expect(facebook.getAttribute("href")).toBe("https://facebook.com/coffeeshop");
    expect(facebook.getAttribute("target")).toBe("_blank");
    expect(facebook.getAttribute("rel")).toContain("noreferrer");
    expect(facebook.getAttribute("rel")).toContain("noopener");

    const xLink = screen.getByRole("link", { name: "X" });
    expect(xLink.getAttribute("href")).toBe("https://x.com/coffeeshop");
    expect(screen.queryByRole("link", { name: "TikTok" })).toBeNull();

    expect(screen.getByText("Monday")).toBeTruthy();
    expect(screen.getByText("Wednesday")).toBeTruthy();
    expect(screen.getAllByText("08:00 - 17:00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Closed").length).toBeGreaterThan(0);
    expect(screen.getByText(/Times shown in/)).toBeTruthy();
    expect(screen.getByText("Asia/Phnom_Penh")).toBeTruthy();

    // Contact form is present (public submission entry point).
    expect(screen.getByRole("heading", { name: "Send us a message" })).toBeTruthy();
    expect(screen.getByLabelText("Name")).toBeTruthy();
    expect(screen.getByLabelText("Email")).toBeTruthy();
    expect(screen.getByLabelText("Message")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Send message" })).toBeTruthy();

    // Closed day should not render blank open/close times.
    const pageText = container.textContent ?? "";
    expect(pageText).toContain("Wednesday");
    expect(pageText).toContain("Closed");
  });

  it("hides optional content gracefully when values are missing", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicShopContact).mockResolvedValue({
      ...baseContact,
      phone: "",
      email: "",
      address: "",
      mapUrl: "",
      facebookUrl: "",
      instagramUrl: "",
      tiktokUrl: "",
      xUrl: "",
      temporaryNotice: null,
    } as never);

    const ui = await ContactPage();
    render(ui);

    expect(screen.getByRole("heading", { name: "Contact & location", level: 1 })).toBeTruthy();
    expect(screen.getByText("Contact details will be available soon.")).toBeTruthy();
    expect(screen.getByText("Address and directions will be available soon.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Get directions" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Facebook" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Instagram" })).toBeNull();
    expect(screen.queryByRole("link", { name: "X" })).toBeNull();
    expect(screen.queryByText("Holiday hours this week.")).toBeNull();
    expect(screen.queryByRole("link", { name: /\+855/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /hello@coffeeshop\.test/ })).toBeNull();

    // Hours still render (always present).
    expect(screen.getByText("Opening hours")).toBeTruthy();
    expect(screen.getByText("Monday")).toBeTruthy();
    expect(screen.getAllByText("Closed").length).toBeGreaterThan(0);
  });

  it("does not expose admin controls or internal/sensitive fields", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicShopContact).mockResolvedValue(baseContact as never);

    const ui = await ContactPage();
    const { container } = render(ui);
    const text = container.textContent ?? "";

    expect(screen.queryByRole("link", { name: /edit/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /save/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /dashboard/i })).toBeNull();

    for (const forbidden of [
      "passwordHash",
      "JWT_SECRET",
      "sessionId",
      "createdAt",
      "updatedAt",
      "temporaryNoticeEnabled",
      "/admin/",
    ]) {
      expect(text).not.toContain(forbidden);
    }
  });
});

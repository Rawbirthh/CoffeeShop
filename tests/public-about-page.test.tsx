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

vi.mock("@/models/about", () => ({
  getPublicAboutContent: vi.fn(),
}));

vi.mock("@/models/site-settings", () => ({
  getPublicSiteSettings: vi.fn(),
}));

import AboutPage from "@/app/(site)/about/page";
import { getPublicAboutContent } from "@/models/about";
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

describe("Public about page", () => {
  it("renders CMS-managed about content with menu CTA", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicAboutContent).mockResolvedValue({
      title: "Our story",
      intro: "We started small.",
      missionTitle: "Our mission",
      missionBody: "Serve good coffee.",
      valuesTitle: "Our values",
      valuesBody: "Care and craft.",
      heroImage: { id: 1, storedFilename: "hero image.webp", altText: "Coffee bar" },
      sections: [
        {
          heading: "Beginning",
          body: "It started here.",
          displayOrder: 0,
          imageMedia: { id: 2, storedFilename: "beginning.webp", altText: "First shop" },
        },
        {
          heading: "Today",
          body: "Still brewing.",
          displayOrder: 1,
          imageMedia: null,
        },
      ],
    } as never);

    const ui = await AboutPage();
    render(ui);

    expect(screen.getByRole("heading", { name: "Our story", level: 1 })).toBeTruthy();
    expect(screen.getByText("We started small.")).toBeTruthy();
    expect(screen.getByText("Beginning")).toBeTruthy();
    expect(screen.getByText("Today")).toBeTruthy();
    expect(screen.getByText("Our mission")).toBeTruthy();
    expect(screen.getByText("Our values")).toBeTruthy();

    const hero = screen.getByAltText("Coffee bar");
    expect(hero.getAttribute("src")).toContain("/media/hero%20image.webp");
    expect(screen.getByAltText("First shop")).toBeTruthy();

    const menuLink = screen.getByRole("link", { name: /view the menu/i });
    expect(menuLink.getAttribute("href")).toBe("/menu");
  });

  it("hides empty optional blocks and renders safe plain text", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicAboutContent).mockResolvedValue({
      title: "Safe title",
      intro: "Hello <script>alert('xss')</script>",
      missionTitle: "",
      missionBody: "",
      valuesTitle: "",
      valuesBody: "",
      heroImage: null,
      sections: [],
    } as never);

    const ui = await AboutPage();
    const { container } = render(ui);

    expect(screen.getByRole("heading", { level: 1, name: "Safe title" })).toBeTruthy();
    expect(screen.getByText("Hello <script>alert('xss')</script>")).toBeTruthy();
    expect(container.querySelector("script")).toBeNull();
    expect(screen.queryByText("Mission")).toBeNull();
    expect(screen.queryByText("Values")).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("respects model-provided section order and uses meaningful image alt fallbacks", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicAboutContent).mockResolvedValue({
      title: "Our story",
      intro: "Intro",
      missionTitle: "",
      missionBody: "",
      valuesTitle: "",
      valuesBody: "",
      heroImage: { id: 1, storedFilename: "hero.webp", altText: "" },
      sections: [
        {
          heading: "First",
          body: "First body",
          displayOrder: 0,
          imageMedia: { id: 2, storedFilename: "first.webp", altText: "" },
        },
        {
          heading: "Second",
          body: "Second body",
          displayOrder: 1,
          imageMedia: null,
        },
      ],
    } as never);

    const ui = await AboutPage();
    const { container } = render(ui);

    const headings = Array.from(container.querySelectorAll("h3")).map((node) => node.textContent);
    expect(headings).toEqual(["First", "Second"]);

    // Empty alt falls back to a meaningful label (title/section heading context).
    expect(screen.getByAltText("Our story image")).toBeTruthy();
    expect(screen.getByAltText("First")).toBeTruthy();
  });

  it("shows safe fallback content when CMS about content is empty", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicAboutContent).mockResolvedValue({
      title: "",
      intro: "",
      missionTitle: "",
      missionBody: "",
      valuesTitle: "",
      valuesBody: "",
      heroImage: null,
      sections: [],
    } as never);

    const ui = await AboutPage();
    render(ui);

    expect(screen.getByRole("heading", { name: "About CoffeeShop", level: 1 })).toBeTruthy();
    expect(screen.getByText("Brewed with care")).toBeTruthy();
    expect(screen.getByRole("link", { name: /view the menu/i }).getAttribute("href")).toBe("/menu");
  });

  it("does not expose admin controls or sensitive fields", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicAboutContent).mockResolvedValue({
      title: "Our story",
      intro: "Intro",
      missionTitle: "",
      missionBody: "",
      valuesTitle: "",
      valuesBody: "",
      heroImage: null,
      sections: [],
    } as never);

    const ui = await AboutPage();
    const { container } = render(ui);
    const text = container.textContent ?? "";

    expect(screen.queryByRole("link", { name: /edit/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /save/i })).toBeNull();
    for (const forbidden of ["passwordHash", "JWT_SECRET", "sessionId", "Dashboard"]) {
      expect(text).not.toContain(forbidden);
    }
  });
});

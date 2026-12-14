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
};

describe("Public about page", () => {
  it("renders CMS-managed about content", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicAboutContent).mockResolvedValue({
      title: "Our story",
      intro: "We started small.",
      missionTitle: "Our mission",
      missionBody: "Serve good coffee.",
      valuesTitle: "Our values",
      valuesBody: "Care and craft.",
      heroImage: { id: 1, storedFilename: "hero.webp", altText: "Coffee bar" },
      sections: [
        {
          heading: "Beginning",
          body: "It started here.",
          displayOrder: 0,
          imageMedia: { id: 2, storedFilename: "beginning.webp", altText: "First shop" },
        },
      ],
    } as never);

    const ui = await AboutPage();
    render(ui);

    expect(screen.getByRole("heading", { name: "Our story" })).toBeTruthy();
    expect(screen.getByText("We started small.")).toBeTruthy();
    expect(screen.getByText("Beginning")).toBeTruthy();
    expect(screen.getByText("Our mission")).toBeTruthy();
    expect(screen.getByText("Our values")).toBeTruthy();
    expect(screen.getByAltText("Coffee bar")).toBeTruthy();
    expect(screen.getByAltText("First shop")).toBeTruthy();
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

    expect(screen.getByText("Safe title")).toBeTruthy();
    expect(screen.getByText("Hello <script>alert('xss')</script>")).toBeTruthy();
    expect(container.querySelector("script")).toBeNull();
    expect(screen.queryByText("Mission")).toBeNull();
    expect(screen.queryByText("Values")).toBeNull();
  });
});
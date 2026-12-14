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

vi.mock("@/models/gallery", () => ({
  getPublicGalleryEntries: vi.fn(),
}));

vi.mock("@/models/site-settings", () => ({
  getPublicSiteSettings: vi.fn(),
}));

import GalleryPage from "@/app/(site)/gallery/page";
import { getPublicGalleryEntries } from "@/models/gallery";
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

describe("Public gallery page", () => {
  it("renders visible gallery entries with alt text, captions, and safe media URLs in order", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicGalleryEntries).mockResolvedValue([
      {
        id: 2,
        caption: "Morning light at the bar",
        altText: "Coffee bar in morning light",
        displayOrder: 0,
        imageMedia: { storedFilename: "bar photo.webp", altText: "Media alt" },
      },
      {
        id: 5,
        caption: "",
        altText: "Latte art close up",
        displayOrder: 1,
        imageMedia: { storedFilename: "latte.webp", altText: "Unused media alt" },
      },
    ] as never);

    const ui = await GalleryPage();
    const { container } = render(ui);

    expect(screen.getByRole("heading", { name: "Gallery", level: 1 })).toBeTruthy();
    expect(screen.getByText("Morning light at the bar")).toBeTruthy();

    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(2);
    expect(images[0]?.getAttribute("alt")).toBe("Coffee bar in morning light");
    expect(images[0]?.getAttribute("src")).toContain("/media/bar%20photo.webp");
    expect(images[1]?.getAttribute("alt")).toBe("Latte art close up");
    expect(images[1]?.getAttribute("src")).toContain("/media/latte.webp");

    // Model-provided order is preserved.
    const figureTexts = Array.from(container.querySelectorAll("figure")).map((figure) => figure.textContent ?? "");
    expect(figureTexts[0]).toContain("Morning light at the bar");
    expect(figureTexts[1]).not.toContain("Morning light at the bar");

    // Missing caption is handled gracefully (no empty figcaption rendered).
    expect(container.querySelectorAll("figcaption")).toHaveLength(1);
  });

  it("renders a clean empty state when there are no visible entries", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicGalleryEntries).mockResolvedValue([] as never);

    const ui = await GalleryPage();
    render(ui);

    expect(screen.getByRole("heading", { name: "Photos coming soon", level: 2 })).toBeTruthy();
    expect(screen.getByText(/gathering photos of our coffee shop/i)).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("does not expose admin controls or sensitive/internal fields", async () => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicGalleryEntries).mockResolvedValue([
      {
        id: 1,
        caption: "Corner seat",
        altText: "Corner seating area",
        displayOrder: 0,
        imageMedia: { storedFilename: "corner.webp", altText: "Corner" },
      },
    ] as never);

    const ui = await GalleryPage();
    const { container } = render(ui);
    const text = container.textContent ?? "";

    expect(screen.queryByRole("link", { name: /edit/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /save/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();

    for (const forbidden of [
      "passwordHash",
      "JWT_SECRET",
      "sessionId",
      "Dashboard",
      "isVisible",
      "createdAt",
      "imageMediaId",
    ]) {
      expect(text).not.toContain(forbidden);
    }
  });
});

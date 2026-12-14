import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPageMetadata, buildRootMetadata } from "@/lib/site-metadata";

const defaultMeta = {
  title: "Default title",
  description: "Default description",
  socialImage: { storedFilename: "default.jpg", altText: "Default image" },
};

describe("site metadata helper", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses page override before content fallback, default, and site identity", () => {
    const metadata = buildPageMetadata({
      page: { title: "Page title", description: "Page desc", socialImage: null },
      defaultMeta,
      fallback: { title: "Fallback title", description: "Fallback desc" },
      siteName: "CoffeeShop",
      path: "/about",
    });

    expect(metadata.title).toBe("Page title");
    expect(metadata.description).toBe("Page desc");
  });

  it("falls back to content then default then site identity", () => {
    const fromFallback = buildPageMetadata({
      page: { title: "", description: "", socialImage: null },
      defaultMeta,
      fallback: { title: "About CoffeeShop", description: "Story" },
      siteName: "CoffeeShop",
      path: "/about",
    });
    expect(fromFallback.title).toBe("About CoffeeShop");
    expect(fromFallback.description).toBe("Story");

    const fromDefault = buildPageMetadata({
      page: { title: "", description: "", socialImage: null },
      defaultMeta,
      fallback: { title: "", description: "" },
      siteName: "CoffeeShop",
      path: "/menu",
    });
    expect(fromDefault.title).toBe("Default title");
    expect(fromDefault.description).toBe("Default description");

    const fromSite = buildPageMetadata({
      page: null,
      defaultMeta: { title: "", description: "", socialImage: null },
      fallback: { title: "", description: "" },
      siteName: "CoffeeShop",
      path: "/menu",
    });
    expect(fromSite.title).toBe("CoffeeShop");
  });

  it("includes social image and omits canonical when SITE_URL is missing", () => {
    delete process.env.SITE_URL;
    const metadata = buildPageMetadata({
      page: { title: "Menu", description: "Desc", socialImage: { storedFilename: "menu.jpg", altText: "Menu image" } },
      defaultMeta,
      fallback: { title: "Menu", description: "Fallback" },
      siteName: "CoffeeShop",
      path: "/menu",
    });

    expect(metadata.alternates).toBeUndefined();
    expect((metadata.openGraph as { images?: Array<{ url: string }> } | undefined)?.images?.[0].url).toBe("/media/menu.jpg");
    expect((metadata.twitter as { images?: string[] } | undefined)?.images?.[0]).toBe("/media/menu.jpg");
  });

  it("sets canonical and metadataBase only for a valid SITE_URL", () => {
    vi.stubEnv("SITE_URL", "https://coffee.example.com");
    const root = buildRootMetadata({
      defaultMeta,
      siteName: "CoffeeShop",
      tagline: "Tagline",
      favicon: { storedFilename: "icon.png", altText: "icon" },
    });
    const page = buildPageMetadata({
      page: { title: "Contact", description: "Call us", socialImage: null },
      defaultMeta,
      fallback: { title: "Contact", description: "Fallback" },
      siteName: "CoffeeShop",
      path: "/contact",
    });

    expect(root.metadataBase?.toString()).toBe("https://coffee.example.com/");
    expect((page.alternates as { canonical?: string } | undefined)?.canonical).toBe("/contact");
    expect((root.icons as { icon?: Array<{ url: string }> } | undefined)?.icon?.[0].url).toBe("/media/icon.png");
  });

  it("ignores invalid SITE_URL", () => {
    vi.stubEnv("SITE_URL", "javascript:alert(1)");
    const page = buildPageMetadata({
      page: { title: "Contact", description: "Call us", socialImage: null },
      defaultMeta: { title: "", description: "", socialImage: null },
      fallback: { title: "Contact", description: "Fallback" },
      siteName: "CoffeeShop",
      path: "/contact",
    });

    expect(page.alternates).toBeUndefined();
  });
});

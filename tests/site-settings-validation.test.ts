import { describe, expect, it } from "vitest";
import { siteSettingsSchema } from "@/validations/site-settings";

describe("siteSettingsSchema", () => {
  it("accepts valid settings with optional fields", () => {
    const result = siteSettingsSchema.safeParse({
      siteName: "  CoffeeShop  ",
      tagline: "  Fresh coffee daily  ",
      logoMediaId: "12",
      faviconMediaId: "",
      primaryColor: "#6B4F3A",
      accentColor: "#abc",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        siteName: "CoffeeShop",
        tagline: "Fresh coffee daily",
        logoMediaId: 12,
        faviconMediaId: null,
        primaryColor: "#6B4F3A",
        accentColor: "#abc",
      });
    }
  });

  it("rejects missing site name", () => {
    const result = siteSettingsSchema.safeParse({
      siteName: "   ",
      tagline: "",
      logoMediaId: "",
      faviconMediaId: "",
      primaryColor: "",
      accentColor: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.siteName?.[0]).toContain("required");
    }
  });

  it("rejects over-length values", () => {
    const result = siteSettingsSchema.safeParse({
      siteName: "a".repeat(81),
      tagline: "b".repeat(161),
      logoMediaId: "",
      faviconMediaId: "",
      primaryColor: "",
      accentColor: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.siteName?.[0]).toContain("80");
      expect(result.error.flatten().fieldErrors.tagline?.[0]).toContain("160");
    }
  });

  it("rejects invalid hex colors and CSS/script injection strings", () => {
    const badColors = ["red", "#12", "#12345", "javascript:alert(1)", "red; background:url(//x)"];

    for (const color of badColors) {
      const result = siteSettingsSchema.safeParse({
        siteName: "CoffeeShop",
        tagline: "",
        logoMediaId: "",
        faviconMediaId: "",
        primaryColor: color,
        accentColor: "",
      });

      expect(result.success, `expected ${color} to fail`).toBe(false);
    }
  });

  it("rejects invalid media ids", () => {
    const result = siteSettingsSchema.safeParse({
      siteName: "CoffeeShop",
      tagline: "",
      logoMediaId: "-1",
      faviconMediaId: "1.5",
      primaryColor: "",
      accentColor: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.logoMediaId?.[0]).toContain("valid logo image");
      expect(result.error.flatten().fieldErrors.faviconMediaId?.[0]).toContain("valid favicon image");
    }
  });
});

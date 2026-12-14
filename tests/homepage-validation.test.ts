import { describe, expect, it } from "vitest";
import { homepageContentSchema } from "@/validations/homepage";

const validPayload = {
  heroHeadline: "Brewed for slow mornings",
  heroSubheadline: "Specialty coffee, fresh pastries, and a place to settle in.",
  heroImageMediaId: "3",
  primaryCtaLabel: "View menu",
  primaryCtaHref: "/menu",
  secondaryCtaLabel: "Visit us",
  secondaryCtaHref: "https://example.com/visit",
  heroVisible: "on",
  heroDisplayOrder: "0",
  announcementText: "Now serving seasonal drinks.",
  announcementLinkLabel: "See what's new",
  announcementLinkHref: "/menu",
  announcementVisible: "on",
  announcementDisplayOrder: "1",
  featuredHeading: "Featured drinks",
  featuredVisible: "on",
  featuredDisplayOrder: "2",
  featuredMenuItemIds: ["2", "5", "5", "9"],
  introHeading: "Made with care",
  introBody: "We source thoughtfully and brew with intention.",
  introImageMediaId: "4",
  introVisible: "on",
  introDisplayOrder: "3",
};

describe("homepageContentSchema", () => {
  it("parses a valid full payload and normalizes values", () => {
    const parsed = homepageContentSchema.safeParse(validPayload);

    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.heroHeadline).toBe("Brewed for slow mornings");
    expect(parsed.data.heroImageMediaId).toBe(3);
    expect(parsed.data.primaryCtaHref).toBe("/menu");
    expect(parsed.data.secondaryCtaHref).toBe("https://example.com/visit");
    expect(parsed.data.heroVisible).toBe(true);
    expect(parsed.data.announcementVisible).toBe(true);
    expect(parsed.data.introImageMediaId).toBe(4);
    // duplicates removed while preserving order
    expect(parsed.data.featuredMenuItemIds).toEqual([2, 5, 9]);
    expect(parsed.data.featuredDisplayOrder).toBe(2);
  });

  it("accepts optional fields when empty", () => {
    const parsed = homepageContentSchema.safeParse({
      heroHeadline: "Hello",
      heroSubheadline: "Coffee and community.",
      heroImageMediaId: "",
      primaryCtaLabel: "View menu",
      primaryCtaHref: "/menu",
      secondaryCtaLabel: "",
      secondaryCtaHref: "",
      heroDisplayOrder: "0",
      announcementText: "",
      announcementLinkLabel: "",
      announcementLinkHref: "",
      announcementDisplayOrder: "1",
      featuredHeading: "",
      featuredDisplayOrder: "2",
      introHeading: "",
      introBody: "",
      introImageMediaId: "",
      introDisplayOrder: "3",
    });

    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.heroImageMediaId).toBeNull();
    expect(parsed.data.secondaryCtaLabel).toBe("");
    expect(parsed.data.secondaryCtaHref).toBe("");
    expect(parsed.data.heroVisible).toBe(false);
    expect(parsed.data.announcementVisible).toBe(false);
    expect(parsed.data.featuredMenuItemIds).toEqual([]);
  });

  it("rejects missing required hero fields", () => {
    const parsed = homepageContentSchema.safeParse({
      ...validPayload,
      heroHeadline: "",
      heroSubheadline: "",
      primaryCtaLabel: "",
      primaryCtaHref: "",
    });

    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    expect(parsed.error.flatten().fieldErrors.heroHeadline?.[0]).toContain("required");
    expect(parsed.error.flatten().fieldErrors.heroSubheadline?.[0]).toContain("required");
    expect(parsed.error.flatten().fieldErrors.primaryCtaLabel?.[0]).toContain("required");
    expect(parsed.error.flatten().fieldErrors.primaryCtaHref?.[0]).toContain("required");
  });

  it("rejects unsafe link protocols and malformed URLs", () => {
    for (const badLink of [
      "javascript:alert(1)",
      "data:text/html,test",
      "//evil.com",
      "http://example.com",
      "ftp://example.com/file",
      "not-a-link",
    ]) {
      const parsed = homepageContentSchema.safeParse({
        ...validPayload,
        primaryCtaHref: badLink,
      });

      expect(parsed.success).toBe(false);
      if (parsed.success) continue;
      expect(parsed.error.flatten().fieldErrors.primaryCtaHref?.[0]).toContain("relative path");
    }
  });

  it("rejects half-filled secondary CTA and announcement link pairs", () => {
    const secondaryMissingHref = homepageContentSchema.safeParse({
      ...validPayload,
      secondaryCtaLabel: "Learn more",
      secondaryCtaHref: "",
    });
    expect(secondaryMissingHref.success).toBe(false);
    if (!secondaryMissingHref.success) {
      expect(secondaryMissingHref.error.flatten().fieldErrors.secondaryCtaHref?.[0]).toContain("both");
    }

    const announcementMissingLabel = homepageContentSchema.safeParse({
      ...validPayload,
      announcementLinkLabel: "",
      announcementLinkHref: "/menu",
    });
    expect(announcementMissingLabel.success).toBe(false);
    if (!announcementMissingLabel.success) {
      expect(announcementMissingLabel.error.flatten().fieldErrors.announcementLinkLabel?.[0]).toContain("both");
    }
  });

  it("rejects over-max text, bad media ids, and out-of-range display order", () => {
    const parsed = homepageContentSchema.safeParse({
      ...validPayload,
      heroHeadline: "a".repeat(121),
      announcementText: "b".repeat(201),
      heroImageMediaId: "-1",
      introDisplayOrder: "100",
    });

    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    expect(parsed.error.flatten().fieldErrors.heroHeadline).toBeTruthy();
    expect(parsed.error.flatten().fieldErrors.announcementText).toBeTruthy();
    expect(parsed.error.flatten().fieldErrors.heroImageMediaId).toBeTruthy();
    expect(parsed.error.flatten().fieldErrors.introDisplayOrder).toBeTruthy();
  });

  it("rejects too many featured menu items", () => {
    const parsed = homepageContentSchema.safeParse({
      ...validPayload,
      featuredMenuItemIds: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13"],
    });

    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(parsed.error.flatten().fieldErrors.featuredMenuItemIds?.[0]).toContain("12");
  });
});

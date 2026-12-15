import { describe, expect, it } from "vitest";
import {
  announcementIdSchema,
  announcementSchema,
  reorderAnnouncementSchema,
} from "@/validations/announcement";

describe("announcementSchema", () => {
  it("accepts a valid complete announcement", () => {
    const result = announcementSchema.safeParse({
      title: "  Live Music Night  ",
      description: "  Join us for acoustic sets and seasonal drinks.  ",
      eventDateText: "  Friday, 7:00 PM  ",
      imageMediaId: "12",
      ctaLabel: "  See details  ",
      ctaHref: "  /menu  ",
      isVisible: "on",
      displayOrder: "3",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        title: "Live Music Night",
        description: "Join us for acoustic sets and seasonal drinks.",
        eventDateText: "Friday, 7:00 PM",
        imageMediaId: 12,
        ctaLabel: "See details",
        ctaHref: "/menu",
        isVisible: true,
        displayOrder: 3,
      });
    }
  });

  it("accepts minimal payload with optional fields empty", () => {
    const result = announcementSchema.safeParse({
      title: "Holiday hours",
      description: "We are open with special hours this weekend.",
      eventDateText: "",
      imageMediaId: "",
      ctaLabel: "",
      ctaHref: "",
      displayOrder: 0,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.eventDateText).toBe("");
      expect(result.data.imageMediaId).toBeNull();
      expect(result.data.ctaLabel).toBe("");
      expect(result.data.ctaHref).toBe("");
      expect(result.data.isVisible).toBe(false);
    }
  });

  it("accepts an https CTA link", () => {
    const result = announcementSchema.safeParse({
      title: "Pop-up",
      description: "Visit our partner event.",
      eventDateText: "",
      imageMediaId: "",
      ctaLabel: "Tickets",
      ctaHref: "https://example.com/tickets",
      displayOrder: 0,
    });

    expect(result.success).toBe(true);
  });

  it("rejects missing title or description", () => {
    const missingTitle = announcementSchema.safeParse({
      title: "   ",
      description: "ok",
      eventDateText: "",
      imageMediaId: "",
      ctaLabel: "",
      ctaHref: "",
      displayOrder: 0,
    });
    const missingDescription = announcementSchema.safeParse({
      title: "ok",
      description: " ",
      eventDateText: "",
      imageMediaId: "",
      ctaLabel: "",
      ctaHref: "",
      displayOrder: 0,
    });

    expect(missingTitle.success).toBe(false);
    expect(missingDescription.success).toBe(false);
    if (!missingTitle.success) {
      expect(missingTitle.error.flatten().fieldErrors.title?.[0]).toContain("required");
    }
    if (!missingDescription.success) {
      expect(missingDescription.error.flatten().fieldErrors.description?.[0]).toContain("required");
    }
  });

  it("rejects over-max-length fields", () => {
    expect(
      announcementSchema.safeParse({
        title: "a".repeat(121),
        description: "ok",
        eventDateText: "",
        imageMediaId: "",
        ctaLabel: "",
        ctaHref: "",
        displayOrder: 0,
      }).success,
    ).toBe(false);

    expect(
      announcementSchema.safeParse({
        title: "ok",
        description: "d".repeat(801),
        eventDateText: "",
        imageMediaId: "",
        ctaLabel: "",
        ctaHref: "",
        displayOrder: 0,
      }).success,
    ).toBe(false);

    expect(
      announcementSchema.safeParse({
        title: "ok",
        description: "ok",
        eventDateText: "t".repeat(81),
        imageMediaId: "",
        ctaLabel: "",
        ctaHref: "",
        displayOrder: 0,
      }).success,
    ).toBe(false);

    expect(
      announcementSchema.safeParse({
        title: "ok",
        description: "ok",
        eventDateText: "",
        imageMediaId: "",
        ctaLabel: "l".repeat(61),
        ctaHref: "/menu",
        displayOrder: 0,
      }).success,
    ).toBe(false);
  });

  it("rejects unsafe or invalid CTA links", () => {
    for (const ctaHref of [
      "javascript:alert(1)",
      "http://example.com",
      "//evil.com",
      "mailto:test@example.com",
      "https://",
      "foo",
    ]) {
      const result = announcementSchema.safeParse({
        title: "ok",
        description: "ok",
        eventDateText: "",
        imageMediaId: "",
        ctaLabel: "Learn more",
        ctaHref,
        displayOrder: 0,
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects CTA label without link and link without label", () => {
    const labelOnly = announcementSchema.safeParse({
      title: "ok",
      description: "ok",
      eventDateText: "",
      imageMediaId: "",
      ctaLabel: "Learn more",
      ctaHref: "",
      displayOrder: 0,
    });
    const hrefOnly = announcementSchema.safeParse({
      title: "ok",
      description: "ok",
      eventDateText: "",
      imageMediaId: "",
      ctaLabel: "",
      ctaHref: "/menu",
      displayOrder: 0,
    });

    expect(labelOnly.success).toBe(false);
    expect(hrefOnly.success).toBe(false);
    if (!labelOnly.success) {
      expect(labelOnly.error.flatten().fieldErrors.ctaHref?.[0]).toContain("both");
    }
    if (!hrefOnly.success) {
      expect(hrefOnly.error.flatten().fieldErrors.ctaLabel?.[0]).toContain("both");
    }
  });

  it("rejects invalid image media id and display order", () => {
    for (const imageMediaId of ["0", "-1", "abc", "1.2"]) {
      const result = announcementSchema.safeParse({
        title: "ok",
        description: "ok",
        eventDateText: "",
        imageMediaId,
        ctaLabel: "",
        ctaHref: "",
        displayOrder: 0,
      });
      expect(result.success).toBe(false);
    }

    for (const displayOrder of [-1, 1.5, 10000, Number.NaN]) {
      const result = announcementSchema.safeParse({
        title: "ok",
        description: "ok",
        eventDateText: "",
        imageMediaId: "",
        ctaLabel: "",
        ctaHref: "",
        displayOrder,
      });
      expect(result.success).toBe(false);
    }
  });
});

describe("announcementIdSchema", () => {
  it("accepts a positive integer id", () => {
    expect(announcementIdSchema.safeParse("42").success).toBe(true);
  });

  it("rejects invalid ids", () => {
    for (const value of ["", "0", "-1", "abc", "1.2"]) {
      expect(announcementIdSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe("reorderAnnouncementSchema", () => {
  it("accepts valid reorder input", () => {
    const result = reorderAnnouncementSchema.safeParse({ id: "3", direction: "up" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ id: 3, direction: "up" });
    }
  });

  it("rejects invalid reorder direction", () => {
    expect(reorderAnnouncementSchema.safeParse({ id: "3", direction: "sideways" }).success).toBe(false);
  });
});

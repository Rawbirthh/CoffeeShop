import { describe, expect, it } from "vitest";
import {
  galleryEntryIdSchema,
  galleryEntrySchema,
  reorderGalleryEntrySchema,
} from "@/validations/gallery";

describe("galleryEntrySchema", () => {
  it("accepts a valid gallery entry", () => {
    const result = galleryEntrySchema.safeParse({
      imageMediaId: "12",
      caption: "  Morning espresso bar  ",
      altText: "  Barista pouring espresso  ",
      isVisible: "on",
      displayOrder: "3",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        imageMediaId: 12,
        caption: "Morning espresso bar",
        altText: "Barista pouring espresso",
        isVisible: true,
        displayOrder: 3,
      });
    }
  });

  it("allows an empty caption and unchecked visibility", () => {
    const result = galleryEntrySchema.safeParse({
      imageMediaId: 5,
      caption: "   ",
      altText: "Coffee beans on a wooden table",
      displayOrder: 0,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.caption).toBe("");
      expect(result.data.isVisible).toBe(false);
    }
  });

  it("rejects missing image media id", () => {
    const result = galleryEntrySchema.safeParse({
      imageMediaId: "",
      caption: "",
      altText: "Alt text",
      displayOrder: 0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.imageMediaId?.[0]).toContain("Select an image");
    }
  });

  it("rejects non-positive image media id", () => {
    const result = galleryEntrySchema.safeParse({
      imageMediaId: 0,
      caption: "",
      altText: "Alt text",
      displayOrder: 0,
    });

    expect(result.success).toBe(false);
  });

  it("rejects missing alt text", () => {
    const result = galleryEntrySchema.safeParse({
      imageMediaId: 1,
      caption: "Nice photo",
      altText: "   ",
      displayOrder: 0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.altText?.[0]).toContain("required");
    }
  });

  it("rejects alt text over max length", () => {
    const result = galleryEntrySchema.safeParse({
      imageMediaId: 1,
      caption: "",
      altText: "a".repeat(161),
      displayOrder: 0,
    });

    expect(result.success).toBe(false);
  });

  it("rejects caption over max length", () => {
    const result = galleryEntrySchema.safeParse({
      imageMediaId: 1,
      caption: "c".repeat(161),
      altText: "Valid alt",
      displayOrder: 0,
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid display order values", () => {
    for (const displayOrder of [-1, 1.5, 10000, Number.NaN]) {
      const result = galleryEntrySchema.safeParse({
        imageMediaId: 1,
        caption: "",
        altText: "Valid alt",
        displayOrder,
      });
      expect(result.success).toBe(false);
    }
  });
});

describe("galleryEntryIdSchema", () => {
  it("accepts a positive integer id", () => {
    expect(galleryEntryIdSchema.safeParse("42").success).toBe(true);
  });

  it("rejects invalid ids", () => {
    for (const value of ["", "0", "-1", "abc", "1.2"]) {
      expect(galleryEntryIdSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe("reorderGalleryEntrySchema", () => {
  it("accepts valid reorder input", () => {
    const result = reorderGalleryEntrySchema.safeParse({ id: "3", direction: "up" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid reorder direction", () => {
    const result = reorderGalleryEntrySchema.safeParse({ id: "3", direction: "sideways" });
    expect(result.success).toBe(false);
  });
});

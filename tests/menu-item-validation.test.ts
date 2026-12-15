import { describe, expect, it } from "vitest";
import {
  MENU_ITEM_CURRENCY,
  menuItemFilterSchema,
  menuItemSchema,
  reorderMenuItemSchema,
} from "@/validations/menu-item";

const valid = {
  name: "  Cappuccino  ",
  slug: "  Cappuccino  ",
  shortDescription: "  Espresso with milk foam  ",
  longDescription: "  Classic cup.  ",
  price: "4.50",
  currency: MENU_ITEM_CURRENCY,
  categoryId: "2",
  imageMediaId: "9",
  highlightLabel: "  Seasonal  ",
  isVisible: "on",
  isAvailable: "on",
  isFeatured: "on",
  isSeasonalSpecial: "on",
  displayOrder: "3",
};

describe("menuItemSchema", () => {
  it("accepts a valid payload and normalizes values", () => {
    const result = menuItemSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        name: "Cappuccino",
        slug: "cappuccino",
        shortDescription: "Espresso with milk foam",
        longDescription: "Classic cup.",
        price: "4.50",
        currency: MENU_ITEM_CURRENCY,
        categoryId: 2,
        imageMediaId: 9,
        highlightLabel: "Seasonal",
        isVisible: true,
        isAvailable: true,
        isFeatured: true,
        isSeasonalSpecial: true,
        displayOrder: 3,
      });
    }
  });

  it("accepts minimal valid payload with optional fields empty", () => {
    const result = menuItemSchema.safeParse({
      name: "Espresso",
      slug: "espresso",
      shortDescription: "Strong coffee",
      longDescription: "",
      price: "0",
      currency: MENU_ITEM_CURRENCY,
      categoryId: "1",
      imageMediaId: "",
      displayOrder: "0",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.longDescription).toBe("");
      expect(result.data.imageMediaId).toBeNull();
      expect(result.data.highlightLabel).toBe("");
      expect(result.data.isVisible).toBe(false);
      expect(result.data.isAvailable).toBe(false);
      expect(result.data.isFeatured).toBe(false);
      expect(result.data.isSeasonalSpecial).toBe(false);
    }
  });

  it("rejects missing required fields", () => {
    const result = menuItemSchema.safeParse({
      name: " ",
      slug: "",
      shortDescription: "",
      longDescription: "",
      price: "",
      currency: MENU_ITEM_CURRENCY,
      categoryId: "",
      imageMediaId: "",
      displayOrder: "0",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.name?.[0]).toContain("required");
      expect(errors.slug?.[0]).toContain("required");
      expect(errors.shortDescription?.[0]).toContain("required");
      expect(errors.price?.[0]).toContain("required");
      expect(errors.categoryId?.[0]).toContain("category");
    }
  });

  it("rejects invalid slug format and overlong fields", () => {
    const badSlug = menuItemSchema.safeParse({ ...valid, slug: "Bad Slug" });
    expect(badSlug.success).toBe(false);

    const longName = menuItemSchema.safeParse({ ...valid, name: "a".repeat(121) });
    expect(longName.success).toBe(false);
  });

  it("rejects invalid prices", () => {
    for (const price of ["-1", "1.999", "100000000", "abc", "1.2.3"]) {
      const result = menuItemSchema.safeParse({ ...valid, price });
      expect(result.success, `price ${price} should fail`).toBe(false);
    }
  });

  it("rejects wrong currency", () => {
    const result = menuItemSchema.safeParse({ ...valid, currency: "EUR" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid ids and display order", () => {
    const result = menuItemSchema.safeParse({
      ...valid,
      categoryId: "0",
      imageMediaId: "-1",
      displayOrder: "-1",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.categoryId?.[0]).toContain("valid category");
      expect(errors.imageMediaId?.[0]).toContain("valid image");
      expect(errors.displayOrder?.[0]).toContain("0 or greater");
    }
  });

  it("rejects an overlong highlight label", () => {
    const result = menuItemSchema.safeParse({ ...valid, highlightLabel: "a".repeat(41) });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.highlightLabel?.[0]).toContain("40 characters");
    }
  });
});

describe("reorderMenuItemSchema", () => {
  it("accepts valid reorder payload", () => {
    expect(reorderMenuItemSchema.safeParse({ id: "4", direction: "down" }).success).toBe(true);
  });

  it("rejects invalid reorder payload", () => {
    expect(reorderMenuItemSchema.safeParse({ id: "0", direction: "up" }).success).toBe(false);
    expect(reorderMenuItemSchema.safeParse({ id: "2", direction: "sideways" }).success).toBe(false);
  });
});

describe("menuItemFilterSchema", () => {
  it("uses defaults and normalizes empty category", () => {
    const result = menuItemFilterSchema.parse({ query: "  latte ", categoryId: "" });
    expect(result).toEqual({
      query: "latte",
      categoryId: null,
      visibility: "all",
      availability: "all",
      archived: "active",
    });
  });
});

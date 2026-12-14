import { describe, expect, it } from "vitest";
import { categorySchema, reorderCategorySchema } from "@/validations/category";

describe("categorySchema", () => {
  it("accepts a valid payload and normalizes values", () => {
    const result = categorySchema.safeParse({
      name: "  Hot Drinks  ",
      slug: "  Hot-Drinks  ",
      description: "  Cozy drinks  ",
      imageMediaId: "12",
      isActive: "on",
      displayOrder: "3",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        name: "Hot Drinks",
        slug: "hot-drinks",
        description: "Cozy drinks",
        imageMediaId: 12,
        isActive: true,
        displayOrder: 3,
      });
    }
  });

  it("accepts minimal valid payload with optional fields empty", () => {
    const result = categorySchema.safeParse({
      name: "Pastries",
      slug: "pastries",
      description: "",
      imageMediaId: "",
      displayOrder: "0",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.description).toBe("");
      expect(result.data.imageMediaId).toBeNull();
      expect(result.data.isActive).toBe(false);
      expect(result.data.displayOrder).toBe(0);
    }
  });

  it("rejects missing or too-long name", () => {
    const missing = categorySchema.safeParse({
      name: "   ",
      slug: "ok",
      description: "",
      imageMediaId: "",
      displayOrder: "0",
    });
    expect(missing.success).toBe(false);
    if (!missing.success) {
      expect(missing.error.flatten().fieldErrors.name?.[0]).toContain("required");
    }

    const tooLong = categorySchema.safeParse({
      name: "a".repeat(81),
      slug: "ok",
      description: "",
      imageMediaId: "",
      displayOrder: "0",
    });
    expect(tooLong.success).toBe(false);
  });

  it("rejects invalid slugs", () => {
    const badSlugs = ["", "Bad Slug", "has--double", "-leading", "trailing-", "café", "a".repeat(81)];
    for (const slug of badSlugs) {
      const result = categorySchema.safeParse({
        name: "Name",
        slug,
        description: "",
        imageMediaId: "",
        displayOrder: "0",
      });
      expect(result.success, `expected slug '${slug}' to fail`).toBe(false);
    }
  });

  it("rejects invalid image ids and display order", () => {
    const result = categorySchema.safeParse({
      name: "Name",
      slug: "name",
      description: "",
      imageMediaId: "-1",
      displayOrder: "-1",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.imageMediaId?.[0]).toContain("valid category image");
      expect(result.error.flatten().fieldErrors.displayOrder?.[0]).toContain("0 or greater");
    }
  });

  it("rejects display order above max and non-integer", () => {
    const tooBig = categorySchema.safeParse({
      name: "Name",
      slug: "name",
      description: "",
      imageMediaId: "",
      displayOrder: "10000",
    });
    expect(tooBig.success).toBe(false);

    const notInt = categorySchema.safeParse({
      name: "Name",
      slug: "name",
      description: "",
      imageMediaId: "",
      displayOrder: "1.5",
    });
    expect(notInt.success).toBe(false);
  });
});

describe("reorderCategorySchema", () => {
  it("accepts valid reorder payload", () => {
    const result = reorderCategorySchema.safeParse({ id: "4", direction: "up" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toEqual({ id: 4, direction: "up" });
  });

  it("rejects invalid reorder payload", () => {
    expect(reorderCategorySchema.safeParse({ id: "0", direction: "up" }).success).toBe(false);
    expect(reorderCategorySchema.safeParse({ id: "2", direction: "sideways" }).success).toBe(false);
  });
});

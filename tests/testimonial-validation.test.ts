import { describe, expect, it } from "vitest";
import {
  reorderTestimonialSchema,
  testimonialIdSchema,
  testimonialSchema,
} from "@/validations/testimonial";

describe("testimonialSchema", () => {
  it("accepts a valid testimonial", () => {
    const result = testimonialSchema.safeParse({
      name: "  Alex M.  ",
      quote: "  Best latte in town.  ",
      roleLabel: "  Regular customer  ",
      imageMediaId: "12",
      isVisible: "on",
      displayOrder: "3",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        name: "Alex M.",
        quote: "Best latte in town.",
        roleLabel: "Regular customer",
        imageMediaId: 12,
        isVisible: true,
        displayOrder: 3,
      });
    }
  });

  it("allows missing optional photo/role and unchecked visibility", () => {
    const result = testimonialSchema.safeParse({
      name: "Sam",
      quote: "Great coffee.",
      roleLabel: "   ",
      imageMediaId: "",
      displayOrder: 0,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.roleLabel).toBe("");
      expect(result.data.imageMediaId).toBeNull();
      expect(result.data.isVisible).toBe(false);
    }
  });

  it("rejects missing name", () => {
    const result = testimonialSchema.safeParse({
      name: "   ",
      quote: "Hello",
      roleLabel: "",
      imageMediaId: "",
      displayOrder: 0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.name?.[0]).toContain("required");
    }
  });

  it("rejects missing quote", () => {
    const result = testimonialSchema.safeParse({
      name: "Alex",
      quote: " ",
      roleLabel: "",
      imageMediaId: "",
      displayOrder: 0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.quote?.[0]).toContain("required");
    }
  });

  it("rejects over-max-length fields", () => {
    const longName = testimonialSchema.safeParse({
      name: "a".repeat(81),
      quote: "ok",
      roleLabel: "",
      imageMediaId: "",
      displayOrder: 0,
    });
    const longQuote = testimonialSchema.safeParse({
      name: "ok",
      quote: "q".repeat(501),
      roleLabel: "",
      imageMediaId: "",
      displayOrder: 0,
    });
    const longRole = testimonialSchema.safeParse({
      name: "ok",
      quote: "ok",
      roleLabel: "r".repeat(81),
      imageMediaId: "",
      displayOrder: 0,
    });

    expect(longName.success).toBe(false);
    expect(longQuote.success).toBe(false);
    expect(longRole.success).toBe(false);
  });

  it("rejects invalid image media id and display order", () => {
    for (const imageMediaId of ["0", "-1", "abc", "1.2"]) {
      const result = testimonialSchema.safeParse({
        name: "Alex",
        quote: "Hi",
        roleLabel: "",
        imageMediaId,
        displayOrder: 0,
      });
      expect(result.success).toBe(false);
    }

    for (const displayOrder of [-1, 1.5, 10000, Number.NaN]) {
      const result = testimonialSchema.safeParse({
        name: "Alex",
        quote: "Hi",
        roleLabel: "",
        imageMediaId: "",
        displayOrder,
      });
      expect(result.success).toBe(false);
    }
  });
});

describe("testimonialIdSchema", () => {
  it("accepts a positive integer id", () => {
    expect(testimonialIdSchema.safeParse("42").success).toBe(true);
  });

  it("rejects invalid ids", () => {
    for (const value of ["", "0", "-1", "abc", "1.2"]) {
      expect(testimonialIdSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe("reorderTestimonialSchema", () => {
  it("accepts valid reorder input", () => {
    const result = reorderTestimonialSchema.safeParse({ id: "3", direction: "down" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid reorder direction", () => {
    const result = reorderTestimonialSchema.safeParse({ id: "3", direction: "sideways" });
    expect(result.success).toBe(false);
  });
});

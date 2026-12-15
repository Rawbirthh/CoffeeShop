import { describe, expect, it } from "vitest";
import { faqIdSchema, faqSchema, reorderFaqSchema } from "@/validations/faq";

describe("faqSchema", () => {
  it("accepts a valid FAQ and trims values", () => {
    const result = faqSchema.safeParse({
      question: "  Do you have oat milk?  ",
      answer: "  Yes, we offer oat milk.  ",
      isVisible: "on",
      displayOrder: "2",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        question: "Do you have oat milk?",
        answer: "Yes, we offer oat milk.",
        isVisible: true,
        displayOrder: 2,
      });
    }
  });

  it("defaults missing checkbox to hidden false and keeps order", () => {
    const result = faqSchema.safeParse({
      question: "Hours?",
      answer: "See our contact page.",
      displayOrder: 0,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isVisible).toBe(false);
      expect(result.data.displayOrder).toBe(0);
    }
  });

  it("rejects missing question or answer", () => {
    const missingQuestion = faqSchema.safeParse({
      question: "   ",
      answer: "Answer",
      displayOrder: 0,
    });
    const missingAnswer = faqSchema.safeParse({
      question: "Question",
      answer: " ",
      displayOrder: 0,
    });

    expect(missingQuestion.success).toBe(false);
    expect(missingAnswer.success).toBe(false);
  });

  it("rejects over-max-length fields", () => {
    const longQuestion = faqSchema.safeParse({
      question: "q".repeat(161),
      answer: "ok",
      displayOrder: 0,
    });
    const longAnswer = faqSchema.safeParse({
      question: "ok",
      answer: "a".repeat(1201),
      displayOrder: 0,
    });

    expect(longQuestion.success).toBe(false);
    expect(longAnswer.success).toBe(false);
  });

  it("rejects invalid display order", () => {
    for (const displayOrder of [-1, 1.5, 10000, Number.NaN, "abc"]) {
      const result = faqSchema.safeParse({
        question: "Q",
        answer: "A",
        displayOrder,
      });
      expect(result.success).toBe(false);
    }
  });
});

describe("faqIdSchema", () => {
  it("accepts a positive integer id", () => {
    expect(faqIdSchema.safeParse("12").success).toBe(true);
  });

  it("rejects invalid ids", () => {
    for (const value of ["", "0", "-1", "abc", "1.2"]) {
      expect(faqIdSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe("reorderFaqSchema", () => {
  it("accepts valid reorder input", () => {
    expect(reorderFaqSchema.safeParse({ id: "3", direction: "up" }).success).toBe(true);
  });

  it("rejects invalid reorder direction", () => {
    expect(reorderFaqSchema.safeParse({ id: "3", direction: "sideways" }).success).toBe(false);
  });
});

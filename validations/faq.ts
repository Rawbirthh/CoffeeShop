import { z } from "zod";

// Admin form for FAQ entries. Single source of truth for input rules.
export const faqSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "Question is required")
    .max(160, "Question must be 160 characters or fewer"),
  answer: z
    .string()
    .trim()
    .min(1, "Answer is required")
    .max(1200, "Answer must be 1200 characters or fewer"),
  // A checkbox sends "on" when ticked and nothing when not.
  isVisible: z.string().optional().transform((value) => value === "on"),
  displayOrder: z.coerce
    .number("Display order must be a number")
    .int("Display order must be a whole number")
    .min(0, "Display order must be 0 or greater")
    .max(9999, "Display order must be 9999 or less"),
});

export type FaqInput = z.infer<typeof faqSchema>;

export const faqIdSchema = z.coerce
  .number("Invalid FAQ id")
  .int("Invalid FAQ id")
  .positive("Invalid FAQ id");

export const reorderFaqSchema = z.object({
  id: faqIdSchema,
  direction: z.enum(["up", "down"], { message: "Invalid reorder direction" }),
});

export type ReorderFaqInput = z.infer<typeof reorderFaqSchema>;

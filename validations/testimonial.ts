import { z } from "zod";

function optionalMediaId() {
  return z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) return null;
      return value;
    },
    z.coerce
      .number("Select a valid image")
      .int("Select a valid image")
      .positive("Select a valid image")
      .nullable(),
  );
}

// Admin form for curated testimonials. This is the single source of truth for input rules.
export const testimonialSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(80, "Name must be 80 characters or fewer"),
  quote: z
    .string()
    .trim()
    .min(1, "Quote is required")
    .max(500, "Quote must be 500 characters or fewer"),
  roleLabel: z
    .string()
    .trim()
    .max(80, "Role/context must be 80 characters or fewer"),
  imageMediaId: optionalMediaId(),
  // A checkbox sends "on" when ticked and nothing when not.
  isVisible: z.string().optional().transform((value) => value === "on"),
  displayOrder: z.coerce
    .number("Display order must be a number")
    .int("Display order must be a whole number")
    .min(0, "Display order must be 0 or greater")
    .max(9999, "Display order must be 9999 or less"),
});

export type TestimonialInput = z.infer<typeof testimonialSchema>;

export const testimonialIdSchema = z.coerce
  .number("Invalid testimonial id")
  .int("Invalid testimonial id")
  .positive("Invalid testimonial id");

export const reorderTestimonialSchema = z.object({
  id: testimonialIdSchema,
  direction: z.enum(["up", "down"], { message: "Invalid reorder direction" }),
});

export type ReorderTestimonialInput = z.infer<typeof reorderTestimonialSchema>;

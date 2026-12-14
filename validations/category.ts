import { z } from "zod";

function optionalMediaId(message: string) {
  return z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return null;
    return value;
  }, z.coerce.number().int(message).positive(message).nullable());
}

const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(80, "Slug must be 80 characters or fewer")
  .transform((value) => value.toLowerCase())
  .refine((value) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), {
    message: "Slug must use lowercase letters, numbers, and hyphens only",
  });

// Admin form for menu categories. This is the single source of truth for category input rules.
export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(80, "Name must be 80 characters or fewer"),
  slug: slugSchema,
  description: z
    .string()
    .trim()
    .max(300, "Description must be 300 characters or fewer"),
  imageMediaId: optionalMediaId("Select a valid category image"),
  // A checkbox sends "on" when ticked and nothing when not.
  isActive: z.string().optional().transform((value) => value === "on"),
  displayOrder: z.coerce
    .number("Display order must be a number")
    .int("Display order must be a whole number")
    .min(0, "Display order must be 0 or greater")
    .max(9999, "Display order must be 9999 or less"),
});

export type CategoryInput = z.infer<typeof categorySchema>;

export const categoryIdSchema = z.coerce
  .number()
  .int("Invalid category id")
  .positive("Invalid category id");

export const reorderCategorySchema = z.object({
  id: categoryIdSchema,
  direction: z.enum(["up", "down"], { message: "Invalid reorder direction" }),
});

export type ReorderCategoryInput = z.infer<typeof reorderCategorySchema>;

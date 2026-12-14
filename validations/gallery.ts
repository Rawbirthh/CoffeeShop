import { z } from "zod";

function requiredMediaId(message: string) {
  return z.coerce
    .number(message)
    .int(message)
    .positive(message);
}

// Admin form for gallery entries. This is the single source of truth for gallery input rules.
export const galleryEntrySchema = z.object({
  imageMediaId: requiredMediaId("Select an image from the media library"),
  caption: z
    .string()
    .trim()
    .max(160, "Caption must be 160 characters or fewer"),
  altText: z
    .string()
    .trim()
    .min(1, "Alt text is required")
    .max(160, "Alt text must be 160 characters or fewer"),
  // A checkbox sends "on" when ticked and nothing when not.
  isVisible: z.string().optional().transform((value) => value === "on"),
  displayOrder: z.coerce
    .number("Display order must be a number")
    .int("Display order must be a whole number")
    .min(0, "Display order must be 0 or greater")
    .max(9999, "Display order must be 9999 or less"),
});

export type GalleryEntryInput = z.infer<typeof galleryEntrySchema>;

export const galleryEntryIdSchema = z.coerce
  .number()
  .int("Invalid gallery entry id")
  .positive("Invalid gallery entry id");

export const reorderGalleryEntrySchema = z.object({
  id: galleryEntryIdSchema,
  direction: z.enum(["up", "down"], { message: "Invalid reorder direction" }),
});

export type ReorderGalleryEntryInput = z.infer<typeof reorderGalleryEntrySchema>;

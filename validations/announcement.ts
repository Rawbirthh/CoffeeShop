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

function isSafeRelativePath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//");
}

function isSafeHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

// CTA links: allow empty (optional) or a safe relative path / https URL.
const safeLinkSchema = z
  .string()
  .trim()
  .max(300, "Link must be 300 characters or fewer")
  .refine(
    (value) => value === "" || isSafeRelativePath(value) || isSafeHttpsUrl(value),
    {
      message: "Link must be a relative path (/...) or a valid https:// URL",
    },
  );

// Admin form for announcements/events/promotions. Single source of truth for input rules.
export const announcementSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(120, "Title must be 120 characters or fewer"),
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(800, "Description must be 800 characters or fewer"),
    eventDateText: z
      .string()
      .trim()
      .max(80, "Date/time text must be 80 characters or fewer"),
    imageMediaId: optionalMediaId(),
    ctaLabel: z
      .string()
      .trim()
      .max(60, "Button label must be 60 characters or fewer"),
    ctaHref: safeLinkSchema,
    // A checkbox sends "on" when ticked and nothing when not.
    isVisible: z.string().optional().transform((value) => value === "on"),
    displayOrder: z.coerce
      .number("Display order must be a number")
      .int("Display order must be a whole number")
      .min(0, "Display order must be 0 or greater")
      .max(9999, "Display order must be 9999 or less"),
  })
  .superRefine((value, ctx) => {
    const hasLabel = value.ctaLabel !== "";
    const hasHref = value.ctaHref !== "";
    if (hasLabel !== hasHref) {
      ctx.addIssue({
        code: "custom",
        path: hasLabel ? ["ctaHref"] : ["ctaLabel"],
        message: "Button label and link must both be filled or both be empty",
      });
    }
  });

export type AnnouncementInput = z.infer<typeof announcementSchema>;

export const announcementIdSchema = z.coerce
  .number("Invalid announcement id")
  .int("Invalid announcement id")
  .positive("Invalid announcement id");

export const reorderAnnouncementSchema = z.object({
  id: announcementIdSchema,
  direction: z.enum(["up", "down"], { message: "Invalid reorder direction" }),
});

export type ReorderAnnouncementInput = z.infer<typeof reorderAnnouncementSchema>;

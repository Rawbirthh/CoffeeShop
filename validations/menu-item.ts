import { z } from "zod";

// Single-shop currency configured in code (confirm/change before real data).
export const MENU_ITEM_CURRENCY = "USD" as const;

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

const priceSchema = z
  .string()
  .trim()
  .min(1, "Price is required")
  .refine((value) => /^(0|[1-9]\d*)(\.\d{1,2})?$/.test(value), {
    message: "Price must be a valid amount with up to 2 decimal places",
  })
  .refine((value) => Number(value) >= 0, {
    message: "Price must be 0 or greater",
  })
  .refine((value) => Number(value) <= 99_999_999.99, {
    message: "Price must be 99,999,999.99 or less",
  });

// Admin form for menu items. Single source of truth for menu-item input rules.
export const menuItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(120, "Name must be 120 characters or fewer"),
  slug: slugSchema,
  shortDescription: z
    .string()
    .trim()
    .min(1, "Short description is required")
    .max(200, "Short description must be 200 characters or fewer"),
  longDescription: z
    .string()
    .trim()
    .max(2000, "Long description must be 2000 characters or fewer"),
  price: priceSchema,
  currency: z.literal(MENU_ITEM_CURRENCY, {
    message: `Currency must be ${MENU_ITEM_CURRENCY}`,
  }),
  categoryId: z.coerce
    .number("Category is required")
    .int("Select a valid category")
    .positive("Select a valid category"),
  imageMediaId: optionalMediaId("Select a valid image"),
  highlightLabel: z
    .string()
    .trim()
    .max(40, "Highlight label must be 40 characters or fewer")
    .optional()
    .default(""),
  // Checkboxes send "on" when ticked and nothing when not.
  isVisible: z.string().optional().transform((value) => value === "on"),
  isAvailable: z.string().optional().transform((value) => value === "on"),
  isFeatured: z.string().optional().transform((value) => value === "on"),
  isSeasonalSpecial: z.string().optional().transform((value) => value === "on"),
  displayOrder: z.coerce
    .number("Display order must be a number")
    .int("Display order must be a whole number")
    .min(0, "Display order must be 0 or greater")
    .max(9999, "Display order must be 9999 or less"),
});

export type MenuItemInput = z.infer<typeof menuItemSchema>;

export const menuItemIdSchema = z.coerce
  .number()
  .int("Invalid menu item id")
  .positive("Invalid menu item id");

export const reorderMenuItemSchema = z.object({
  id: menuItemIdSchema,
  direction: z.enum(["up", "down"], { message: "Invalid reorder direction" }),
});

export type ReorderMenuItemInput = z.infer<typeof reorderMenuItemSchema>;

export const menuItemFilterSchema = z.object({
  query: z.string().trim().max(120).optional().default(""),
  categoryId: z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return null;
    return value;
  }, z.coerce.number().int().positive().nullable()),
  visibility: z.enum(["all", "visible", "hidden"]).optional().default("all"),
  availability: z.enum(["all", "available", "unavailable"]).optional().default("all"),
  archived: z.enum(["active", "archived", "all"]).optional().default("active"),
});

export type MenuItemFilter = z.infer<typeof menuItemFilterSchema>;

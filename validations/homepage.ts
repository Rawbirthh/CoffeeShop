import { z } from "zod";

function optionalMediaId(message: string) {
  return z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return null;
    return value;
  }, z.coerce.number().int(message).positive(message).nullable());
}

function checkboxBoolean() {
  return z.string().optional().transform((value) => value === "on");
}

function displayOrderSchema(label: string) {
  return z.coerce
    .number(`${label} must be a number`)
    .int(`${label} must be a whole number`)
    .min(0, `${label} must be 0 or greater`)
    .max(99, `${label} must be 99 or less`);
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

// CTA/announcement links: allow empty (optional field) or a safe relative path / https URL.
export const safeLinkSchema = z
  .string()
  .trim()
  .max(300, "Link must be 300 characters or fewer")
  .refine(
    (value) =>
      value === "" || isSafeRelativePath(value) || isSafeHttpsUrl(value),
    {
      message: "Link must be a relative path (/...) or a valid https:// URL",
    },
  );

function optionalText(max: number, label: string) {
  return z.string().trim().max(max, `${label} must be ${max} characters or fewer`);
}

function requiredText(max: number, label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`);
}

const featuredMenuItemIdsSchema = z
  .array(z.coerce.number().int("Select a valid menu item").positive("Select a valid menu item"))
  .max(12, "You can feature up to 12 menu items")
  .transform((ids) => {
    const seen = new Set<number>();
    const unique: number[] = [];
    for (const id of ids) {
      if (seen.has(id)) continue;
      seen.add(id);
      unique.push(id);
    }
    return unique;
  });

// Admin form for homepage CMS content. Singleton source of truth for homepage input rules.
export const homepageContentSchema = z
  .object({
    heroHeadline: requiredText(120, "Hero headline"),
    heroSubheadline: requiredText(280, "Hero subheadline"),
    heroImageMediaId: optionalMediaId("Select a valid hero image"),
    primaryCtaLabel: requiredText(60, "Primary button label"),
    primaryCtaHref: safeLinkSchema.refine((value) => value !== "", {
      message: "Primary button link is required",
    }),
    secondaryCtaLabel: optionalText(60, "Secondary button label"),
    secondaryCtaHref: safeLinkSchema,
    heroVisible: checkboxBoolean(),
    heroDisplayOrder: displayOrderSchema("Hero display order"),

    announcementText: optionalText(200, "Announcement text"),
    announcementLinkLabel: optionalText(60, "Announcement link label"),
    announcementLinkHref: safeLinkSchema,
    announcementVisible: checkboxBoolean(),
    announcementDisplayOrder: displayOrderSchema("Announcement display order"),

    featuredHeading: optionalText(120, "Featured section heading"),
    featuredVisible: checkboxBoolean(),
    featuredDisplayOrder: displayOrderSchema("Featured section display order"),
    featuredMenuItemIds: featuredMenuItemIdsSchema.default([]),

    introHeading: optionalText(120, "Intro heading"),
    introBody: optionalText(1200, "Intro text"),
    introImageMediaId: optionalMediaId("Select a valid intro image"),
    introVisible: checkboxBoolean(),
    introDisplayOrder: displayOrderSchema("Intro display order"),
  })
  .superRefine((value, ctx) => {
    const secondaryHasLabel = value.secondaryCtaLabel !== "";
    const secondaryHasHref = value.secondaryCtaHref !== "";
    if (secondaryHasLabel !== secondaryHasHref) {
      ctx.addIssue({
        code: "custom",
        path: secondaryHasLabel ? ["secondaryCtaHref"] : ["secondaryCtaLabel"],
        message: "Secondary button label and link must both be filled or both be empty",
      });
    }

    const announcementHasLabel = value.announcementLinkLabel !== "";
    const announcementHasHref = value.announcementLinkHref !== "";
    if (announcementHasLabel !== announcementHasHref) {
      ctx.addIssue({
        code: "custom",
        path: announcementHasLabel ? ["announcementLinkHref"] : ["announcementLinkLabel"],
        message: "Announcement link label and link must both be filled or both be empty",
      });
    }
  });

export type HomepageContentInput = z.infer<typeof homepageContentSchema>;

export const homepageIdSchema = z.coerce
  .number()
  .int("Invalid homepage content id")
  .positive("Invalid homepage content id");

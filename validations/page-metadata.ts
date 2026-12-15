import { z } from "zod";

export const PAGE_METADATA_KEYS = ["home", "menu", "about", "gallery", "faq", "contact"] as const;

export type PageMetadataKey = (typeof PAGE_METADATA_KEYS)[number];

export const PAGE_METADATA_LABELS: Record<PageMetadataKey, string> = {
  home: "Home",
  menu: "Menu",
  about: "About",
  gallery: "Gallery",
  faq: "FAQ",
  contact: "Contact",
};

const MAX_META_TITLE = 120;
const MAX_META_DESCRIPTION = 320;

function optionalMediaId(message: string) {
  return z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return null;
    return value;
  }, z.coerce.number().int(message).positive(message).nullable());
}

const metaText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} must be ${max} characters or fewer`);

const pageEntrySchema = z.object({
  pageKey: z.enum(PAGE_METADATA_KEYS),
  title: metaText(MAX_META_TITLE, "Title"),
  description: metaText(MAX_META_DESCRIPTION, "Description"),
  socialImageMediaId: optionalMediaId("Select a valid social image"),
});

// Admin form for default + per-page metadata. Empty text means "use fallback".
export const pageMetadataSchema = z
  .object({
    defaultMetaTitle: metaText(MAX_META_TITLE, "Default title"),
    defaultMetaDescription: metaText(MAX_META_DESCRIPTION, "Default description"),
    defaultShareImageMediaId: optionalMediaId("Select a valid default share image"),
    pages: z.array(pageEntrySchema).length(PAGE_METADATA_KEYS.length, "All page metadata entries are required"),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>();
    for (const [index, page] of value.pages.entries()) {
      if (seen.has(page.pageKey)) {
        ctx.addIssue({
          code: "custom",
          path: ["pages", index, "pageKey"],
          message: "Each page can only have one metadata entry",
        });
      }
      seen.add(page.pageKey);
    }

    for (const key of PAGE_METADATA_KEYS) {
      if (!seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["pages"],
          message: `Missing metadata entry for ${key}`,
        });
      }
    }
  });

export type PageMetadataInput = z.infer<typeof pageMetadataSchema>;
export type PageMetadataEntryInput = z.infer<typeof pageEntrySchema>;

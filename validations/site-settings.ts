import { z } from "zod";

export const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function optionalMediaId(message: string) {
  return z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return null;
    return value;
  }, z.coerce.number().int(message).positive(message).nullable());
}

function optionalHexColor(message: string) {
  return z.preprocess((value) => {
    if (typeof value === "string") {
      const trimmed = value.trim();
      return trimmed === "" ? null : trimmed;
    }
    if (value === null || value === undefined) return null;
    return value;
  }, z.string().regex(HEX_COLOR_REGEX, message).nullable());
}

// Admin form for global site identity/branding settings.
export const siteSettingsSchema = z.object({
  siteName: z
    .string()
    .trim()
    .min(1, "Site name is required")
    .max(80, "Site name must be 80 characters or fewer"),
  tagline: z.string().trim().max(160, "Tagline must be 160 characters or fewer"),
  logoMediaId: optionalMediaId("Select a valid logo image"),
  faviconMediaId: optionalMediaId("Select a valid favicon image"),
  primaryColor: optionalHexColor("Primary color must be a hex value like #6B4F3A"),
  accentColor: optionalHexColor("Accent color must be a hex value like #D4A373"),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

import { z } from "zod";

export const DAY_LABELS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

const HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const PHONE_REGEX = /^[0-9+().\-\s]{7,30}$/;

function optionalTrimmed(max: number) {
  return z.string().trim().max(max);
}

function optionalEmail() {
  return z.preprocess((value) => {
    if (typeof value === "string") return value.trim().toLowerCase();
    return value;
  }, z.string().max(254, "Email must be 254 characters or fewer").email("Enter a valid email address").or(z.literal("")));
}

function optionalPhone() {
  return z.preprocess((value) => {
    if (typeof value === "string") return value.trim();
    return value;
  }, z.string().max(30, "Phone must be 30 characters or fewer").refine((value) => value === "" || PHONE_REGEX.test(value), "Enter a valid phone number").refine((value) => value === "" || /\d/.test(value), "Enter a valid phone number"));
}

function optionalHttpUrl(fieldLabel: string, max: number, opts?: { httpsOnly?: boolean }) {
  return z.preprocess((value) => {
    if (typeof value === "string") return value.trim();
    return value;
  }, z.string().max(max, `${fieldLabel} must be ${max} characters or fewer`).refine((value) => {
    if (value === "") return true;
    try {
      const url = new URL(value);
      if (opts?.httpsOnly) return url.protocol === "https:";
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }, opts?.httpsOnly ? `${fieldLabel} must be a valid https:// URL` : `${fieldLabel} must be a valid http:// or https:// URL`));
}

const supportedTimeZones = new Set(Intl.supportedValuesOf("timeZone"));

export function isSupportedTimeZone(value: string): boolean {
  // "UTC" is universally accepted by Intl but not always listed by supportedValuesOf().
  return value === "UTC" || supportedTimeZones.has(value);
}

export const openingHourSchema = z
  .object({
    dayOfWeek: z.coerce.number().int().min(0).max(6),
    // A checkbox sends "on" when ticked and nothing when not.
    isClosed: z.preprocess((value) => value === "on" || value === true || value === "true", z.boolean()),
    openTime: z.preprocess((value) => (typeof value === "string" ? value.trim() : value ?? ""), z.string().max(5)),
    closeTime: z.preprocess((value) => (typeof value === "string" ? value.trim() : value ?? ""), z.string().max(5)),
  })
  .superRefine((value, ctx) => {
    if (value.isClosed) {
      if (value.openTime !== "" || value.closeTime !== "") {
        ctx.addIssue({
          code: "custom",
          path: ["openTime"],
          message: "Closed days must not have opening times",
        });
      }
      return;
    }

    if (!HHMM_REGEX.test(value.openTime)) {
      ctx.addIssue({
        code: "custom",
        path: ["openTime"],
        message: "Opening time is required (HH:MM)",
      });
    }
    if (!HHMM_REGEX.test(value.closeTime)) {
      ctx.addIssue({
        code: "custom",
        path: ["closeTime"],
        message: "Closing time is required (HH:MM)",
      });
    }

    if (HHMM_REGEX.test(value.openTime) && HHMM_REGEX.test(value.closeTime)) {
      if (value.closeTime <= value.openTime) {
        ctx.addIssue({
          code: "custom",
          path: ["closeTime"],
          message: "Closing time must be after opening time",
        });
      }
    }
  });

export const shopContactSchema = z.object({
  phone: optionalPhone(),
  email: optionalEmail(),
  address: optionalTrimmed(300),
  mapUrl: optionalHttpUrl("Map URL", 500),
  facebookUrl: optionalHttpUrl("Facebook URL", 500, { httpsOnly: true }),
  instagramUrl: optionalHttpUrl("Instagram URL", 500, { httpsOnly: true }),
  tiktokUrl: optionalHttpUrl("TikTok URL", 500, { httpsOnly: true }),
  xUrl: optionalHttpUrl("X URL", 500, { httpsOnly: true }),
  timezone: z
    .string()
    .trim()
    .min(1, "Timezone is required")
    .refine((value) => isSupportedTimeZone(value), "Select a valid IANA timezone"),
  temporaryNoticeEnabled: z.preprocess(
    (value) => value === "on" || value === true || value === "true",
    z.boolean(),
  ),
  temporaryNotice: optionalTrimmed(240),
  hours: z
    .array(openingHourSchema)
    .length(7, "Opening hours must include all 7 days")
    .superRefine((hours, ctx) => {
      const seen = new Set<number>();
      for (let index = 0; index < hours.length; index++) {
        const hour = hours[index];
        if (seen.has(hour.dayOfWeek)) {
          ctx.addIssue({
            code: "custom",
            path: [index, "dayOfWeek"],
            message: "Each day can only appear once",
          });
          return;
        }
        seen.add(hour.dayOfWeek);
      }
      for (let day = 0; day < 7; day++) {
        if (!seen.has(day)) {
          ctx.addIssue({
            code: "custom",
            message: "Opening hours must include every day of the week",
          });
          return;
        }
      }
    }),
});

export type OpeningHourInput = z.infer<typeof openingHourSchema>;
export type ShopContactInput = z.infer<typeof shopContactSchema>;

export type ShopContactFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

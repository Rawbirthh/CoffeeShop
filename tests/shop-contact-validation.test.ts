import { describe, expect, it } from "vitest";
import { shopContactSchema } from "@/validations/shop-contact";

function makeHours(overrides: Partial<Record<number, { isClosed?: unknown; openTime?: string; closeTime?: string }>> = {}) {
  return Array.from({ length: 7 }, (_, dayOfWeek) => {
    const override = overrides[dayOfWeek] ?? {};
    const isClosed = override.isClosed ?? true;
    return {
      dayOfWeek,
      isClosed,
      openTime: override.openTime ?? "",
      closeTime: override.closeTime ?? "",
    };
  });
}

function validPayload() {
  return {
    phone: " +855 12 345 678 ",
    email: "HELLO@CoffeeShop.com",
    address: "  123 Coffee St, Phnom Penh  ",
    mapUrl: "https://maps.example.com/coffeeshop",
    facebookUrl: "https://facebook.com/coffeeshop",
    instagramUrl: "https://instagram.com/coffeeshop",
    tiktokUrl: "https://tiktok.com/@coffeeshop",
    xUrl: "https://x.com/coffeeshop",
    timezone: "Asia/Phnom_Penh",
    temporaryNoticeEnabled: "on",
    temporaryNotice: "  Holiday hours this week.  ",
    hours: makeHours({
      0: { isClosed: false, openTime: "08:00", closeTime: "17:00" },
      1: { isClosed: false, openTime: "08:00", closeTime: "17:00" },
      5: { isClosed: false, openTime: "09:00", closeTime: "15:00" },
    }),
  };
}

describe("shopContactSchema", () => {
  it("accepts a valid full payload and normalizes values", () => {
    const result = shopContactSchema.safeParse(validPayload());

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.phone).toBe("+855 12 345 678");
      expect(result.data.email).toBe("hello@coffeeshop.com");
      expect(result.data.address).toBe("123 Coffee St, Phnom Penh");
      expect(result.data.temporaryNotice).toBe("Holiday hours this week.");
      expect(result.data.temporaryNoticeEnabled).toBe(true);
      expect(result.data.hours[0]).toEqual({
        dayOfWeek: 0,
        isClosed: false,
        openTime: "08:00",
        closeTime: "17:00",
      });
      expect(result.data.hours[2].isClosed).toBe(true);
    }
  });

  it("accepts minimal payload with empty optional fields and all days closed", () => {
    const result = shopContactSchema.safeParse({
      phone: "",
      email: "",
      address: "",
      mapUrl: "",
      facebookUrl: "",
      instagramUrl: "",
      tiktokUrl: "",
      xUrl: "",
      timezone: "UTC",
      temporaryNotice: "",
      hours: makeHours(),
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.temporaryNoticeEnabled).toBe(false);
      expect(result.data.hours).toHaveLength(7);
      expect(result.data.hours.every((h) => h.isClosed)).toBe(true);
    }
  });

  it("rejects invalid email, phone, and URL schemes", () => {
    const result = shopContactSchema.safeParse({
      ...validPayload(),
      email: "not-an-email",
      phone: "abc",
      mapUrl: "javascript:alert(1)",
      facebookUrl: "http://facebook.com/not-https",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.email?.[0]).toContain("valid email");
      expect(errors.phone?.[0]).toContain("valid phone");
      expect(errors.mapUrl?.[0]).toContain("http:// or https://");
      expect(errors.facebookUrl?.[0]).toContain("https://");
    }
  });

  it("rejects invalid or empty timezone", () => {
    const invalid = shopContactSchema.safeParse({ ...validPayload(), timezone: "Mars/Olympus" });
    const empty = shopContactSchema.safeParse({ ...validPayload(), timezone: "" });

    expect(invalid.success).toBe(false);
    expect(empty.success).toBe(false);
  });

  it("rejects missing, duplicate, or incomplete day entries", () => {
    const missingDay = shopContactSchema.safeParse({
      ...validPayload(),
      hours: makeHours().slice(0, 6),
    });
    const duplicate = shopContactSchema.safeParse({
      ...validPayload(),
      hours: [...makeHours().slice(0, 6), { dayOfWeek: 0, isClosed: true, openTime: "", closeTime: "" }],
    });

    expect(missingDay.success).toBe(false);
    expect(duplicate.success).toBe(false);
  });

  it("rejects open day with missing or malformed times", () => {
    const missing = shopContactSchema.safeParse({
      ...validPayload(),
      hours: makeHours({ 0: { isClosed: false, openTime: "", closeTime: "" } }),
    });
    const malformed = shopContactSchema.safeParse({
      ...validPayload(),
      hours: makeHours({ 0: { isClosed: false, openTime: "9:00", closeTime: "24:00" } }),
    });

    expect(missing.success).toBe(false);
    expect(malformed.success).toBe(false);
  });

  it("rejects closeTime before or equal to openTime", () => {
    const result = shopContactSchema.safeParse({
      ...validPayload(),
      hours: makeHours({ 0: { isClosed: false, openTime: "17:00", closeTime: "08:00" } }),
    });

    expect(result.success).toBe(false);
  });

  it("rejects closed day that includes opening times (ambiguous state)", () => {
    const result = shopContactSchema.safeParse({
      ...validPayload(),
      hours: makeHours({ 0: { isClosed: true, openTime: "08:00", closeTime: "17:00" } }),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message).join(" ");
      expect(messages).toContain("Closed days must not have opening times");
    }
  });

  it("rejects over-length values", () => {
    const result = shopContactSchema.safeParse({
      ...validPayload(),
      phone: "1".repeat(31),
      address: "a".repeat(301),
      temporaryNotice: "n".repeat(241),
      mapUrl: `https://example.com/${"a".repeat(500)}`,
    });

    expect(result.success).toBe(false);
  });
});

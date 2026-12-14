import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: mockRequireAdmin,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/models/shop-contact", () => ({
  updateShopContact: vi.fn(),
}));

import { saveShopContact } from "@/actions/shop-contact";
import { updateShopContact } from "@/models/shop-contact";
import { revalidatePath } from "next/cache";

function makeFormData(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

function baseValues() {
  const values: Record<string, string> = {
    phone: "+855 12 345 678",
    email: "hello@coffeeshop.com",
    address: "123 Coffee St",
    mapUrl: "https://maps.example.com/shop",
    facebookUrl: "https://facebook.com/shop",
    instagramUrl: "https://instagram.com/shop",
    tiktokUrl: "https://tiktok.com/@shop",
    xUrl: "https://x.com/shop",
    timezone: "UTC",
    temporaryNoticeEnabled: "on",
    temporaryNotice: "Holiday hours this week.",
  };

  for (let day = 0; day < 7; day++) {
    values[`hours.${day}.openTime`] = "";
    values[`hours.${day}.closeTime`] = "";
    values[`hours.${day}.isClosed`] = "on";
  }

  // Monday open
  values["hours.0.isClosed"] = "";
  values["hours.0.openTime"] = "08:00";
  values["hours.0.closeTime"] = "17:00";
  // Remove closed checkbox value by setting empty string marker? We'll construct differently.
  return values;
}

function makeValidFormData() {
  const values = baseValues();
  const fd = makeFormData(values);
  // closed checkboxes: baseValues sets "on" for all; for Monday we want it unchecked.
  fd.delete("hours.0.isClosed");
  return fd;
}

describe("saveShopContact action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("rejects when admin auth fails", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(saveShopContact(null, makeValidFormData())).rejects.toThrow("unauthorized");
    expect(updateShopContact).not.toHaveBeenCalled();
  });

  it("returns validation errors for invalid input and does not save", async () => {
    const fd = makeValidFormData();
    fd.set("email", "not-an-email");
    fd.set("timezone", "Mars/Olympus");
    fd.set("hours.0.openTime", "9:00"); // malformed

    const result = await saveShopContact(null, fd);

    expect(result?.errors?.email?.[0]).toContain("valid email");
    expect(result?.errors?.timezone?.[0]).toContain("valid IANA timezone");
    expect(result?.errors?.["hours.0.openTime"]?.[0]).toBeTruthy();
    expect(updateShopContact).not.toHaveBeenCalled();
  });

  it("returns a safe error when the database write fails", async () => {
    vi.mocked(updateShopContact).mockRejectedValue(new Error("db down"));

    const result = await saveShopContact(null, makeValidFormData());

    expect(result?.errors?.form?.[0]).toContain("Could not save contact details");
    expect(result?.errors?.form?.[0]).not.toContain("db down");
  });

  it("saves valid contact details and revalidates contact paths", async () => {
    vi.mocked(updateShopContact).mockResolvedValue({} as never);

    const result = await saveShopContact(null, makeValidFormData());

    expect(mockRequireAdmin).toHaveBeenCalledTimes(1);
    expect(updateShopContact).toHaveBeenCalledTimes(1);
    const saved = vi.mocked(updateShopContact).mock.calls[0][0];
    expect(saved.email).toBe("hello@coffeeshop.com");
    expect(saved.timezone).toBe("UTC");
    expect(saved.temporaryNoticeEnabled).toBe(true);
    expect(saved.hours[0]).toEqual({
      dayOfWeek: 0,
      isClosed: false,
      openTime: "08:00",
      closeTime: "17:00",
    });
    expect(saved.hours[1]).toEqual({
      dayOfWeek: 1,
      isClosed: true,
      openTime: "",
      closeTime: "",
    });

    expect(revalidatePath).toHaveBeenCalledWith("/admin/contact");
    expect(revalidatePath).toHaveBeenCalledWith("/contact");
    expect(result?.success).toBe("Contact details saved.");
  });

  it("accepts explicit closed day with blank times (no ambiguous state)", async () => {
    vi.mocked(updateShopContact).mockResolvedValue({} as never);
    const fd = makeValidFormData();
    // Make Monday closed with blank times (explicit closed)
    fd.set("hours.0.isClosed", "on");
    fd.set("hours.0.openTime", "");
    fd.set("hours.0.closeTime", "");

    const result = await saveShopContact(null, fd);

    expect(result?.success).toBe("Contact details saved.");
    const saved = vi.mocked(updateShopContact).mock.calls[0][0];
    expect(saved.hours[0].isClosed).toBe(true);
  });

  it("rejects open day without times", async () => {
    const fd = makeValidFormData();
    fd.delete("hours.0.isClosed");
    fd.set("hours.0.openTime", "");
    fd.set("hours.0.closeTime", "");

    const result = await saveShopContact(null, fd);

    expect(result?.errors?.["hours.0.openTime"]?.[0]).toContain("required");
    expect(updateShopContact).not.toHaveBeenCalled();
  });
});

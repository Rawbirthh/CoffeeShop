// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: mockRequireAdmin,
}));

vi.mock("@/models/shop-contact", () => ({
  getOrCreateShopContact: vi.fn(),
}));

vi.mock("@/actions/shop-contact", () => ({
  saveShopContact: vi.fn(),
}));

import AdminContactPage from "@/app/admin/contact/page";
import { ShopContactForm } from "@/components/admin/shop-contact-form";
import { getOrCreateShopContact } from "@/models/shop-contact";

const contact = {
  phone: "+855 12 345 678",
  email: "hello@coffeeshop.com",
  address: "123 Coffee St",
  mapUrl: "https://maps.example.com/shop",
  facebookUrl: "https://facebook.com/shop",
  instagramUrl: "https://instagram.com/shop",
  tiktokUrl: "https://tiktok.com/@shop",
  xUrl: "https://x.com/shop",
  timezone: "UTC",
  temporaryNoticeEnabled: true,
  temporaryNotice: "Holiday hours this week.",
  openingHours: Array.from({ length: 7 }, (_, dayOfWeek) => ({
    dayOfWeek,
    isClosed: dayOfWeek !== 0,
    openTime: dayOfWeek === 0 ? "08:00" : "",
    closeTime: dayOfWeek === 0 ? "17:00" : "",
  })),
};

const timezones = ["UTC", "Asia/Phnom_Penh"];

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAdmin.mockResolvedValue({ id: 1 });
  vi.mocked(getOrCreateShopContact).mockResolvedValue({
    id: 1,
    ...contact,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    openingHours: contact.openingHours.map((h) => ({
      ...h,
      openTime: h.openTime || null,
      closeTime: h.closeTime || null,
    })),
  });
});

describe("ShopContactForm", () => {
  it("renders key contact fields and preview", () => {
    render(<ShopContactForm contact={contact} timezoneOptions={timezones} />);

    expect(screen.getByLabelText("Phone number")).toBeTruthy();
    expect(screen.getByLabelText("Email address")).toBeTruthy();
    expect(screen.getByLabelText("Address")).toBeTruthy();
    expect(screen.getByLabelText("Map / directions URL")).toBeTruthy();
    expect(screen.getByLabelText("Shop timezone (IANA)")).toBeTruthy();
    expect(screen.getByLabelText("Temporary notice")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save contact details" })).toBeTruthy();
    expect(screen.getByText("Preview")).toBeTruthy();
    expect(screen.getAllByText("Holiday hours this week.").length).toBeGreaterThan(0);
  });

  it("disables time inputs when a day is marked closed", () => {
    render(<ShopContactForm contact={contact} timezoneOptions={timezones} />);

    const mondayOpen = screen.getByLabelText("Opens", { selector: "#hours-0-open" }) as HTMLInputElement;
    const mondayClose = screen.getByLabelText("Closes", { selector: "#hours-0-close" }) as HTMLInputElement;
    const mondayClosed = screen.getByLabelText("Closed", { selector: "#hours-0-closed" }) as HTMLInputElement;

    expect(mondayClosed.checked).toBe(false);
    expect(mondayOpen.disabled).toBe(false);
    expect(mondayClose.disabled).toBe(false);

    fireEvent.click(mondayClosed);

    expect(mondayOpen.disabled).toBe(true);
    expect(mondayClose.disabled).toBe(true);
  });
});

describe("AdminContactPage", () => {
  it("denies access when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("REDIRECT:/login"));

    await expect(AdminContactPage()).rejects.toThrow("REDIRECT:/login");
  });

  it("renders the contact form for admins", async () => {
    const ui = await AdminContactPage();
    render(ui);

    expect(mockRequireAdmin).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Contact details", level: 1 })).toBeTruthy();
    expect(screen.getByLabelText("Phone number")).toBeTruthy();
    expect(screen.getByText("Monday")).toBeTruthy();
    expect(screen.getByText("Save contact details")).toBeTruthy();
  });
});

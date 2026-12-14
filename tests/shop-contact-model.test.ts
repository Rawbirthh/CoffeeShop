import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    shopContact: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    openingHour: {
      upsert: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  defaultPublicShopContact,
  getOrCreateShopContact,
  getPublicShopContact,
  updateShopContact,
} from "@/models/shop-contact";

function makeRecord() {
  return {
    id: 1,
    phone: "+1 555 0000",
    email: "hello@shop.test",
    address: "123 Main St",
    mapUrl: "https://maps.example.com",
    facebookUrl: "https://facebook.com/shop",
    instagramUrl: "https://instagram.com/shop",
    tiktokUrl: "https://tiktok.com/@shop",
    xUrl: "https://x.com/shop",
    timezone: "Asia/Phnom_Penh",
    temporaryNoticeEnabled: true,
    temporaryNotice: "Closed for holiday",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    openingHours: [
      { dayOfWeek: 0, isClosed: false, openTime: "08:00", closeTime: "17:00" },
      { dayOfWeek: 1, isClosed: true, openTime: null, closeTime: null },
      { dayOfWeek: 2, isClosed: true, openTime: null, closeTime: null },
      { dayOfWeek: 3, isClosed: true, openTime: null, closeTime: null },
      { dayOfWeek: 4, isClosed: true, openTime: null, closeTime: null },
      { dayOfWeek: 5, isClosed: true, openTime: null, closeTime: null },
      { dayOfWeek: 6, isClosed: true, openTime: null, closeTime: null },
    ],
  };
}

describe("shop contact model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns safe defaults when no contact row exists", async () => {
    mockPrisma.shopContact.findUnique.mockResolvedValue(null);

    const result = await getPublicShopContact();

    expect(result).toEqual(defaultPublicShopContact);
    expect(result.temporaryNotice).toBeNull();
    expect(result.openingHours).toHaveLength(7);
  });

  it("returns public-safe contact without internal timestamps", async () => {
    mockPrisma.shopContact.findUnique.mockResolvedValue(makeRecord());

    const result = await getPublicShopContact();

    expect(result.timezone).toBe("Asia/Phnom_Penh");
    expect(result.temporaryNotice).toBe("Closed for holiday");
    expect(result.openingHours[0]).toEqual({
      dayOfWeek: 0,
      label: "Monday",
      isClosed: false,
      openTime: "08:00",
      closeTime: "17:00",
    });
    expect(result).not.toHaveProperty("createdAt");
    expect(result).not.toHaveProperty("id");
  });

  it("hides disabled or empty temporary notice in public read", async () => {
    mockPrisma.shopContact.findUnique.mockResolvedValue({
      ...makeRecord(),
      temporaryNoticeEnabled: false,
      temporaryNotice: "Hidden",
    });

    const result = await getPublicShopContact();

    expect(result.temporaryNotice).toBeNull();
  });

  it("creates singleton + 7 default closed days when missing", async () => {
    mockPrisma.shopContact.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        ...makeRecord(),
        phone: "",
        email: "",
        address: "",
        mapUrl: "",
        facebookUrl: "",
        instagramUrl: "",
        tiktokUrl: "",
        xUrl: "",
        timezone: "UTC",
        temporaryNoticeEnabled: false,
        temporaryNotice: "",
        openingHours: Array.from({ length: 7 }, (_, dayOfWeek) => ({
          dayOfWeek,
          isClosed: true,
          openTime: null,
          closeTime: null,
        })),
      });
    mockPrisma.shopContact.create.mockResolvedValue({ id: 1 });

    const result = await getOrCreateShopContact();

    expect(mockPrisma.shopContact.create).toHaveBeenCalledTimes(1);
    const createArg = mockPrisma.shopContact.create.mock.calls[0][0];
    expect(createArg.data.id).toBe(1);
    expect(createArg.data.timezone).toBe("UTC");
    expect(createArg.data.openingHours.create).toHaveLength(7);
    expect(result.openingHours).toHaveLength(7);
    expect(result.openingHours.every((h) => h.isClosed)).toBe(true);
  });

  it("updates contact and upserts all 7 opening hours in a transaction", async () => {
    const tx = {
      shopContact: { upsert: vi.fn().mockResolvedValue({}) },
      openingHour: { upsert: vi.fn().mockResolvedValue({}) },
    };
    mockPrisma.$transaction.mockImplementation(async (fn: (client: typeof tx) => Promise<void>) => fn(tx));
    mockPrisma.shopContact.findUnique.mockResolvedValue(makeRecord());

    await updateShopContact({
      phone: "+1 555 0000",
      email: "hello@shop.test",
      address: "123 Main St",
      mapUrl: "https://maps.example.com",
      facebookUrl: "https://facebook.com/shop",
      instagramUrl: "https://instagram.com/shop",
      tiktokUrl: "https://tiktok.com/@shop",
      xUrl: "https://x.com/shop",
      timezone: "Asia/Phnom_Penh",
      temporaryNoticeEnabled: true,
      temporaryNotice: "Closed for holiday",
      hours: Array.from({ length: 7 }, (_, dayOfWeek) => ({
        dayOfWeek,
        isClosed: dayOfWeek !== 0,
        openTime: dayOfWeek === 0 ? "08:00" : "",
        closeTime: dayOfWeek === 0 ? "17:00" : "",
      })),
    });

    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.shopContact.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 1 } }),
    );
    expect(tx.openingHour.upsert).toHaveBeenCalledTimes(7);
    expect(tx.openingHour.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { shopContactId_dayOfWeek: { shopContactId: 1, dayOfWeek: 0 } },
        update: expect.objectContaining({ isClosed: false, openTime: "08:00", closeTime: "17:00" }),
      }),
    );
    expect(tx.openingHour.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { shopContactId_dayOfWeek: { shopContactId: 1, dayOfWeek: 1 } },
        update: expect.objectContaining({ isClosed: true, openTime: null, closeTime: null }),
      }),
    );
  });
});

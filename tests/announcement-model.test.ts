import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    announcement: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncementById,
  getPublicAnnouncements,
  listAnnouncements,
  setAnnouncementVisible,
  updateAnnouncement,
  updateAnnouncementOrder,
} from "@/models/announcement";

describe("announcement model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists announcements in display order with explicit select", async () => {
    mockPrisma.announcement.findMany.mockResolvedValue([]);

    await listAnnouncements({ take: 50, skip: 10 });

    expect(mockPrisma.announcement.findMany).toHaveBeenCalledWith({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      take: 50,
      skip: 10,
      select: {
        id: true,
        title: true,
        description: true,
        eventDateText: true,
        imageMediaId: true,
        ctaLabel: true,
        ctaHref: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("gets an announcement by id", async () => {
    mockPrisma.announcement.findUnique.mockResolvedValue(null);

    await getAnnouncementById(7);

    expect(mockPrisma.announcement.findUnique).toHaveBeenCalledWith({
      where: { id: 7 },
      select: {
        id: true,
        title: true,
        description: true,
        eventDateText: true,
        imageMediaId: true,
        ctaLabel: true,
        ctaHref: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("creates an announcement with validated data", async () => {
    mockPrisma.announcement.create.mockResolvedValue({ id: 1 });

    await createAnnouncement({
      title: "Live Music Night",
      description: "Acoustic sets all evening.",
      eventDateText: "Friday, 7:00 PM",
      imageMediaId: 9,
      ctaLabel: "See menu",
      ctaHref: "/menu",
      isVisible: true,
      displayOrder: 2,
    });

    expect(mockPrisma.announcement.create).toHaveBeenCalledWith({
      data: {
        title: "Live Music Night",
        description: "Acoustic sets all evening.",
        eventDateText: "Friday, 7:00 PM",
        imageMediaId: 9,
        ctaLabel: "See menu",
        ctaHref: "/menu",
        isVisible: true,
        displayOrder: 2,
      },
      select: {
        id: true,
        title: true,
        description: true,
        eventDateText: true,
        imageMediaId: true,
        ctaLabel: true,
        ctaHref: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("updates an announcement with validated data", async () => {
    mockPrisma.announcement.update.mockResolvedValue({ id: 3 });

    await updateAnnouncement(3, {
      title: "Holiday hours",
      description: "Open late this weekend.",
      eventDateText: "",
      imageMediaId: null,
      ctaLabel: "",
      ctaHref: "",
      isVisible: false,
      displayOrder: 4,
    });

    expect(mockPrisma.announcement.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: {
        title: "Holiday hours",
        description: "Open late this weekend.",
        eventDateText: "",
        imageMediaId: null,
        ctaLabel: "",
        ctaHref: "",
        isVisible: false,
        displayOrder: 4,
      },
      select: {
        id: true,
        title: true,
        description: true,
        eventDateText: true,
        imageMediaId: true,
        ctaLabel: true,
        ctaHref: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("toggles visibility", async () => {
    mockPrisma.announcement.update.mockResolvedValue({ id: 4 });

    await setAnnouncementVisible(4, false);

    expect(mockPrisma.announcement.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { isVisible: false },
      select: {
        id: true,
        title: true,
        description: true,
        eventDateText: true,
        imageMediaId: true,
        ctaLabel: true,
        ctaHref: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("updates display order", async () => {
    mockPrisma.announcement.update.mockResolvedValue({ id: 4 });

    await updateAnnouncementOrder(4, 9);

    expect(mockPrisma.announcement.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { displayOrder: 9 },
      select: {
        id: true,
        title: true,
        description: true,
        eventDateText: true,
        imageMediaId: true,
        ctaLabel: true,
        ctaHref: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("deletes only the announcement row", async () => {
    mockPrisma.announcement.delete.mockResolvedValue({ id: 8 });

    await deleteAnnouncement(8);

    expect(mockPrisma.announcement.delete).toHaveBeenCalledWith({
      where: { id: 8 },
      select: {
        id: true,
        title: true,
        description: true,
        eventDateText: true,
        imageMediaId: true,
        ctaLabel: true,
        ctaHref: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("lists public announcements with visible-only filter and safe select", async () => {
    mockPrisma.announcement.findMany.mockResolvedValue([]);

    await getPublicAnnouncements();

    expect(mockPrisma.announcement.findMany).toHaveBeenCalledWith({
      where: { isVisible: true },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        description: true,
        eventDateText: true,
        ctaLabel: true,
        ctaHref: true,
        displayOrder: true,
        imageMedia: {
          select: {
            storedFilename: true,
            altText: true,
          },
        },
      },
    });
  });
});

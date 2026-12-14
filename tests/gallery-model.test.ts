import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    galleryEntry: {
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
  createGalleryEntry,
  deleteGalleryEntry,
  getGalleryEntryById,
  getPublicGalleryEntries,
  listGalleryEntries,
  setGalleryEntryVisible,
  updateGalleryEntry,
  updateGalleryEntryOrder,
} from "@/models/gallery";

describe("gallery model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists gallery entries in display order with explicit select", async () => {
    mockPrisma.galleryEntry.findMany.mockResolvedValue([]);

    await listGalleryEntries({ take: 50, skip: 10 });

    expect(mockPrisma.galleryEntry.findMany).toHaveBeenCalledWith({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      take: 50,
      skip: 10,
      select: {
        id: true,
        imageMediaId: true,
        caption: true,
        altText: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("gets a gallery entry by id", async () => {
    mockPrisma.galleryEntry.findUnique.mockResolvedValue(null);

    await getGalleryEntryById(7);

    expect(mockPrisma.galleryEntry.findUnique).toHaveBeenCalledWith({
      where: { id: 7 },
      select: {
        id: true,
        imageMediaId: true,
        caption: true,
        altText: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("creates a gallery entry with validated data", async () => {
    mockPrisma.galleryEntry.create.mockResolvedValue({ id: 1 });

    await createGalleryEntry({
      imageMediaId: 9,
      caption: "Counter",
      altText: "Coffee counter",
      isVisible: true,
      displayOrder: 2,
    });

    expect(mockPrisma.galleryEntry.create).toHaveBeenCalledWith({
      data: {
        imageMediaId: 9,
        caption: "Counter",
        altText: "Coffee counter",
        isVisible: true,
        displayOrder: 2,
      },
      select: {
        id: true,
        imageMediaId: true,
        caption: true,
        altText: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("updates a gallery entry with validated data", async () => {
    mockPrisma.galleryEntry.update.mockResolvedValue({ id: 3 });

    await updateGalleryEntry(3, {
      imageMediaId: 10,
      caption: "",
      altText: "New alt",
      isVisible: false,
      displayOrder: 4,
    });

    expect(mockPrisma.galleryEntry.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: {
        imageMediaId: 10,
        caption: "",
        altText: "New alt",
        isVisible: false,
        displayOrder: 4,
      },
      select: {
        id: true,
        imageMediaId: true,
        caption: true,
        altText: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("toggles visibility", async () => {
    mockPrisma.galleryEntry.update.mockResolvedValue({ id: 4 });

    await setGalleryEntryVisible(4, false);

    expect(mockPrisma.galleryEntry.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { isVisible: false },
      select: {
        id: true,
        imageMediaId: true,
        caption: true,
        altText: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("updates display order", async () => {
    mockPrisma.galleryEntry.update.mockResolvedValue({ id: 4 });

    await updateGalleryEntryOrder(4, 9);

    expect(mockPrisma.galleryEntry.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { displayOrder: 9 },
      select: {
        id: true,
        imageMediaId: true,
        caption: true,
        altText: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("deletes only the gallery entry row", async () => {
    mockPrisma.galleryEntry.delete.mockResolvedValue({ id: 8 });

    await deleteGalleryEntry(8);

    expect(mockPrisma.galleryEntry.delete).toHaveBeenCalledWith({
      where: { id: 8 },
      select: {
        id: true,
        imageMediaId: true,
        caption: true,
        altText: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("lists public gallery entries with visible-only filter and safe select", async () => {
    mockPrisma.galleryEntry.findMany.mockResolvedValue([]);

    await getPublicGalleryEntries();

    expect(mockPrisma.galleryEntry.findMany).toHaveBeenCalledWith({
      where: { isVisible: true },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        caption: true,
        altText: true,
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

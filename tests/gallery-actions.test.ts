import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRequireAdmin,
  mockRevalidatePath,
  mockRedirect,
  mockGetMediaById,
  mockCreateGalleryEntry,
  mockUpdateGalleryEntry,
  mockDeleteGalleryEntry,
  mockGetGalleryEntryById,
  mockListGalleryEntries,
  mockSetGalleryEntryVisible,
  mockUpdateGalleryEntryOrder,
} = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockRedirect: vi.fn((url: string) => {
    const err = new Error(`REDIRECT:${url}`) as Error & { digest?: string };
    err.digest = `NEXT_REDIRECT;replace;${url};307;`;
    throw err;
  }),
  mockGetMediaById: vi.fn(),
  mockCreateGalleryEntry: vi.fn(),
  mockUpdateGalleryEntry: vi.fn(),
  mockDeleteGalleryEntry: vi.fn(),
  mockGetGalleryEntryById: vi.fn(),
  mockListGalleryEntries: vi.fn(),
  mockSetGalleryEntryVisible: vi.fn(),
  mockUpdateGalleryEntryOrder: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: mockRequireAdmin,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("next/navigation", () => ({
  redirect: mockRedirect,
}));

vi.mock("@/models/media", () => ({
  getMediaById: mockGetMediaById,
}));

vi.mock("@/models/gallery", () => ({
  createGalleryEntry: mockCreateGalleryEntry,
  updateGalleryEntry: mockUpdateGalleryEntry,
  deleteGalleryEntry: mockDeleteGalleryEntry,
  getGalleryEntryById: mockGetGalleryEntryById,
  listGalleryEntries: mockListGalleryEntries,
  setGalleryEntryVisible: mockSetGalleryEntryVisible,
  updateGalleryEntryOrder: mockUpdateGalleryEntryOrder,
}));

import {
  removeGalleryEntry,
  reorderGalleryEntry,
  saveGalleryEntry,
  toggleGalleryEntryVisible,
} from "@/actions/gallery";

function makeFormData(entries: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(entries)) fd.append(key, value);
  return fd;
}

describe("gallery actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("creates a gallery entry when authorized and media exists", async () => {
    mockGetMediaById.mockResolvedValue({ id: 5 });

    await expect(
      saveGalleryEntry(null, makeFormData({
        imageMediaId: "5",
        caption: "Morning",
        altText: "Coffee cup",
        isVisible: "on",
        displayOrder: "1",
      })),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(mockRequireAdmin).toHaveBeenCalled();
    expect(mockGetMediaById).toHaveBeenCalledWith(5);
    expect(mockCreateGalleryEntry).toHaveBeenCalledWith({
      imageMediaId: 5,
      caption: "Morning",
      altText: "Coffee cup",
      isVisible: true,
      displayOrder: 1,
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/gallery");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/gallery");
  });

  it("updates an existing gallery entry", async () => {
    mockGetMediaById.mockResolvedValue({ id: 6 });
    mockGetGalleryEntryById.mockResolvedValue({ id: 9 });

    await expect(
      saveGalleryEntry(null, makeFormData({
        id: "9",
        imageMediaId: "6",
        caption: "",
        altText: "Updated alt",
        displayOrder: "2",
      })),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(mockGetGalleryEntryById).toHaveBeenCalledWith(9);
    expect(mockUpdateGalleryEntry).toHaveBeenCalledWith(9, {
      imageMediaId: 6,
      caption: "",
      altText: "Updated alt",
      isVisible: false,
      displayOrder: 2,
    });
    expect(mockCreateGalleryEntry).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input and does not write", async () => {
    const result = await saveGalleryEntry(null, makeFormData({
      imageMediaId: "",
      caption: "",
      altText: "",
      displayOrder: "0",
    }));

    expect(result?.errors?.imageMediaId?.[0]).toContain("Select an image");
    expect(result?.errors?.altText?.[0]).toContain("required");
    expect(mockGetMediaById).not.toHaveBeenCalled();
    expect(mockCreateGalleryEntry).not.toHaveBeenCalled();
  });

  it("rejects missing media reference", async () => {
    mockGetMediaById.mockResolvedValue(null);

    const result = await saveGalleryEntry(null, makeFormData({
      imageMediaId: "99",
      caption: "",
      altText: "Alt",
      displayOrder: "0",
    }));

    expect(result?.errors?.imageMediaId?.[0]).toContain("not found");
    expect(mockCreateGalleryEntry).not.toHaveBeenCalled();
  });

  it("returns safe form error when update target is missing", async () => {
    mockGetMediaById.mockResolvedValue({ id: 6 });
    mockGetGalleryEntryById.mockResolvedValue(null);

    const result = await saveGalleryEntry(null, makeFormData({
      id: "77",
      imageMediaId: "6",
      caption: "",
      altText: "Alt",
      displayOrder: "0",
    }));

    expect(result?.errors?.form?.[0]).toContain("not found");
    expect(mockUpdateGalleryEntry).not.toHaveBeenCalled();
  });

  it("maps DB errors to a safe message", async () => {
    mockGetMediaById.mockResolvedValue({ id: 5 });
    mockCreateGalleryEntry.mockRejectedValue(new Error("db detail"));

    const result = await saveGalleryEntry(null, makeFormData({
      imageMediaId: "5",
      caption: "",
      altText: "Alt",
      displayOrder: "0",
    }));

    expect(result?.errors?.form?.[0]).toBe("Could not save the gallery entry. Please try again.");
  });

  it("blocks save when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(
      saveGalleryEntry(null, makeFormData({
        imageMediaId: "5",
        caption: "",
        altText: "Alt",
        displayOrder: "0",
      })),
    ).rejects.toThrow("unauthorized");

    expect(mockGetMediaById).not.toHaveBeenCalled();
    expect(mockCreateGalleryEntry).not.toHaveBeenCalled();
  });

  it("toggles visibility for an existing entry", async () => {
    mockGetGalleryEntryById.mockResolvedValue({ id: 3, isVisible: true });

    await toggleGalleryEntryVisible(makeFormData({ id: "3" }));

    expect(mockSetGalleryEntryVisible).toHaveBeenCalledWith(3, false);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/gallery");
  });

  it("no-ops toggle for invalid id", async () => {
    await toggleGalleryEntryVisible(makeFormData({ id: "bad" }));

    expect(mockGetGalleryEntryById).not.toHaveBeenCalled();
    expect(mockSetGalleryEntryVisible).not.toHaveBeenCalled();
  });

  it("reorders entries by swapping neighbors", async () => {
    mockListGalleryEntries.mockResolvedValue([
      { id: 1, displayOrder: 0 },
      { id: 2, displayOrder: 1 },
      { id: 3, displayOrder: 2 },
    ]);

    await reorderGalleryEntry(makeFormData({ id: "2", direction: "up" }));

    expect(mockUpdateGalleryEntryOrder).toHaveBeenCalledWith(2, 0);
    expect(mockUpdateGalleryEntryOrder).toHaveBeenCalledWith(1, 1);
  });

  it("no-ops reorder at edge", async () => {
    mockListGalleryEntries.mockResolvedValue([
      { id: 1, displayOrder: 0 },
      { id: 2, displayOrder: 1 },
    ]);

    await reorderGalleryEntry(makeFormData({ id: "1", direction: "up" }));

    expect(mockUpdateGalleryEntryOrder).not.toHaveBeenCalled();
  });

  it("removes a gallery entry without touching media", async () => {
    mockGetGalleryEntryById.mockResolvedValue({ id: 4 });

    await removeGalleryEntry(makeFormData({ id: "4" }));

    expect(mockDeleteGalleryEntry).toHaveBeenCalledWith(4);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/gallery");
  });

  it("no-ops remove for invalid id", async () => {
    await removeGalleryEntry(makeFormData({ id: "nope" }));

    expect(mockDeleteGalleryEntry).not.toHaveBeenCalled();
  });

  it("blocks remove when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(removeGalleryEntry(makeFormData({ id: "4" }))).rejects.toThrow("unauthorized");
    expect(mockDeleteGalleryEntry).not.toHaveBeenCalled();
  });
});

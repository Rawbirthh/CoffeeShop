import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRequireAdmin,
  mockRevalidatePath,
  mockRedirect,
  mockGetMediaById,
  mockCreateAnnouncement,
  mockUpdateAnnouncement,
  mockDeleteAnnouncement,
  mockGetAnnouncementById,
  mockListAnnouncements,
  mockSetAnnouncementVisible,
  mockUpdateAnnouncementOrder,
} = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockRedirect: vi.fn((url: string) => {
    const err = new Error(`REDIRECT:${url}`) as Error & { digest?: string };
    err.digest = `NEXT_REDIRECT;replace;${url};307;`;
    throw err;
  }),
  mockGetMediaById: vi.fn(),
  mockCreateAnnouncement: vi.fn(),
  mockUpdateAnnouncement: vi.fn(),
  mockDeleteAnnouncement: vi.fn(),
  mockGetAnnouncementById: vi.fn(),
  mockListAnnouncements: vi.fn(),
  mockSetAnnouncementVisible: vi.fn(),
  mockUpdateAnnouncementOrder: vi.fn(),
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

vi.mock("@/models/announcement", () => ({
  createAnnouncement: mockCreateAnnouncement,
  updateAnnouncement: mockUpdateAnnouncement,
  deleteAnnouncement: mockDeleteAnnouncement,
  getAnnouncementById: mockGetAnnouncementById,
  listAnnouncements: mockListAnnouncements,
  setAnnouncementVisible: mockSetAnnouncementVisible,
  updateAnnouncementOrder: mockUpdateAnnouncementOrder,
}));

import {
  removeAnnouncement,
  reorderAnnouncement,
  saveAnnouncement,
  toggleAnnouncementVisible,
} from "@/actions/announcement";

function makeFormData(entries: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(entries)) fd.append(key, value);
  return fd;
}

describe("announcement actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("creates an announcement when authorized and media exists", async () => {
    mockGetMediaById.mockResolvedValue({ id: 5 });

    await expect(
      saveAnnouncement(
        null,
        makeFormData({
          title: "Live Music Night",
          description: "Acoustic sets all evening.",
          eventDateText: "Friday, 7:00 PM",
          imageMediaId: "5",
          ctaLabel: "See menu",
          ctaHref: "/menu",
          isVisible: "on",
          displayOrder: "1",
        }),
      ),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(mockRequireAdmin).toHaveBeenCalled();
    expect(mockGetMediaById).toHaveBeenCalledWith(5);
    expect(mockCreateAnnouncement).toHaveBeenCalledWith({
      title: "Live Music Night",
      description: "Acoustic sets all evening.",
      eventDateText: "Friday, 7:00 PM",
      imageMediaId: 5,
      ctaLabel: "See menu",
      ctaHref: "/menu",
      isVisible: true,
      displayOrder: 1,
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/announcements");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
  });

  it("creates an announcement without optional fields", async () => {
    await expect(
      saveAnnouncement(
        null,
        makeFormData({
          title: "Holiday hours",
          description: "Open late this weekend.",
          eventDateText: "",
          imageMediaId: "",
          ctaLabel: "",
          ctaHref: "",
          displayOrder: "0",
        }),
      ),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(mockGetMediaById).not.toHaveBeenCalled();
    expect(mockCreateAnnouncement).toHaveBeenCalledWith({
      title: "Holiday hours",
      description: "Open late this weekend.",
      eventDateText: "",
      imageMediaId: null,
      ctaLabel: "",
      ctaHref: "",
      isVisible: false,
      displayOrder: 0,
    });
  });

  it("updates an existing announcement", async () => {
    mockGetMediaById.mockResolvedValue({ id: 6 });
    mockGetAnnouncementById.mockResolvedValue({ id: 9 });

    await expect(
      saveAnnouncement(
        null,
        makeFormData({
          id: "9",
          title: "Updated",
          description: "Updated description",
          eventDateText: "Saturday",
          imageMediaId: "6",
          ctaLabel: "Learn more",
          ctaHref: "https://example.com/event",
          displayOrder: "2",
        }),
      ),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(mockGetAnnouncementById).toHaveBeenCalledWith(9);
    expect(mockUpdateAnnouncement).toHaveBeenCalledWith(9, {
      title: "Updated",
      description: "Updated description",
      eventDateText: "Saturday",
      imageMediaId: 6,
      ctaLabel: "Learn more",
      ctaHref: "https://example.com/event",
      isVisible: false,
      displayOrder: 2,
    });
    expect(mockCreateAnnouncement).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input and does not write", async () => {
    const result = await saveAnnouncement(
      null,
      makeFormData({
        title: "",
        description: "",
        eventDateText: "",
        imageMediaId: "",
        ctaLabel: "Broken",
        ctaHref: "",
        displayOrder: "0",
      }),
    );

    expect(result?.errors?.title?.[0]).toContain("required");
    expect(result?.errors?.description?.[0]).toContain("required");
    expect(result?.errors?.ctaHref?.[0]).toContain("both");
    expect(mockGetMediaById).not.toHaveBeenCalled();
    expect(mockCreateAnnouncement).not.toHaveBeenCalled();
  });

  it("rejects missing media reference", async () => {
    mockGetMediaById.mockResolvedValue(null);

    const result = await saveAnnouncement(
      null,
      makeFormData({
        title: "ok",
        description: "ok",
        eventDateText: "",
        imageMediaId: "99",
        ctaLabel: "",
        ctaHref: "",
        displayOrder: "0",
      }),
    );

    expect(result?.errors?.imageMediaId?.[0]).toContain("not found");
    expect(mockCreateAnnouncement).not.toHaveBeenCalled();
  });

  it("returns safe form error when update target is missing", async () => {
    mockGetAnnouncementById.mockResolvedValue(null);

    const result = await saveAnnouncement(
      null,
      makeFormData({
        id: "77",
        title: "ok",
        description: "ok",
        eventDateText: "",
        imageMediaId: "",
        ctaLabel: "",
        ctaHref: "",
        displayOrder: "0",
      }),
    );

    expect(result?.errors?.form?.[0]).toContain("not found");
    expect(mockUpdateAnnouncement).not.toHaveBeenCalled();
  });

  it("maps DB errors to a safe message", async () => {
    mockCreateAnnouncement.mockRejectedValue(new Error("db detail"));

    const result = await saveAnnouncement(
      null,
      makeFormData({
        title: "ok",
        description: "ok",
        eventDateText: "",
        imageMediaId: "",
        ctaLabel: "",
        ctaHref: "",
        displayOrder: "0",
      }),
    );

    expect(result?.errors?.form?.[0]).toBe("Could not save the announcement. Please try again.");
  });

  it("blocks save when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(
      saveAnnouncement(
        null,
        makeFormData({
          title: "ok",
          description: "ok",
          eventDateText: "",
          imageMediaId: "",
          ctaLabel: "",
          ctaHref: "",
          displayOrder: "0",
        }),
      ),
    ).rejects.toThrow("unauthorized");

    expect(mockCreateAnnouncement).not.toHaveBeenCalled();
  });

  it("toggles visibility for an existing announcement", async () => {
    mockGetAnnouncementById.mockResolvedValue({ id: 3, isVisible: true });

    await toggleAnnouncementVisible(makeFormData({ id: "3" }));

    expect(mockSetAnnouncementVisible).toHaveBeenCalledWith(3, false);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/announcements");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
  });

  it("no-ops toggle for invalid id", async () => {
    await toggleAnnouncementVisible(makeFormData({ id: "bad" }));

    expect(mockGetAnnouncementById).not.toHaveBeenCalled();
    expect(mockSetAnnouncementVisible).not.toHaveBeenCalled();
  });

  it("reorders announcements by swapping neighbors", async () => {
    mockListAnnouncements.mockResolvedValue([
      { id: 1, displayOrder: 0 },
      { id: 2, displayOrder: 1 },
      { id: 3, displayOrder: 2 },
    ]);

    await reorderAnnouncement(makeFormData({ id: "2", direction: "up" }));

    expect(mockUpdateAnnouncementOrder).toHaveBeenCalledWith(2, 0);
    expect(mockUpdateAnnouncementOrder).toHaveBeenCalledWith(1, 1);
  });

  it("no-ops reorder at edge", async () => {
    mockListAnnouncements.mockResolvedValue([
      { id: 1, displayOrder: 0 },
      { id: 2, displayOrder: 1 },
    ]);

    await reorderAnnouncement(makeFormData({ id: "1", direction: "up" }));

    expect(mockUpdateAnnouncementOrder).not.toHaveBeenCalled();
  });

  it("removes an announcement without touching media", async () => {
    mockGetAnnouncementById.mockResolvedValue({ id: 4 });

    await removeAnnouncement(makeFormData({ id: "4" }));

    expect(mockDeleteAnnouncement).toHaveBeenCalledWith(4);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/announcements");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
  });

  it("no-ops remove for invalid id", async () => {
    await removeAnnouncement(makeFormData({ id: "nope" }));

    expect(mockDeleteAnnouncement).not.toHaveBeenCalled();
  });

  it("blocks remove when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(removeAnnouncement(makeFormData({ id: "4" }))).rejects.toThrow("unauthorized");
    expect(mockDeleteAnnouncement).not.toHaveBeenCalled();
  });

  it("blocks toggle/reorder when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(toggleAnnouncementVisible(makeFormData({ id: "1" }))).rejects.toThrow("unauthorized");
    await expect(reorderAnnouncement(makeFormData({ id: "1", direction: "down" }))).rejects.toThrow(
      "unauthorized",
    );

    expect(mockSetAnnouncementVisible).not.toHaveBeenCalled();
    expect(mockUpdateAnnouncementOrder).not.toHaveBeenCalled();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRequireAdmin,
  mockRevalidatePath,
  mockRedirect,
  mockGetMediaById,
  mockCreateTestimonial,
  mockUpdateTestimonial,
  mockDeleteTestimonial,
  mockGetTestimonialById,
  mockListTestimonials,
  mockSetTestimonialVisible,
  mockUpdateTestimonialOrder,
} = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockRedirect: vi.fn((url: string) => {
    const err = new Error(`REDIRECT:${url}`) as Error & { digest?: string };
    err.digest = `NEXT_REDIRECT;replace;${url};307;`;
    throw err;
  }),
  mockGetMediaById: vi.fn(),
  mockCreateTestimonial: vi.fn(),
  mockUpdateTestimonial: vi.fn(),
  mockDeleteTestimonial: vi.fn(),
  mockGetTestimonialById: vi.fn(),
  mockListTestimonials: vi.fn(),
  mockSetTestimonialVisible: vi.fn(),
  mockUpdateTestimonialOrder: vi.fn(),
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

vi.mock("@/models/testimonial", () => ({
  createTestimonial: mockCreateTestimonial,
  updateTestimonial: mockUpdateTestimonial,
  deleteTestimonial: mockDeleteTestimonial,
  getTestimonialById: mockGetTestimonialById,
  listTestimonials: mockListTestimonials,
  setTestimonialVisible: mockSetTestimonialVisible,
  updateTestimonialOrder: mockUpdateTestimonialOrder,
}));

import {
  removeTestimonial,
  reorderTestimonial,
  saveTestimonial,
  toggleTestimonialVisible,
} from "@/actions/testimonial";

function makeFormData(entries: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(entries)) fd.append(key, value);
  return fd;
}

describe("testimonial actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("creates a testimonial when authorized and media exists", async () => {
    mockGetMediaById.mockResolvedValue({ id: 5 });

    await expect(
      saveTestimonial(null, makeFormData({
        name: "Alex M.",
        quote: "Best latte in town.",
        roleLabel: "Regular customer",
        imageMediaId: "5",
        isVisible: "on",
        displayOrder: "1",
      })),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(mockRequireAdmin).toHaveBeenCalled();
    expect(mockGetMediaById).toHaveBeenCalledWith(5);
    expect(mockCreateTestimonial).toHaveBeenCalledWith({
      name: "Alex M.",
      quote: "Best latte in town.",
      roleLabel: "Regular customer",
      imageMediaId: 5,
      isVisible: true,
      displayOrder: 1,
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/testimonials");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
  });

  it("creates a testimonial without optional photo", async () => {
    await expect(
      saveTestimonial(null, makeFormData({
        name: "Sam",
        quote: "Great coffee.",
        roleLabel: "",
        imageMediaId: "",
        displayOrder: "0",
      })),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(mockGetMediaById).not.toHaveBeenCalled();
    expect(mockCreateTestimonial).toHaveBeenCalledWith({
      name: "Sam",
      quote: "Great coffee.",
      roleLabel: "",
      imageMediaId: null,
      isVisible: false,
      displayOrder: 0,
    });
  });

  it("updates an existing testimonial", async () => {
    mockGetMediaById.mockResolvedValue({ id: 6 });
    mockGetTestimonialById.mockResolvedValue({ id: 9 });

    await expect(
      saveTestimonial(null, makeFormData({
        id: "9",
        name: "Updated",
        quote: "Updated quote",
        roleLabel: "",
        imageMediaId: "6",
        displayOrder: "2",
      })),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(mockGetTestimonialById).toHaveBeenCalledWith(9);
    expect(mockUpdateTestimonial).toHaveBeenCalledWith(9, {
      name: "Updated",
      quote: "Updated quote",
      roleLabel: "",
      imageMediaId: 6,
      isVisible: false,
      displayOrder: 2,
    });
    expect(mockCreateTestimonial).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input and does not write", async () => {
    const result = await saveTestimonial(null, makeFormData({
      name: "",
      quote: "",
      roleLabel: "",
      imageMediaId: "",
      displayOrder: "0",
    }));

    expect(result?.errors?.name?.[0]).toContain("required");
    expect(result?.errors?.quote?.[0]).toContain("required");
    expect(mockGetMediaById).not.toHaveBeenCalled();
    expect(mockCreateTestimonial).not.toHaveBeenCalled();
  });

  it("rejects missing media reference", async () => {
    mockGetMediaById.mockResolvedValue(null);

    const result = await saveTestimonial(null, makeFormData({
      name: "Alex",
      quote: "Hi",
      roleLabel: "",
      imageMediaId: "99",
      displayOrder: "0",
    }));

    expect(result?.errors?.imageMediaId?.[0]).toContain("not found");
    expect(mockCreateTestimonial).not.toHaveBeenCalled();
  });

  it("returns safe form error when update target is missing", async () => {
    mockGetTestimonialById.mockResolvedValue(null);

    const result = await saveTestimonial(null, makeFormData({
      id: "77",
      name: "Alex",
      quote: "Hi",
      roleLabel: "",
      imageMediaId: "",
      displayOrder: "0",
    }));

    expect(result?.errors?.form?.[0]).toContain("not found");
    expect(mockUpdateTestimonial).not.toHaveBeenCalled();
  });

  it("maps DB errors to a safe message", async () => {
    mockCreateTestimonial.mockRejectedValue(new Error("db detail"));

    const result = await saveTestimonial(null, makeFormData({
      name: "Alex",
      quote: "Hi",
      roleLabel: "",
      imageMediaId: "",
      displayOrder: "0",
    }));

    expect(result?.errors?.form?.[0]).toBe("Could not save the testimonial. Please try again.");
  });

  it("blocks save when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(
      saveTestimonial(null, makeFormData({
        name: "Alex",
        quote: "Hi",
        roleLabel: "",
        imageMediaId: "",
        displayOrder: "0",
      })),
    ).rejects.toThrow("unauthorized");

    expect(mockCreateTestimonial).not.toHaveBeenCalled();
  });

  it("toggles visibility for an existing testimonial", async () => {
    mockGetTestimonialById.mockResolvedValue({ id: 3, isVisible: true });

    await toggleTestimonialVisible(makeFormData({ id: "3" }));

    expect(mockSetTestimonialVisible).toHaveBeenCalledWith(3, false);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/testimonials");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
  });

  it("no-ops toggle for invalid id", async () => {
    await toggleTestimonialVisible(makeFormData({ id: "bad" }));

    expect(mockGetTestimonialById).not.toHaveBeenCalled();
    expect(mockSetTestimonialVisible).not.toHaveBeenCalled();
  });

  it("reorders testimonials by swapping neighbors", async () => {
    mockListTestimonials.mockResolvedValue([
      { id: 1, displayOrder: 0 },
      { id: 2, displayOrder: 1 },
      { id: 3, displayOrder: 2 },
    ]);

    await reorderTestimonial(makeFormData({ id: "2", direction: "up" }));

    expect(mockUpdateTestimonialOrder).toHaveBeenCalledWith(2, 0);
    expect(mockUpdateTestimonialOrder).toHaveBeenCalledWith(1, 1);
  });

  it("no-ops reorder at edge", async () => {
    mockListTestimonials.mockResolvedValue([
      { id: 1, displayOrder: 0 },
      { id: 2, displayOrder: 1 },
    ]);

    await reorderTestimonial(makeFormData({ id: "1", direction: "up" }));

    expect(mockUpdateTestimonialOrder).not.toHaveBeenCalled();
  });

  it("removes a testimonial without touching media", async () => {
    mockGetTestimonialById.mockResolvedValue({ id: 4 });

    await removeTestimonial(makeFormData({ id: "4" }));

    expect(mockDeleteTestimonial).toHaveBeenCalledWith(4);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/testimonials");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
  });

  it("no-ops remove for invalid id", async () => {
    await removeTestimonial(makeFormData({ id: "nope" }));

    expect(mockDeleteTestimonial).not.toHaveBeenCalled();
  });

  it("blocks remove when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(removeTestimonial(makeFormData({ id: "4" }))).rejects.toThrow("unauthorized");
    expect(mockDeleteTestimonial).not.toHaveBeenCalled();
  });
});

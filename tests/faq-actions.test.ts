import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdminMock = vi.hoisted(() => vi.fn());
const revalidatePathMock = vi.hoisted(() => vi.fn());
const redirectMock = vi.hoisted(() =>
  vi.fn((url: string) => {
    const error = new Error("NEXT_REDIRECT") as Error & { digest?: string };
    error.digest = `NEXT_REDIRECT;replace;${url};307;`;
    throw error;
  }),
);

const faqModelMock = vi.hoisted(() => ({
  createFaqEntry: vi.fn(),
  deleteFaqEntry: vi.fn(),
  getFaqEntryById: vi.fn(),
  listFaqEntries: vi.fn(),
  setFaqEntryVisible: vi.fn(),
  updateFaqEntry: vi.fn(),
  updateFaqEntryOrder: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: requireAdminMock,
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/models/faq", () => faqModelMock);

import {
  removeFaqEntry,
  reorderFaqEntry,
  saveFaqEntry,
  toggleFaqEntryVisible,
} from "@/actions/faq";

function makeFormData(entries: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  return formData;
}

describe("FAQ actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAdminMock.mockResolvedValue({ id: 1 });
  });

  it("rejects unauthenticated save before validation/write", async () => {
    requireAdminMock.mockRejectedValueOnce(new Error("UNAUTHORIZED"));

    await expect(saveFaqEntry(null, new FormData())).rejects.toThrow("UNAUTHORIZED");
    expect(faqModelMock.createFaqEntry).not.toHaveBeenCalled();
  });

  it("returns validation errors for invalid input", async () => {
    const result = await saveFaqEntry(
      null,
      makeFormData({
        question: "",
        answer: "",
        displayOrder: "-1",
      }),
    );

    expect(result?.errors?.question?.[0]).toContain("required");
    expect(result?.errors?.answer?.[0]).toContain("required");
    expect(result?.errors?.displayOrder?.[0]).toContain("0 or greater");
    expect(faqModelMock.createFaqEntry).not.toHaveBeenCalled();
  });

  it("creates a FAQ entry and revalidates public/admin pages", async () => {
    faqModelMock.createFaqEntry.mockResolvedValue({ id: 10 });

    await expect(
      saveFaqEntry(
        null,
        makeFormData({
          question: "Do you have Wi-Fi?",
          answer: "Yes, free Wi-Fi is available.",
          isVisible: "on",
          displayOrder: "1",
        }),
      ),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(faqModelMock.createFaqEntry).toHaveBeenCalledWith({
      question: "Do you have Wi-Fi?",
      answer: "Yes, free Wi-Fi is available.",
      isVisible: true,
      displayOrder: 1,
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/faq");
    expect(revalidatePathMock).toHaveBeenCalledWith("/faq");
  });

  it("returns not-found error when editing a missing FAQ entry", async () => {
    faqModelMock.getFaqEntryById.mockResolvedValue(null);

    const result = await saveFaqEntry(
      null,
      makeFormData({
        id: "99",
        question: "Q",
        answer: "A",
        displayOrder: "0",
      }),
    );

    expect(result?.errors?.form?.[0]).toContain("not found");
    expect(faqModelMock.updateFaqEntry).not.toHaveBeenCalled();
  });

  it("updates an existing FAQ entry", async () => {
    faqModelMock.getFaqEntryById.mockResolvedValue({ id: 5 });
    faqModelMock.updateFaqEntry.mockResolvedValue({ id: 5 });

    await expect(
      saveFaqEntry(
        null,
        makeFormData({
          id: "5",
          question: "Updated question",
          answer: "Updated answer",
          displayOrder: "3",
        }),
      ),
    ).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });

    expect(faqModelMock.updateFaqEntry).toHaveBeenCalledWith(5, {
      question: "Updated question",
      answer: "Updated answer",
      isVisible: false,
      displayOrder: 3,
    });
  });

  it("toggles visibility for an existing FAQ entry", async () => {
    faqModelMock.getFaqEntryById.mockResolvedValue({ id: 4, isVisible: true });

    await toggleFaqEntryVisible(makeFormData({ id: "4" }));

    expect(faqModelMock.setFaqEntryVisible).toHaveBeenCalledWith(4, false);
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/faq");
    expect(revalidatePathMock).toHaveBeenCalledWith("/faq");
  });

  it("does not toggle when unauthorized", async () => {
    requireAdminMock.mockRejectedValueOnce(new Error("UNAUTHORIZED"));

    await expect(toggleFaqEntryVisible(makeFormData({ id: "4" }))).rejects.toThrow("UNAUTHORIZED");
    expect(faqModelMock.getFaqEntryById).not.toHaveBeenCalled();
  });

  it("reorders FAQ entries by swapping display orders", async () => {
    faqModelMock.listFaqEntries.mockResolvedValue([
      { id: 1, displayOrder: 0 },
      { id: 2, displayOrder: 1 },
      { id: 3, displayOrder: 2 },
    ]);

    await reorderFaqEntry(makeFormData({ id: "2", direction: "up" }));

    expect(faqModelMock.updateFaqEntryOrder).toHaveBeenCalledWith(2, 0);
    expect(faqModelMock.updateFaqEntryOrder).toHaveBeenCalledWith(1, 1);
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/faq");
    expect(revalidatePathMock).toHaveBeenCalledWith("/faq");
  });

  it("no-ops reorder at edge", async () => {
    faqModelMock.listFaqEntries.mockResolvedValue([{ id: 1, displayOrder: 0 }, { id: 2, displayOrder: 1 }]);

    await reorderFaqEntry(makeFormData({ id: "1", direction: "up" }));

    expect(faqModelMock.updateFaqEntryOrder).not.toHaveBeenCalled();
  });

  it("removes an existing FAQ entry", async () => {
    faqModelMock.getFaqEntryById.mockResolvedValue({ id: 8 });

    await removeFaqEntry(makeFormData({ id: "8" }));

    expect(faqModelMock.deleteFaqEntry).toHaveBeenCalledWith(8);
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/faq");
    expect(revalidatePathMock).toHaveBeenCalledWith("/faq");
  });

  it("no-ops remove for invalid/missing id", async () => {
    await removeFaqEntry(makeFormData({ id: "abc" }));
    expect(faqModelMock.getFaqEntryById).not.toHaveBeenCalled();

    faqModelMock.getFaqEntryById.mockResolvedValue(null);
    await removeFaqEntry(makeFormData({ id: "99" }));
    expect(faqModelMock.deleteFaqEntry).not.toHaveBeenCalled();
  });
});

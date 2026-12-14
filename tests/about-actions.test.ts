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

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("@/models/media", () => ({
  getMediaById: vi.fn(),
}));

vi.mock("@/models/about", () => ({
  updateAboutContent: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { saveAboutContent } from "@/actions/about";
import { getMediaById } from "@/models/media";
import { updateAboutContent } from "@/models/about";

function makeFormData(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

const validValues = {
  title: "Our story",
  intro: "We started with a small roaster.",
  heroImageMediaId: "10",
  missionTitle: "Mission",
  missionBody: "Serve good coffee.",
  valuesTitle: "Values",
  valuesBody: "Care and craft.",
  sectionsJson: JSON.stringify([
    { heading: "Beginning", body: "It started here.", imageMediaId: 11, displayOrder: 0 },
    { heading: "Today", body: "Still brewing.", imageMediaId: null, displayOrder: 1 },
  ]),
};

describe("saveAboutContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
    vi.mocked(getMediaById).mockResolvedValue({ id: 1 } as never);
    vi.mocked(updateAboutContent).mockResolvedValue({ id: 1 } as never);
  });

  it("rejects unauthenticated admin access before any writes", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("UNAUTHORIZED"));

    await expect(saveAboutContent(null, makeFormData(validValues))).rejects.toThrow("UNAUTHORIZED");
    expect(getMediaById).not.toHaveBeenCalled();
    expect(updateAboutContent).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    const result = await saveAboutContent(null, makeFormData({ ...validValues, title: "", intro: "" }));

    expect(result?.errors?.title?.[0]).toContain("required");
    expect(result?.errors?.intro?.[0]).toContain("required");
    expect(updateAboutContent).not.toHaveBeenCalled();
  });

  it("returns a safe error for malformed sections JSON", async () => {
    const result = await saveAboutContent(null, makeFormData({ ...validValues, sectionsJson: "not-json" }));

    expect(result?.errors?.form?.[0]).toContain("could not be read");
    expect(updateAboutContent).not.toHaveBeenCalled();
  });

  it("returns a safe error when hero image is missing", async () => {
    vi.mocked(getMediaById).mockResolvedValueOnce(null);

    const result = await saveAboutContent(null, makeFormData(validValues));

    expect(result?.errors?.heroImageMediaId?.[0]).toContain("not found");
    expect(updateAboutContent).not.toHaveBeenCalled();
  });

  it("returns a safe error when a section image is missing", async () => {
    vi.mocked(getMediaById)
      .mockResolvedValueOnce({ id: 10 } as never) // hero
      .mockResolvedValueOnce(null); // section image

    const result = await saveAboutContent(null, makeFormData(validValues));

    expect(result?.errors?.form?.[0]).toContain("story section 1");
    expect(updateAboutContent).not.toHaveBeenCalled();
  });

  it("saves valid content, revalidates, and redirects", async () => {
    await expect(saveAboutContent(null, makeFormData(validValues))).rejects.toThrow(
      "REDIRECT:/admin/about?saved=1",
    );

    expect(updateAboutContent).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Our story",
        heroImageMediaId: 10,
        sections: [
          expect.objectContaining({ heading: "Beginning", imageMediaId: 11, displayOrder: 0 }),
          expect.objectContaining({ heading: "Today", imageMediaId: null, displayOrder: 1 }),
        ],
      }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/about");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/about");
    expect(redirect).toHaveBeenCalledWith("/admin/about?saved=1");
  });

  it("returns a safe generic error when the DB write fails", async () => {
    vi.mocked(updateAboutContent).mockRejectedValue(new Error("db down"));

    const result = await saveAboutContent(null, makeFormData(validValues));

    expect(result?.errors?.form?.[0]).toBe("Could not save About page content. Please try again.");
    expect(result?.errors?.form?.[0]).not.toContain("db down");
  });
});
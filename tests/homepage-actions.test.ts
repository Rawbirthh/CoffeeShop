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

vi.mock("@/models/homepage", () => ({
  getEligibleFeaturedMenuItemsByIds: vi.fn(),
  updateHomepageContent: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { saveHomepageContent } from "@/actions/homepage";
import { getMediaById } from "@/models/media";
import {
  getEligibleFeaturedMenuItemsByIds,
  updateHomepageContent,
} from "@/models/homepage";

function makeFormData(values: Record<string, string | string[]>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) {
      for (const item of value) fd.append(key, item);
    } else {
      fd.set(key, value);
    }
  }
  return fd;
}

const validValues: Record<string, string | string[]> = {
  heroHeadline: "Brewed for slow mornings",
  heroSubheadline: "Specialty coffee, fresh pastries, and a place to settle in.",
  heroImageMediaId: "3",
  primaryCtaLabel: "View menu",
  primaryCtaHref: "/menu",
  secondaryCtaLabel: "",
  secondaryCtaHref: "",
  heroVisible: "on",
  heroDisplayOrder: "0",
  announcementText: "Now serving seasonal drinks.",
  announcementLinkLabel: "See what's new",
  announcementLinkHref: "/menu",
  announcementVisible: "on",
  announcementDisplayOrder: "1",
  featuredHeading: "Featured drinks",
  featuredVisible: "on",
  featuredDisplayOrder: "2",
  featuredMenuItemIds: ["2", "5"],
  introHeading: "Made with care",
  introBody: "We source thoughtfully.",
  introImageMediaId: "4",
  introVisible: "on",
  introDisplayOrder: "3",
};

describe("saveHomepageContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
    vi.mocked(getMediaById).mockResolvedValue({ id: 1 } as never);
    vi.mocked(getEligibleFeaturedMenuItemsByIds).mockResolvedValue([{ id: 2 }, { id: 5 }] as never);
    vi.mocked(updateHomepageContent).mockResolvedValue({ id: 1 } as never);
  });

  it("rejects unauthenticated admin access before any writes", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("UNAUTHORIZED"));

    await expect(saveHomepageContent(null, makeFormData(validValues))).rejects.toThrow("UNAUTHORIZED");
    expect(getMediaById).not.toHaveBeenCalled();
    expect(updateHomepageContent).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    const result = await saveHomepageContent(
      null,
      makeFormData({ ...validValues, heroHeadline: "", primaryCtaHref: "javascript:alert(1)" }),
    );

    expect(result?.errors?.heroHeadline?.[0]).toContain("required");
    expect(result?.errors?.primaryCtaHref?.[0]).toContain("relative path");
    expect(updateHomepageContent).not.toHaveBeenCalled();
  });

  it("returns a safe error when hero image is missing", async () => {
    vi.mocked(getMediaById).mockResolvedValueOnce(null);

    const result = await saveHomepageContent(null, makeFormData(validValues));

    expect(result?.errors?.heroImageMediaId?.[0]).toContain("not found");
    expect(updateHomepageContent).not.toHaveBeenCalled();
  });

  it("returns a safe error when intro image is missing", async () => {
    vi.mocked(getMediaById)
      .mockResolvedValueOnce({ id: 3 } as never)
      .mockResolvedValueOnce(null);

    const result = await saveHomepageContent(null, makeFormData(validValues));

    expect(result?.errors?.introImageMediaId?.[0]).toContain("not found");
    expect(updateHomepageContent).not.toHaveBeenCalled();
  });

  it("rejects ineligible featured menu items", async () => {
    vi.mocked(getEligibleFeaturedMenuItemsByIds).mockResolvedValue([{ id: 2 }] as never);

    const result = await saveHomepageContent(null, makeFormData(validValues));

    expect(result?.errors?.featuredMenuItemIds?.[0]).toContain("not eligible");
    expect(updateHomepageContent).not.toHaveBeenCalled();
  });

  it("saves valid content, revalidates, and redirects", async () => {
    await expect(saveHomepageContent(null, makeFormData(validValues))).rejects.toThrow(
      "REDIRECT:/admin/homepage?saved=1",
    );

    expect(updateHomepageContent).toHaveBeenCalledWith(
      expect.objectContaining({
        heroHeadline: "Brewed for slow mornings",
        heroImageMediaId: 3,
        introImageMediaId: 4,
        featuredMenuItemIds: [2, 5],
        heroVisible: true,
      }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/homepage");
    expect(redirect).toHaveBeenCalledWith("/admin/homepage?saved=1");
  });

  it("returns a safe generic error when the DB write fails", async () => {
    vi.mocked(updateHomepageContent).mockRejectedValue(new Error("db down"));

    const result = await saveHomepageContent(null, makeFormData(validValues));

    expect(result?.errors?.form?.[0]).toBe("Could not save homepage content. Please try again.");
    expect(result?.errors?.form?.[0]).not.toContain("db down");
  });
});

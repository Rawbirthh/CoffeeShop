// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { unoptimized, ...rest } = props;
    void unoptimized;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt="" {...rest} />;
  },
}));

vi.mock("@/actions/about", () => ({
  saveAboutContent: vi.fn(),
}));

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: mockRequireAdmin,
}));

vi.mock("@/models/about", () => ({
  getOrCreateAboutContent: vi.fn(),
}));

vi.mock("@/models/media", () => ({
  listMedia: vi.fn(),
}));

import AdminAboutPage from "@/app/admin/about/page";
import { getOrCreateAboutContent } from "@/models/about";
import { listMedia } from "@/models/media";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const content = {
  id: 1,
  title: "Our story",
  intro: "We started small.",
  heroImageMediaId: null,
  missionTitle: "Mission",
  missionBody: "Serve good coffee.",
  valuesTitle: "Values",
  valuesBody: "Care and craft.",
  sections: [
    { id: 1, heading: "Beginning", body: "It started here.", imageMediaId: null, displayOrder: 0 },
  ],
};

const media = [
  {
    id: 10,
    originalFilename: "hero.png",
    storedFilename: "hero-uuid.png",
    mimeType: "image/png",
    sizeBytes: 1234,
    altText: "Hero image",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  },
];

describe("Admin about page", () => {
  it("requires admin before loading about content", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("UNAUTHORIZED"));

    await expect(AdminAboutPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("UNAUTHORIZED");
    expect(getOrCreateAboutContent).not.toHaveBeenCalled();
  });

  it("renders the about editor for an admin", async () => {
    mockRequireAdmin.mockResolvedValue({ id: 1 });
    vi.mocked(getOrCreateAboutContent).mockResolvedValue(content as never);
    vi.mocked(listMedia).mockResolvedValue(media as never);

    const ui = await AdminAboutPage({ searchParams: Promise.resolve({ saved: "1" }) });
    render(ui);

    expect(screen.getByRole("heading", { name: "About page" })).toBeTruthy();
    expect(screen.getByText("About page content saved.")).toBeTruthy();
    expect(screen.getByDisplayValue("Our story")).toBeTruthy();
    expect(screen.getByDisplayValue("Beginning")).toBeTruthy();
  });
});
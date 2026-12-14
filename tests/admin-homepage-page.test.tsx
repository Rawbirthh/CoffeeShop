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

vi.mock("@/actions/homepage", () => ({
  saveHomepageContent: vi.fn(),
}));

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: mockRequireAdmin,
}));

vi.mock("@/models/homepage", () => ({
  getOrCreateHomepageContent: vi.fn(),
  listEligibleFeaturedMenuItems: vi.fn(),
}));

vi.mock("@/models/media", () => ({
  listMedia: vi.fn(),
}));

import AdminHomepagePage from "@/app/admin/homepage/page";
import { HomepageForm } from "@/components/admin/homepage-form";
import { getOrCreateHomepageContent, listEligibleFeaturedMenuItems } from "@/models/homepage";
import { listMedia } from "@/models/media";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const content = {
  id: 1,
  heroHeadline: "Brewed for slow mornings",
  heroSubheadline: "Specialty coffee and a place to settle in.",
  heroImageMediaId: null,
  primaryCtaLabel: "View menu",
  primaryCtaHref: "/menu",
  secondaryCtaLabel: "",
  secondaryCtaHref: "",
  heroVisible: true,
  heroDisplayOrder: 0,
  announcementText: "Now serving seasonal drinks.",
  announcementLinkLabel: "See what's new",
  announcementLinkHref: "/menu",
  announcementVisible: true,
  announcementDisplayOrder: 1,
  featuredHeading: "Featured drinks",
  featuredVisible: true,
  featuredDisplayOrder: 2,
  introHeading: "Made with care",
  introBody: "We source thoughtfully.",
  introImageMediaId: null,
  introVisible: true,
  introDisplayOrder: 3,
  featuredItems: [{ id: 1, menuItemId: 2, displayOrder: 0 }],
};

const media = [
  {
    id: 1,
    originalFilename: "hero.png",
    storedFilename: "hero-uuid.png",
    mimeType: "image/png",
    sizeBytes: 1234,
    altText: "Hero image",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  },
];

const eligibleItems = [
  {
    id: 2,
    name: "Latte",
    shortDescription: "Smooth and creamy",
    price: "4.50",
    currency: "USD",
    isAvailable: true,
    category: { name: "Coffee" },
    imageMedia: null,
  },
];

describe("Admin homepage page", () => {
  it("requires admin before loading homepage content", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("UNAUTHORIZED"));

    await expect(AdminHomepagePage({ searchParams: Promise.resolve({}) })).rejects.toThrow("UNAUTHORIZED");
    expect(getOrCreateHomepageContent).not.toHaveBeenCalled();
  });

  it("renders the homepage editor for an admin", async () => {
    mockRequireAdmin.mockResolvedValue({ id: 1 });
    vi.mocked(getOrCreateHomepageContent).mockResolvedValue(content as never);
    vi.mocked(listMedia).mockResolvedValue(media as never);
    vi.mocked(listEligibleFeaturedMenuItems).mockResolvedValue(eligibleItems as never);

    const ui = await AdminHomepagePage({ searchParams: Promise.resolve({ saved: "1" }) });
    render(ui);

    expect(screen.getByRole("heading", { name: "Homepage" })).toBeTruthy();
    expect(screen.getByText("Homepage content saved.")).toBeTruthy();
    expect(screen.getByDisplayValue("Brewed for slow mornings")).toBeTruthy();
    expect(screen.getByText("Latte")).toBeTruthy();
  });
});

describe("HomepageForm", () => {
  it("renders section fields, visibility controls, and featured item choices", () => {
    render(<HomepageForm content={content} media={media} eligibleItems={eligibleItems} />);

    expect(screen.getByLabelText("Headline")).toBeTruthy();
    expect(screen.getByLabelText("Supporting text")).toBeTruthy();
    expect(screen.getByLabelText("Primary button label")).toBeTruthy();
    expect(screen.getByLabelText("Primary button link")).toBeTruthy();
    expect(screen.getByLabelText("Announcement text")).toBeTruthy();
    expect(screen.getByLabelText("Intro heading")).toBeTruthy();
    expect(screen.getByLabelText("Hero display order")).toBeTruthy();
    expect(screen.getByLabelText("Show hero section")).toBeTruthy();
    expect(screen.getByLabelText("Show announcement section")).toBeTruthy();
    expect(screen.getByLabelText("Show featured items section")).toBeTruthy();
    expect(screen.getByLabelText("Show intro section")).toBeTruthy();
    expect(screen.getByLabelText("Feature Latte")).toBeTruthy();
    expect(screen.getByText("Current public preview (summary)")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save homepage" })).toBeTruthy();
  });
});

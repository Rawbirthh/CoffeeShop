// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { unoptimized, ...rest } = props;
    void unoptimized;
    return <img alt="" {...rest} />;
  },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: mockRequireAdmin,
}));

vi.mock("@/models/announcement", () => ({
  listAnnouncements: vi.fn(),
  getAnnouncementById: vi.fn(),
}));

vi.mock("@/models/media", () => ({
  listMedia: vi.fn(),
}));

vi.mock("@/actions/announcement", () => ({
  saveAnnouncement: vi.fn(),
  toggleAnnouncementVisible: vi.fn(),
  reorderAnnouncement: vi.fn(),
  removeAnnouncement: vi.fn(),
}));

import { AnnouncementForm } from "@/components/admin/announcement-form";
import AdminAnnouncementsPage from "@/app/admin/announcements/page";
import { getAnnouncementById, listAnnouncements } from "@/models/announcement";
import { listMedia } from "@/models/media";

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAdmin.mockResolvedValue({ id: 1 });
  vi.mocked(listMedia).mockResolvedValue([]);
  vi.mocked(getAnnouncementById).mockResolvedValue(null);
});

const media = [
  {
    id: 1,
    originalFilename: "event.jpg",
    storedFilename: "event-uuid.jpg",
    mimeType: "image/jpeg",
    sizeBytes: 1234,
    altText: "Event photo",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  },
];

const announcement = {
  id: 5,
  title: "Live Music Night",
  description: "Acoustic sets and seasonal drinks.",
  eventDateText: "Friday, 7:00 PM",
  imageMediaId: 1,
  ctaLabel: "See menu",
  ctaHref: "/menu",
  isVisible: true,
  displayOrder: 2,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("AnnouncementForm", () => {
  it("renders create form fields", () => {
    render(<AnnouncementForm media={media} />);

    expect(screen.getByLabelText("Title")).toBeTruthy();
    expect(screen.getByLabelText("Description")).toBeTruthy();
    expect(screen.getByLabelText("Date/time text (optional)")).toBeTruthy();
    expect(screen.getByLabelText("Button label (optional)")).toBeTruthy();
    expect(screen.getByLabelText("Button link (optional)")).toBeTruthy();
    expect(screen.getByLabelText("Display order")).toBeTruthy();
    expect(screen.getByLabelText("Visibility")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add announcement" })).toBeTruthy();
  });

  it("renders existing announcement values and selected image", () => {
    render(<AnnouncementForm announcement={announcement} media={media} />);

    expect(screen.getByDisplayValue("Live Music Night")).toBeTruthy();
    expect(screen.getByDisplayValue("Acoustic sets and seasonal drinks.")).toBeTruthy();
    expect(screen.getByDisplayValue("Friday, 7:00 PM")).toBeTruthy();
    expect(screen.getByDisplayValue("See menu")).toBeTruthy();
    expect(screen.getByDisplayValue("/menu")).toBeTruthy();
    expect(screen.getByDisplayValue("2")).toBeTruthy();
    expect(screen.getByText("event.jpg")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save announcement" })).toBeTruthy();
  });
});

describe("AdminAnnouncementsPage", () => {
  it("denies access when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("REDIRECT:/login"));

    await expect(AdminAnnouncementsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "REDIRECT:/login",
    );
  });

  it("renders empty state with new announcement form", async () => {
    vi.mocked(listAnnouncements).mockResolvedValue([]);
    const ui = await AdminAnnouncementsPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByRole("heading", { name: "New announcement" })).toBeTruthy();
    expect(screen.getByText("No announcements yet.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add announcement" })).toBeTruthy();
  });

  it("renders announcement rows and actions", async () => {
    vi.mocked(listAnnouncements).mockResolvedValue([announcement]);
    vi.mocked(listMedia).mockResolvedValue(media);

    const ui = await AdminAnnouncementsPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Live Music Night")).toBeTruthy();
    expect(screen.getByText("Acoustic sets and seasonal drinks.")).toBeTruthy();
    expect(screen.getByText("Friday, 7:00 PM")).toBeTruthy();
    expect(screen.getByText("Visible")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe("/admin/announcements?edit=5");
    expect(screen.getByRole("button", { name: "Hide" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Remove" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Move announcement 5 up" })).toBeTruthy();
  });

  it("shows edit form when edit param is selected", async () => {
    vi.mocked(listAnnouncements).mockResolvedValue([announcement]);
    vi.mocked(listMedia).mockResolvedValue(media);
    vi.mocked(getAnnouncementById).mockResolvedValue(announcement);

    const ui = await AdminAnnouncementsPage({ searchParams: Promise.resolve({ edit: "5" }) });
    render(ui);

    expect(screen.getByRole("heading", { name: "Edit announcement" })).toBeTruthy();
    expect(screen.getByDisplayValue("Acoustic sets and seasonal drinks.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "New announcement" }).getAttribute("href")).toBe("/admin/announcements");
  });
});

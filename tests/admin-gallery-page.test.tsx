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

vi.mock("@/models/gallery", () => ({
  listGalleryEntries: vi.fn(),
  getGalleryEntryById: vi.fn(),
}));

vi.mock("@/models/media", () => ({
  listMedia: vi.fn(),
}));

vi.mock("@/actions/gallery", () => ({
  saveGalleryEntry: vi.fn(),
  toggleGalleryEntryVisible: vi.fn(),
  reorderGalleryEntry: vi.fn(),
  removeGalleryEntry: vi.fn(),
}));

import { GalleryForm } from "@/components/admin/gallery-form";
import AdminGalleryPage from "@/app/admin/gallery/page";
import { getGalleryEntryById, listGalleryEntries } from "@/models/gallery";
import { listMedia } from "@/models/media";

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAdmin.mockResolvedValue({ id: 1 });
  vi.mocked(listMedia).mockResolvedValue([]);
  vi.mocked(getGalleryEntryById).mockResolvedValue(null);
});

const media = [
  {
    id: 1,
    originalFilename: "coffee.jpg",
    storedFilename: "coffee-uuid.jpg",
    mimeType: "image/jpeg",
    sizeBytes: 1234,
    altText: "Coffee",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  },
];

const entry = {
  id: 5,
  imageMediaId: 1,
  caption: "Morning bar",
  altText: "Barista at the counter",
  isVisible: true,
  displayOrder: 2,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("GalleryForm", () => {
  it("renders create form fields", () => {
    render(<GalleryForm media={media} />);

    expect(screen.getByLabelText("Alt text")).toBeTruthy();
    expect(screen.getByLabelText("Caption")).toBeTruthy();
    expect(screen.getByLabelText("Display order")).toBeTruthy();
    expect(screen.getByLabelText("Visibility")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add gallery entry" })).toBeTruthy();
  });

  it("renders existing entry values and selected image", () => {
    render(<GalleryForm entry={entry} media={media} />);

    expect(screen.getByDisplayValue("Barista at the counter")).toBeTruthy();
    expect(screen.getByDisplayValue("Morning bar")).toBeTruthy();
    expect(screen.getByDisplayValue("2")).toBeTruthy();
    expect(screen.getByText("coffee.jpg")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save gallery entry" })).toBeTruthy();
  });
});

describe("AdminGalleryPage", () => {
  it("denies access when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("REDIRECT:/login"));

    await expect(AdminGalleryPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "REDIRECT:/login",
    );
  });

  it("renders empty state with new gallery form", async () => {
    vi.mocked(listGalleryEntries).mockResolvedValue([]);
    const ui = await AdminGalleryPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByRole("heading", { name: "New gallery entry" })).toBeTruthy();
    expect(screen.getByText("No gallery entries yet.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add gallery entry" })).toBeTruthy();
  });

  it("renders gallery rows and actions", async () => {
    vi.mocked(listGalleryEntries).mockResolvedValue([entry]);
    vi.mocked(listMedia).mockResolvedValue(media);

    const ui = await AdminGalleryPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Morning bar")).toBeTruthy();
    expect(screen.getByText(/Barista at the counter/)).toBeTruthy();
    expect(screen.getByText("Visible")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe("/admin/gallery?edit=5");
    expect(screen.getByRole("button", { name: "Hide" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Remove" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Move gallery entry 5 up" })).toBeTruthy();
  });

  it("shows edit form when edit param is selected", async () => {
    vi.mocked(listGalleryEntries).mockResolvedValue([entry]);
    vi.mocked(listMedia).mockResolvedValue(media);
    vi.mocked(getGalleryEntryById).mockResolvedValue(entry);

    const ui = await AdminGalleryPage({ searchParams: Promise.resolve({ edit: "5" }) });
    render(ui);

    expect(screen.getByRole("heading", { name: "Edit gallery entry" })).toBeTruthy();
    expect(screen.getByDisplayValue("Barista at the counter")).toBeTruthy();
    expect(screen.getByRole("link", { name: "New entry" }).getAttribute("href")).toBe("/admin/gallery");
  });
});

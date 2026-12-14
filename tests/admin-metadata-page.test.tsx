// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ requireAdmin: mockRequireAdmin }));
vi.mock("@/models/page-metadata", () => ({ getPageMetadataForAdmin: vi.fn() }));
vi.mock("@/models/media", () => ({ listMedia: vi.fn() }));
vi.mock("@/actions/page-metadata", () => ({ savePageMetadataAction: vi.fn() }));
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { unoptimized, fill, priority, ...rest } = props;
    void unoptimized;
    void fill;
    void priority;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt="" {...rest} />;
  },
}));

import AdminMetadataPage from "@/app/admin/metadata/page";
import { getPageMetadataForAdmin } from "@/models/page-metadata";
import { listMedia } from "@/models/media";

describe("Admin metadata page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("renders default and per-page metadata sections for admin", async () => {
    vi.mocked(getPageMetadataForAdmin).mockResolvedValue({
      defaultMetaTitle: "CoffeeShop",
      defaultMetaDescription: "Default desc",
      defaultShareImageMediaId: null,
      defaultShareImage: null,
      pages: [
        { pageKey: "home", title: "", description: "", socialImageMediaId: null, socialImage: null },
        { pageKey: "menu", title: "Menu", description: "", socialImageMediaId: null, socialImage: null },
        { pageKey: "about", title: "", description: "", socialImageMediaId: null, socialImage: null },
        { pageKey: "gallery", title: "", description: "", socialImageMediaId: null, socialImage: null },
        { pageKey: "contact", title: "", description: "", socialImageMediaId: null, socialImage: null },
      ],
    });
    vi.mocked(listMedia).mockResolvedValue([]);

    const ui = await AdminMetadataPage();
    render(ui);

    expect(mockRequireAdmin).toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Page metadata" })).toBeTruthy();
    expect(screen.getByText("Default metadata")).toBeTruthy();
    expect(screen.getByText("Home page")).toBeTruthy();
    expect(screen.getByText("Menu page")).toBeTruthy();
    expect(screen.getByText("About page")).toBeTruthy();
    expect(screen.getByText("Gallery page")).toBeTruthy();
    expect(screen.getByText("Contact page")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save metadata" })).toBeTruthy();
  });

  it("does not render form when admin check fails", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(AdminMetadataPage()).rejects.toThrow("unauthorized");
    expect(getPageMetadataForAdmin).not.toHaveBeenCalled();
  });
});

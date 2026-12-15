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

vi.mock("@/models/category", () => ({
  listCategories: vi.fn(),
}));

vi.mock("@/models/media", () => ({
  listMedia: vi.fn(),
}));

vi.mock("@/models/menu-item", () => ({
  listMenuItems: vi.fn(),
  getMenuItemById: vi.fn(),
}));

vi.mock("@/actions/menu-item", () => ({
  saveMenuItem: vi.fn(),
  toggleMenuItemVisibility: vi.fn(),
  toggleMenuItemAvailability: vi.fn(),
  toggleMenuItemFeatured: vi.fn(),
  archiveMenuItem: vi.fn(),
  unarchiveMenuItem: vi.fn(),
  reorderMenuItem: vi.fn(),
}));

import AdminMenuItemsPage from "@/app/admin/menu-items/page";
import { listCategories } from "@/models/category";
import { listMedia } from "@/models/media";
import { getMenuItemById, listMenuItems } from "@/models/menu-item";
import { MenuItemForm } from "@/components/admin/menu-item-form";

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAdmin.mockResolvedValue({ id: 1 });
  vi.mocked(listCategories).mockResolvedValue([]);
  vi.mocked(listMedia).mockResolvedValue([]);
  vi.mocked(getMenuItemById).mockResolvedValue(null);
});

const category = {
  id: 2,
  name: "Coffee",
  slug: "coffee",
  description: "",
  imageMediaId: null,
  isActive: true,
  displayOrder: 0,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

const item = {
  id: 10,
  name: "Cappuccino",
  slug: "cappuccino",
  shortDescription: "Espresso with milk foam",
  longDescription: "Classic cup.",
  price: { toString: () => "4.50" },
  currency: "USD",
  categoryId: 2,
  imageMediaId: null,
  isVisible: true,
  isAvailable: true,
  isFeatured: false,
  isSeasonalSpecial: false,
  highlightLabel: "",
  isArchived: false,
  displayOrder: 1,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("MenuItemForm", () => {
  it("renders create form fields", () => {
    render(<MenuItemForm categories={[category]} media={[]} />);

    expect(screen.getByLabelText("Name")).toBeTruthy();
    expect(screen.getByLabelText("Slug")).toBeTruthy();
    expect(screen.getByLabelText("Category")).toBeTruthy();
    expect(screen.getByLabelText("Price")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create menu item" })).toBeTruthy();
  });

  it("renders existing item values", () => {
    render(
      <MenuItemForm
        item={{
          ...item,
          price: "4.50",
          isSeasonalSpecial: true,
          highlightLabel: "Seasonal",
        }}
        categories={[category]}
        media={[]}
      />,
    );

    expect(screen.getByDisplayValue("Cappuccino")).toBeTruthy();
    expect(screen.getByDisplayValue("cappuccino")).toBeTruthy();
    expect(screen.getByDisplayValue("4.50")).toBeTruthy();
    expect(screen.getByDisplayValue("Seasonal")).toBeTruthy();
    expect(screen.getByLabelText("Seasonal / special highlight")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save menu item" })).toBeTruthy();
  });
});

describe("AdminMenuItemsPage", () => {
  it("renders empty state", async () => {
    vi.mocked(listMenuItems).mockResolvedValue([]);

    const ui = await AdminMenuItemsPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByRole("heading", { name: "New menu item" })).toBeTruthy();
    expect(screen.getByText("No menu items found.")).toBeTruthy();
  });

  it("renders rows and selected edit item", async () => {
    vi.mocked(listMenuItems).mockResolvedValue([item as never]);
    vi.mocked(listCategories).mockResolvedValue([category]);
    vi.mocked(getMenuItemById).mockResolvedValue(item as never);

    const ui = await AdminMenuItemsPage({ searchParams: Promise.resolve({ edit: "10" }) });
    render(ui);

    expect(screen.getByRole("heading", { name: "Edit menu item" })).toBeTruthy();
    expect(screen.getAllByText("Cappuccino").length).toBeGreaterThan(0);
    expect(screen.getAllByText("USD 4.50").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Editing" })).toBeTruthy();
  });

  it("shows a special badge for highlighted menu items", async () => {
    vi.mocked(listMenuItems).mockResolvedValue([
      { ...item, isSeasonalSpecial: true, highlightLabel: "Barista pick" } as never,
    ]);
    vi.mocked(listCategories).mockResolvedValue([category]);

    const ui = await AdminMenuItemsPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Barista pick")).toBeTruthy();
  });

  it("denies access when requireAdmin fails", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(AdminMenuItemsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("unauthorized");
  });
});

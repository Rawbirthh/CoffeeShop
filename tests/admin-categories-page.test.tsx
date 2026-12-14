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
  getCategoryById: vi.fn(),
}));

vi.mock("@/models/media", () => ({
  listMedia: vi.fn(),
}));

vi.mock("@/actions/category", () => ({
  saveCategory: vi.fn(),
  toggleCategoryActive: vi.fn(),
  reorderCategory: vi.fn(),
}));

import { CategoryForm } from "@/components/admin/category-form";
import AdminCategoriesPage from "@/app/admin/categories/page";
import { listCategories, getCategoryById } from "@/models/category";
import { listMedia } from "@/models/media";

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAdmin.mockResolvedValue({ id: 1 });
  vi.mocked(listMedia).mockResolvedValue([]);
  vi.mocked(getCategoryById).mockResolvedValue(null);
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

const category = {
  id: 5,
  name: "Hot Drinks",
  slug: "hot-drinks",
  description: "Warm and cozy",
  imageMediaId: 1,
  isActive: true,
  displayOrder: 2,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("CategoryForm", () => {
  it("renders create form fields", () => {
    render(<CategoryForm media={media} />);

    expect(screen.getByLabelText("Name")).toBeTruthy();
    expect(screen.getByLabelText("Slug")).toBeTruthy();
    expect(screen.getByLabelText("Description")).toBeTruthy();
    expect(screen.getByLabelText("Display order")).toBeTruthy();
    expect(screen.getByLabelText("Visibility")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create category" })).toBeTruthy();
  });

  it("renders existing category values and selected image", () => {
    render(<CategoryForm category={category} media={media} />);

    expect(screen.getByDisplayValue("Hot Drinks")).toBeTruthy();
    expect(screen.getByDisplayValue("hot-drinks")).toBeTruthy();
    expect(screen.getByDisplayValue("Warm and cozy")).toBeTruthy();
    expect(screen.getByDisplayValue("2")).toBeTruthy();
    expect(screen.getByText("coffee.jpg")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save category" })).toBeTruthy();
  });
});

describe("AdminCategoriesPage", () => {
  it("renders empty state with new category form", async () => {
    vi.mocked(listCategories).mockResolvedValue([]);
    const ui = await AdminCategoriesPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByRole("heading", { name: "New category" })).toBeTruthy();
    expect(screen.getByText("No categories found.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create category" })).toBeTruthy();
  });

  it("renders category rows and actions", async () => {
    vi.mocked(listCategories).mockResolvedValue([category]);
    const ui = await AdminCategoriesPage({ searchParams: Promise.resolve({ q: "hot" }) });
    render(ui);

    expect(screen.getByText("Hot Drinks")).toBeTruthy();
    expect(screen.getByText("hot-drinks")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe(
      "/admin/categories?edit=5&q=hot",
    );
    expect(screen.getByRole("button", { name: "Deactivate" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Move Hot Drinks up" })).toBeTruthy();
  });

  it("shows edit form when edit param is selected", async () => {
    vi.mocked(listCategories).mockResolvedValue([category]);
    vi.mocked(getCategoryById).mockResolvedValue(category);

    const ui = await AdminCategoriesPage({ searchParams: Promise.resolve({ edit: "5" }) });
    render(ui);

    expect(screen.getByRole("heading", { name: "Edit category" })).toBeTruthy();
    expect(screen.getByDisplayValue("Hot Drinks")).toBeTruthy();
    expect(screen.getByRole("link", { name: "New category" }).getAttribute("href")).toBe("/admin/categories");
  });
});

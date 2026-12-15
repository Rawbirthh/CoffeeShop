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

vi.mock("@/models/testimonial", () => ({
  listTestimonials: vi.fn(),
  getTestimonialById: vi.fn(),
}));

vi.mock("@/models/media", () => ({
  listMedia: vi.fn(),
}));

vi.mock("@/actions/testimonial", () => ({
  saveTestimonial: vi.fn(),
  toggleTestimonialVisible: vi.fn(),
  reorderTestimonial: vi.fn(),
  removeTestimonial: vi.fn(),
}));

import { TestimonialForm } from "@/components/admin/testimonial-form";
import AdminTestimonialsPage from "@/app/admin/testimonials/page";
import { getTestimonialById, listTestimonials } from "@/models/testimonial";
import { listMedia } from "@/models/media";

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAdmin.mockResolvedValue({ id: 1 });
  vi.mocked(listMedia).mockResolvedValue([]);
  vi.mocked(getTestimonialById).mockResolvedValue(null);
});

const media = [
  {
    id: 1,
    originalFilename: "guest.jpg",
    storedFilename: "guest-uuid.jpg",
    mimeType: "image/jpeg",
    sizeBytes: 1234,
    altText: "Guest photo",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  },
];

const testimonial = {
  id: 5,
  name: "Alex M.",
  quote: "Best latte in town.",
  roleLabel: "Regular customer",
  imageMediaId: 1,
  isVisible: true,
  displayOrder: 2,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("TestimonialForm", () => {
  it("renders create form fields", () => {
    render(<TestimonialForm media={media} />);

    expect(screen.getByLabelText("Customer name")).toBeTruthy();
    expect(screen.getByLabelText("Quote")).toBeTruthy();
    expect(screen.getByLabelText("Role/context (optional)")).toBeTruthy();
    expect(screen.getByLabelText("Display order")).toBeTruthy();
    expect(screen.getByLabelText("Visibility")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add testimonial" })).toBeTruthy();
  });

  it("renders existing testimonial values and selected image", () => {
    render(<TestimonialForm testimonial={testimonial} media={media} />);

    expect(screen.getByDisplayValue("Alex M.")).toBeTruthy();
    expect(screen.getByDisplayValue("Best latte in town.")).toBeTruthy();
    expect(screen.getByDisplayValue("Regular customer")).toBeTruthy();
    expect(screen.getByDisplayValue("2")).toBeTruthy();
    expect(screen.getByText("guest.jpg")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save testimonial" })).toBeTruthy();
  });
});

describe("AdminTestimonialsPage", () => {
  it("denies access when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("REDIRECT:/login"));

    await expect(AdminTestimonialsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "REDIRECT:/login",
    );
  });

  it("renders empty state with new testimonial form", async () => {
    vi.mocked(listTestimonials).mockResolvedValue([]);
    const ui = await AdminTestimonialsPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByRole("heading", { name: "New testimonial" })).toBeTruthy();
    expect(screen.getByText("No testimonials yet.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add testimonial" })).toBeTruthy();
  });

  it("renders testimonial rows and actions", async () => {
    vi.mocked(listTestimonials).mockResolvedValue([testimonial]);
    vi.mocked(listMedia).mockResolvedValue(media);

    const ui = await AdminTestimonialsPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Alex M.")).toBeTruthy();
    expect(screen.getByText(/Best latte in town\./)).toBeTruthy();
    expect(screen.getByText("Visible")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe("/admin/testimonials?edit=5");
    expect(screen.getByRole("button", { name: "Hide" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Remove" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Move testimonial 5 up" })).toBeTruthy();
  });

  it("shows edit form when edit param is selected", async () => {
    vi.mocked(listTestimonials).mockResolvedValue([testimonial]);
    vi.mocked(listMedia).mockResolvedValue(media);
    vi.mocked(getTestimonialById).mockResolvedValue(testimonial);

    const ui = await AdminTestimonialsPage({ searchParams: Promise.resolve({ edit: "5" }) });
    render(ui);

    expect(screen.getByRole("heading", { name: "Edit testimonial" })).toBeTruthy();
    expect(screen.getByDisplayValue("Best latte in town.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "New testimonial" }).getAttribute("href")).toBe("/admin/testimonials");
  });
});

// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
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

vi.mock("@/models/faq", () => ({
  listFaqEntries: vi.fn(),
  getFaqEntryById: vi.fn(),
}));

vi.mock("@/actions/faq", () => ({
  saveFaqEntry: vi.fn(),
  toggleFaqEntryVisible: vi.fn(),
  reorderFaqEntry: vi.fn(),
  removeFaqEntry: vi.fn(),
}));

import AdminFaqPage from "@/app/admin/faq/page";
import { FaqForm } from "@/components/admin/faq-form";
import { getFaqEntryById, listFaqEntries } from "@/models/faq";

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAdmin.mockResolvedValue({ id: 1 });
  vi.mocked(listFaqEntries).mockResolvedValue([]);
  vi.mocked(getFaqEntryById).mockResolvedValue(null);
});

const entry = {
  id: 3,
  question: "Do you offer oat milk?",
  answer: "Yes, we do.",
  isVisible: true,
  displayOrder: 1,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("FaqForm", () => {
  it("renders create form fields", () => {
    render(<FaqForm />);

    expect(screen.getByLabelText("Question")).toBeTruthy();
    expect(screen.getByLabelText("Answer")).toBeTruthy();
    expect(screen.getByLabelText("Display order")).toBeTruthy();
    expect(screen.getByLabelText("Visible on public FAQ page")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create FAQ" })).toBeTruthy();
  });

  it("renders existing values when editing", () => {
    render(<FaqForm faqEntry={entry} />);

    expect(screen.getByDisplayValue("Do you offer oat milk?")).toBeTruthy();
    expect(screen.getByDisplayValue("Yes, we do.")).toBeTruthy();
    expect(screen.getByDisplayValue("1")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save FAQ" })).toBeTruthy();
  });
});

describe("AdminFaqPage", () => {
  it("denies access when admin guard rejects", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("REDIRECT:/login"));

    await expect(AdminFaqPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("REDIRECT:/login");
  });

  it("renders list and selected edit entry", async () => {
    vi.mocked(listFaqEntries).mockResolvedValue([entry]);
    vi.mocked(getFaqEntryById).mockResolvedValue(entry);

    const ui = await AdminFaqPage({ searchParams: Promise.resolve({ edit: "3" }) });
    render(ui);

    expect(mockRequireAdmin).toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "FAQ" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Edit FAQ" })).toBeTruthy();
    expect(screen.getAllByText("Do you offer oat milk?").length).toBeGreaterThan(0);
    expect(screen.getByText("Visible")).toBeTruthy();
  });
});

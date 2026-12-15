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

vi.mock("@/models/contact-message", () => ({
  listContactMessages: vi.fn(),
  countContactMessages: vi.fn(),
  getContactMessageById: vi.fn(),
}));

vi.mock("@/actions/contact-message", () => ({
  markContactMessageRead: vi.fn(),
  markContactMessageUnread: vi.fn(),
  archiveContactMessage: vi.fn(),
  unarchiveContactMessage: vi.fn(),
}));

import AdminMessagesPage from "@/app/admin/messages/page";
import { countContactMessages, listContactMessages } from "@/models/contact-message";

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAdmin.mockResolvedValue({ id: 1 });
  vi.mocked(listContactMessages).mockResolvedValue([]);
  vi.mocked(countContactMessages).mockResolvedValue(0);
});

describe("Admin messages page", () => {
  it("renders inbox messages and links to detail view", async () => {
    vi.mocked(listContactMessages).mockResolvedValue([
      {
        id: 12,
        name: "Jane Coffee",
        email: "jane@example.com",
        subject: "Catering question",
        isRead: false,
        isArchived: false,
        createdAt: new Date("2026-12-15T10:00:00Z"),
      },
    ] as never);
    vi.mocked(countContactMessages).mockResolvedValue(1);

    const ui = await AdminMessagesPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(mockRequireAdmin).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Messages" })).toBeTruthy();
    expect(screen.getByText("Jane Coffee")).toBeTruthy();
    expect(screen.getByText("Catering question")).toBeTruthy();
    expect(screen.getByText("Unread")).toBeTruthy();

    const link = screen.getByRole("link", { name: /Jane Coffee/ });
    expect(link.getAttribute("href")).toBe("/admin/messages/12");
  });

  it("shows an empty state when there are no messages", async () => {
    const ui = await AdminMessagesPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("No messages yet.")).toBeTruthy();
  });

  it("shows archived view state when requested", async () => {
    const ui = await AdminMessagesPage({ searchParams: Promise.resolve({ view: "archived" }) });
    render(ui);

    expect(screen.getByRole("heading", { name: "Archived messages" })).toBeTruthy();
    expect(screen.getByText("No archived messages.")).toBeTruthy();
  });
});

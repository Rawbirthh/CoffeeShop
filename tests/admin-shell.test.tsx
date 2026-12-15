// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  usePathname: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: mocks.usePathname,
}));

import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { AdminNav } from "@/components/admin/admin-nav";

beforeEach(() => {
  mocks.usePathname.mockReturnValue("/admin");
});

afterEach(() => {
  cleanup();
});

describe("AdminNav", () => {
  it("renders the Dashboard link and workspace label", () => {
    render(<AdminNav />);

    expect(screen.getByText("Workspace")).toBeTruthy();
    const dashboardLink = screen.getByRole("link", { name: "Dashboard" });
    expect(dashboardLink.getAttribute("href")).toBe("/admin");
  });

  it("shows coming-soon sections as labels, not links", () => {
    render(<AdminNav />);

    const comingSoon: string[] = [];

    for (const label of comingSoon) {
      expect(screen.getByText(label)).toBeTruthy();
      expect(screen.queryByRole("link", { name: label })).toBeNull();
    }

    // Each coming-soon item shows a Soon marker.
    expect(screen.queryAllByText("Soon")).toHaveLength(comingSoon.length);
  });

  it("shows ready content sections as real links", () => {
    render(<AdminNav />);

    expect(screen.getByRole("link", { name: "Media" }).getAttribute("href")).toBe("/admin/media");
    expect(screen.getByRole("link", { name: "Site settings" }).getAttribute("href")).toBe(
      "/admin/settings",
    );
    expect(screen.getByRole("link", { name: "About page" }).getAttribute("href")).toBe(
      "/admin/about",
    );
    expect(screen.getByRole("link", { name: "Menu categories" }).getAttribute("href")).toBe(
      "/admin/categories",
    );
    expect(screen.getByRole("link", { name: "Menu items" }).getAttribute("href")).toBe(
      "/admin/menu-items",
    );
    expect(screen.getByRole("link", { name: "Homepage" }).getAttribute("href")).toBe(
      "/admin/homepage",
    );
    expect(screen.getByRole("link", { name: "Gallery" }).getAttribute("href")).toBe(
      "/admin/gallery",
    );
    expect(screen.getByRole("link", { name: "Contact details" }).getAttribute("href")).toBe(
      "/admin/contact",
    );
    expect(screen.getByRole("link", { name: "Messages" }).getAttribute("href")).toBe(
      "/admin/messages",
    );
  });

  it("marks the current dashboard route as active", () => {
    render(<AdminNav />);

    expect(screen.getByRole("link", { name: "Dashboard" }).getAttribute("aria-current")).toBe("page");
  });

  it("does not mark Dashboard active on another admin path", () => {
    mocks.usePathname.mockReturnValue("/admin/other");
    render(<AdminNav />);

    expect(screen.getByRole("link", { name: "Dashboard" }).getAttribute("aria-current")).toBeNull();
  });

  it("toggles the mobile menu with accessible state and Escape closes it", async () => {
    const user = userEvent.setup();
    render(<AdminNav />);

    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-controls")).toBe("admin-mobile-nav");

    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Close menu" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("navigation", { name: "Admin sections" })).toBeTruthy();

    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
  });
});

describe("AdminDashboard", () => {
  it("renders the dashboard overview and safe quick links", () => {
    render(<AdminDashboard />);

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "View public site" }).getAttribute("href")).toBe("/");
    expect(screen.getByText("Administrator access")).toBeTruthy();
    expect(screen.getByText("Content tools are next")).toBeTruthy();
  });

  it("does not expose sensitive auth/session values", () => {
    const { container } = render(<AdminDashboard />);
    const text = container.textContent ?? "";

    for (const forbidden of ["passwordHash", "JWT_SECRET", "sessionId", "coffeeshop_session"]) {
      expect(text).not.toContain(forbidden);
    }
  });
});

describe("Admin shell source (layout)", () => {
  it("keeps logout available and keeps the layout as a shell (no auth guard)", () => {
    const layout = readFileSync(join(process.cwd(), "app", "admin", "layout.tsx"), "utf8");

    expect(layout).toContain("Log out");
    expect(layout).toContain("action={logout}");
    // The layout is a shell only; auth happens in pages/actions, not here.
    expect(layout).not.toContain("await requireAdmin(");
    expect(layout).not.toContain("getCurrentAdmin");
  });
});

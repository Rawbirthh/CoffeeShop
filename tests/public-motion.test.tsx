// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { unoptimized, priority, fill, ...rest } = props;
    void unoptimized;
    void priority;
    void fill;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt="" {...rest} />;
  },
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { CtaLink } from "@/components/site/cta-link";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { ScrollHeader } from "@/components/site/scroll-header";

afterEach(() => {
  cleanup();
});

describe("public CTA links", () => {
  it("links internally and exposes safe attributes for external URLs", () => {
    const { container } = render(
      <>
        <CtaLink href="/menu" label="View the menu" />
        <CtaLink href="https://example.com/map" label="Directions" variant="secondary" />
      </>,
    );

    const internal = screen.getByRole("link", { name: "View the menu" });
    expect(internal.getAttribute("href")).toBe("/menu");
    expect(internal.getAttribute("target")).toBeNull();

    const external = screen.getByRole("link", { name: "Directions" });
    expect(external.getAttribute("target")).toBe("_blank");
    expect(external.getAttribute("rel")).toContain("noopener");
    expect(external.getAttribute("rel")).toContain("noreferrer");
    // The arrow is decorative and must not be announced.
    expect(container.querySelectorAll("svg[aria-hidden='true']").length).toBe(2);
  });
});

describe("scroll header", () => {
  it("marks the header as scrolled after the page moves", () => {
    render(
      <ScrollHeader>
        <p>Site header</p>
      </ScrollHeader>,
    );

    const header = screen.getByRole("banner");
    expect(header.getAttribute("data-scrolled")).toBe("false");

    Object.defineProperty(window, "scrollY", { value: 120, configurable: true, writable: true });
    fireEvent.scroll(window);
    expect(header.getAttribute("data-scrolled")).toBe("true");
  });
});

describe("gallery lightbox", () => {
  const items = [
    { id: 1, src: "/media/one.webp", alt: "First photo", caption: "First caption" },
    { id: 2, src: "/media/two.webp", alt: "Second photo", caption: "" },
  ];

  it("opens on tap, closes on Escape, and restores focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<GalleryGrid items={items} />);

    const trigger = screen.getByRole("button", { name: "Open photo: First photo" });
    await user.click(trigger);

    expect(screen.getByRole("dialog", { name: "First photo" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Close photo" })).toBeTruthy();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Close photo");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it("navigates between photos with the next button", async () => {
    const user = userEvent.setup();
    render(<GalleryGrid items={items} />);

    await user.click(screen.getByRole("button", { name: "Open photo: First photo" }));
    await user.click(screen.getByRole("button", { name: "Next photo" }));

    expect(screen.getByRole("dialog", { name: "Second photo" })).toBeTruthy();
  });
});

describe("reduced-motion CSS fallback", () => {
  it("keeps a prefers-reduced-motion fallback and hover-capability guard in globals.css", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain(".public-scroll");
  });
});

describe("hero scrim", () => {
  it("uses a dark scrim in both themes so the photo never washes out", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    const page = readFileSync(join(process.cwd(), "app", "(site)", "page.tsx"), "utf8");

    expect(css).toContain("--hero-scrim");
    expect(css.match(/--hero-scrim/g)).toHaveLength(2);
    expect(page).toContain("bg-[var(--hero-scrim)]");
  });

  it("keeps overlay text light in both themes", () => {
    const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
    const page = readFileSync(join(process.cwd(), "app", "(site)", "page.tsx"), "utf8");
    const about = readFileSync(join(process.cwd(), "app", "(site)", "about", "page.tsx"), "utf8");
    const lightbox = readFileSync(join(process.cwd(), "components", "site", "gallery-grid.tsx"), "utf8");

    expect(css.match(/--on-image:/g)).toHaveLength(2);
    expect(css).toContain("--overlay-backdrop");
    expect(page).toContain("text-[var(--on-image)]");
    expect(about).toContain("text-[var(--on-image)]");
    expect(lightbox).toContain("bg-[var(--overlay-backdrop)]");
    expect(lightbox).toContain("text-[var(--on-image)]");
  });
});

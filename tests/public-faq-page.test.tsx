// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/models/faq", () => ({
  getPublicFaqEntries: vi.fn(),
}));

vi.mock("@/models/site-settings", () => ({
  getPublicSiteSettings: vi.fn(),
}));

vi.mock("@/models/page-metadata", () => ({
  getPublicPageMetadataByKey: vi.fn(),
}));

import FaqPage, { generateMetadata } from "@/app/(site)/faq/page";
import { getPublicFaqEntries } from "@/models/faq";
import { getPublicPageMetadataByKey } from "@/models/page-metadata";
import { getPublicSiteSettings } from "@/models/site-settings";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const settings = {
  siteName: "CoffeeShop",
  tagline: "Brewed with care",
  logoMedia: null,
  faviconMedia: null,
  primaryColor: null,
  accentColor: null,
  defaultMetaTitle: "CoffeeShop",
  defaultMetaDescription: "Default description",
  defaultShareImage: null,
};

describe("FAQ public page", () => {
  beforeEach(() => {
    vi.mocked(getPublicSiteSettings).mockResolvedValue(settings as never);
    vi.mocked(getPublicPageMetadataByKey).mockResolvedValue(null);
  });

  it("renders visible FAQ entries in order with plain text", async () => {
    vi.mocked(getPublicFaqEntries).mockResolvedValue([
      { id: 1, question: "Do you have Wi-Fi?", answer: "Yes, free Wi-Fi.", displayOrder: 0 },
      { id: 2, question: "Do you take cards?", answer: "Yes. <b>Cards</b> accepted.", displayOrder: 1 },
    ] as never);

    const ui = await FaqPage();
    render(ui);

    expect(screen.getByRole("heading", { name: "Frequently asked questions" })).toBeTruthy();
    const questions = screen.getAllByText(/Do you/).map((el) => el.textContent);
    expect(questions[0]).toContain("Wi-Fi");
    expect(questions[1]).toContain("cards");
    expect(screen.getByText("Yes. <b>Cards</b> accepted.")).toBeTruthy();
    expect(document.querySelector("script")).toBeNull();
  });

  it("renders empty state when there are no visible FAQs", async () => {
    vi.mocked(getPublicFaqEntries).mockResolvedValue([] as never);

    const ui = await FaqPage();
    render(ui);

    expect(screen.getByRole("heading", { name: "No answers posted yet" })).toBeTruthy();
  });

  it("builds metadata with FAQ fallback", async () => {
    const metadata = await generateMetadata();

    expect(metadata.title).toBe("FAQ");
    expect(metadata.description).toContain("CoffeeShop");
    expect(metadata.alternates).toBeUndefined();
  });
});

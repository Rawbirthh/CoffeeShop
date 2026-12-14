// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    const { unoptimized: _unoptimized, ...rest } = props;
    return <img {...rest} />;
  },
}));

vi.mock("@/actions/site-settings", () => ({
  saveSiteSettings: vi.fn(),
}));

import { SiteSettingsForm } from "@/components/admin/site-settings-form";

afterEach(() => {
  cleanup();
});

const settings = {
  id: 1,
  siteName: "CoffeeShop",
  tagline: "Fresh coffee daily",
  logoMediaId: 1,
  faviconMediaId: null,
  defaultMetaTitle: "",
  defaultMetaDescription: "",
  defaultShareImageMediaId: null,
  primaryColor: "#6B4F3A",
  accentColor: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

const media = [
  {
    id: 1,
    originalFilename: "logo.png",
    storedFilename: "logo-uuid.png",
    mimeType: "image/png",
    sizeBytes: 1234,
    altText: "CoffeeShop logo",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  },
];

describe("SiteSettingsForm", () => {
  it("renders existing settings values and media pickers", () => {
    render(<SiteSettingsForm settings={settings} media={media} />);

    expect(screen.getByDisplayValue("CoffeeShop")).toBeTruthy();
    expect(screen.getByDisplayValue("Fresh coffee daily")).toBeTruthy();
    expect(screen.getByDisplayValue("#6B4F3A")).toBeTruthy();
    expect(screen.getByText("logo.png")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Choose from media library" }).length).toBe(2);
    expect(screen.getByRole("button", { name: "Save settings" })).toBeTruthy();
  });

  it("shows a clear option for a selected logo", () => {
    render(<SiteSettingsForm settings={settings} media={media} />);

    expect(screen.getByRole("button", { name: "Clear" })).toBeTruthy();
    expect(screen.getByText("Logo selected")).toBeTruthy();
  });
});

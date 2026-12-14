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

vi.mock("@/actions/media", () => ({
  uploadMedia: vi.fn(),
  saveMediaAlt: vi.fn(),
  replaceMedia: vi.fn(),
  removeMedia: vi.fn(),
}));

import { MediaLibrary } from "@/components/admin/media-library";

afterEach(() => {
  cleanup();
});

describe("MediaLibrary", () => {
  it("renders empty state when there are no images", () => {
    render(<MediaLibrary initialMedia={[]} />);

    expect(screen.getByText("No images uploaded yet")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Upload image" })).toBeTruthy();
  });

  it("renders uploaded image metadata and controls", () => {
    render(
      <MediaLibrary
        initialMedia={[
          {
            id: 1,
            originalFilename: "coffee.jpg",
            storedFilename: "uuid-1.jpg",
            mimeType: "image/jpeg",
            sizeBytes: 2048,
            altText: "Coffee cup",
            createdAt: new Date("2026-01-01T10:00:00Z"),
            updatedAt: new Date("2026-01-01T10:00:00Z"),
          },
        ]}
      />,
    );

    expect(screen.getByText("coffee.jpg")).toBeTruthy();
    expect(screen.getByText(/image\/jpeg/)).toBeTruthy();
    expect(screen.getByDisplayValue("Coffee cup")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save alt text" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Replace" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete image" })).toBeTruthy();
  });
});

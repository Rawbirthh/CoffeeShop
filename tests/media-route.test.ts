import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/models/media", () => ({
  getMediaByStoredFilename: vi.fn(),
}));

vi.mock("@/lib/media-storage", async () => {
  const actual = await vi.importActual<typeof import("@/lib/media-storage")>("@/lib/media-storage");
  return {
    ...actual,
    readMediaFile: vi.fn(),
  };
});

import { GET } from "@/app/media/[filename]/route";
import { getMediaByStoredFilename } from "@/models/media";
import { readMediaFile } from "@/lib/media-storage";

const media = {
  id: 1,
  originalFilename: "coffee.jpg",
  storedFilename: "3f2504e0-4f89-11d3-9a0c-0305e82c3301.jpg",
  mimeType: "image/jpeg",
  sizeBytes: 3,
  altText: "Coffee",
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("GET /media/[filename]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("serves a known media file", async () => {
    vi.mocked(getMediaByStoredFilename).mockResolvedValue(media);
    vi.mocked(readMediaFile).mockResolvedValue(Buffer.from([1, 2, 3]));

    const response = await GET(new Request("http://localhost/media/file"), {
      params: Promise.resolve({ filename: media.storedFilename }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(getMediaByStoredFilename).toHaveBeenCalledWith(media.storedFilename);
  });

  it("returns 404 for invalid filename format", async () => {
    const response = await GET(new Request("http://localhost/media/file"), {
      params: Promise.resolve({ filename: "../evil.jpg" }),
    });

    expect(response.status).toBe(404);
    expect(getMediaByStoredFilename).not.toHaveBeenCalled();
  });

  it("returns 404 for unknown DB record", async () => {
    vi.mocked(getMediaByStoredFilename).mockResolvedValue(null);

    const response = await GET(new Request("http://localhost/media/file"), {
      params: Promise.resolve({ filename: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.webp" }),
    });

    expect(response.status).toBe(404);
  });

  it("returns 404 when file is missing on disk", async () => {
    vi.mocked(getMediaByStoredFilename).mockResolvedValue(media);
    vi.mocked(readMediaFile).mockRejectedValue(new Error("ENOENT"));

    const response = await GET(new Request("http://localhost/media/file"), {
      params: Promise.resolve({ filename: media.storedFilename }),
    });

    expect(response.status).toBe(404);
  });
});

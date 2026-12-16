import { beforeEach, describe, expect, it, vi } from "vitest";

const { putMock, getMock, delMock } = vi.hoisted(() => ({
  putMock: vi.fn(),
  getMock: vi.fn(),
  delMock: vi.fn(),
}));

vi.mock("@vercel/blob", () => ({
  put: putMock,
  get: getMock,
  del: delMock,
}));

import {
  deleteMediaFile,
  detectImageType,
  isStoredFilenameSafe,
  MAX_MEDIA_BYTES,
  mediaPublicPath,
  readMediaFile,
  saveMediaFile,
} from "@/lib/media-storage";

function bytes(...values: number[]) {
  return Buffer.from(values);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("detectImageType", () => {
  it("detects JPEG magic bytes", () => {
    expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0x00, 0x10))).toBe("image/jpeg");
  });

  it("detects PNG magic bytes", () => {
    expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
  });

  it("detects WEBP magic bytes", () => {
    const buffer = Buffer.alloc(12);
    buffer.write("RIFF", 0);
    buffer.write("WEBP", 8);
    expect(detectImageType(buffer)).toBe("image/webp");
  });

  it("rejects unknown or spoofed content", () => {
    expect(detectImageType(Buffer.from("<html>not an image</html>"))).toBeNull();
    expect(detectImageType(bytes(0x00, 0x01, 0x02))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});

describe("stored filename safety", () => {
  it("accepts opaque generated filenames", () => {
    expect(isStoredFilenameSafe("3f2504e0-4f89-11d3-9a0c-0305e82c3301.jpg")).toBe(true);
    expect(isStoredFilenameSafe("abc.webp")).toBe(true);
  });

  it("rejects path traversal and unexpected names", () => {
    expect(isStoredFilenameSafe("../evil.jpg")).toBe(false);
    expect(isStoredFilenameSafe("..\\evil.jpg")).toBe(false);
    expect(isStoredFilenameSafe("/etc/passwd")).toBe(false);
    expect(isStoredFilenameSafe("evil.html")).toBe(false);
    expect(isStoredFilenameSafe("evil.jpg.png")).toBe(false);
  });

  it("builds a public media path", () => {
    expect(mediaPublicPath("abc-123.jpg")).toBe("/media/abc-123.jpg");
  });
});

describe("Blob storage", () => {
  it("keeps the upload limit under Vercel's request body limit", () => {
    expect(MAX_MEDIA_BYTES).toBe(4 * 1024 * 1024);
  });

  it("uploads a private blob with the generated filename and real MIME type", async () => {
    putMock.mockResolvedValue({ url: "https://example.blob.vercel-storage.com/x.jpg" });

    const storedFilename = await saveMediaFile(bytes(0xff, 0xd8, 0xff), "image/jpeg");

    expect(storedFilename).toMatch(/^[a-f0-9-]+\.jpg$/);
    expect(putMock).toHaveBeenCalledWith(
      storedFilename,
      expect.any(Buffer),
      expect.objectContaining({
        access: "private",
        addRandomSuffix: false,
        contentType: "image/jpeg",
      }),
    );
  });

  it("uses the png extension for PNG uploads", async () => {
    putMock.mockResolvedValue({ url: "https://example.blob.vercel-storage.com/x.png" });

    const storedFilename = await saveMediaFile(bytes(0x89, 0x50, 0x4e, 0x47), "image/png");

    expect(storedFilename).toMatch(/^[a-f0-9-]+\.png$/);
  });

  it("reads a private blob as a Buffer", async () => {
    const file = bytes(1, 2, 3);
    getMock.mockResolvedValue({
      statusCode: 200,
      stream: new Response(file).body,
    });

    const result = await readMediaFile("abc-123.jpg");

    expect(getMock).toHaveBeenCalledWith("abc-123.jpg", { access: "private" });
    expect(result).toEqual(file);
  });

  it("rejects unsafe filenames before touching Blob storage", async () => {
    await expect(readMediaFile("../evil.jpg")).rejects.toThrow("Invalid media filename.");
    await expect(deleteMediaFile("../evil.jpg")).rejects.toThrow("Invalid media filename.");
    expect(getMock).not.toHaveBeenCalled();
    expect(delMock).not.toHaveBeenCalled();
  });

  it("throws when a blob is missing", async () => {
    getMock.mockResolvedValue(null);
    await expect(readMediaFile("aaaaaaaa-1111-2222-3333-444444444444.jpg")).rejects.toThrow(
      "Media file not found.",
    );
  });

  it("deletes a private blob by filename", async () => {
    delMock.mockResolvedValue(undefined);

    const oldFilename = "bbbbbbbb-1111-2222-3333-444444444444.jpg";
    await deleteMediaFile(oldFilename);

    expect(delMock).toHaveBeenCalledWith(oldFilename);
  });
});

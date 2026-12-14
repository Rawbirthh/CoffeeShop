import { describe, expect, it } from "vitest";
import { detectImageType, isStoredFilenameSafe, mediaPublicPath, resolveMediaPath } from "@/lib/media-storage";

function bytes(...values: number[]) {
  return Buffer.from(values);
}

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

  it("resolveMediaPath rejects unsafe filenames", () => {
    expect(() => resolveMediaPath("../evil.jpg")).toThrow("Invalid media filename.");
  });

  it("builds a public media path", () => {
    expect(mediaPublicPath("abc-123.jpg")).toBe("/media/abc-123.jpg");
  });
});

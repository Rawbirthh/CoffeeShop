import { describe, expect, it } from "vitest";
import { updateMediaAltSchema, validateUploadFile } from "@/validations/media";

function makeFile(name: string, type: string, size: number) {
  const bytes = new Uint8Array(size);
  return new File([bytes], name, { type });
}

describe("validateUploadFile", () => {
  it("accepts an allowed image within the size limit", () => {
    const result = validateUploadFile(makeFile("photo.jpg", "image/jpeg", 1024));
    expect(result.ok).toBe(true);
  });

  it("rejects missing or empty files", () => {
    expect(validateUploadFile(null).ok).toBe(false);
    expect(validateUploadFile(makeFile("empty.png", "image/png", 0))).toEqual({
      ok: false,
      error: "Choose an image file to upload.",
    });
  });

  it("rejects unsupported types", () => {
    const result = validateUploadFile(makeFile("doc.pdf", "application/pdf", 100));
    expect(result).toEqual({
      ok: false,
      error: "Only JPEG, PNG, and WebP images are allowed.",
    });
  });

  it("rejects oversized files", () => {
    const result = validateUploadFile(makeFile("big.png", "image/png", 4 * 1024 * 1024 + 1));
    expect(result).toEqual({
      ok: false,
      error: "Image is too large. Maximum size is 4 MB.",
    });
  });
});

describe("updateMediaAltSchema", () => {
  it("accepts a valid id and trims alt text", () => {
    const parsed = updateMediaAltSchema.safeParse({ id: "12", altText: "  Coffee bar  " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({ id: 12, altText: "Coffee bar" });
    }
  });

  it("rejects invalid ids and too-long alt text", () => {
    expect(updateMediaAltSchema.safeParse({ id: "0", altText: "ok" }).success).toBe(false);
    expect(updateMediaAltSchema.safeParse({ id: "-1", altText: "ok" }).success).toBe(false);
    expect(updateMediaAltSchema.safeParse({ id: "1", altText: "a".repeat(161) }).success).toBe(false);
  });
});

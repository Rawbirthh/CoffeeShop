import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: mockRequireAdmin,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/models/media", () => ({
  countMediaReferences: vi.fn(),
  createMedia: vi.fn(),
  deleteMedia: vi.fn(),
  getMediaById: vi.fn(),
  replaceMediaFile: vi.fn(),
  updateMediaAlt: vi.fn(),
}));

vi.mock("@/lib/media-storage", async () => {
  const actual = await vi.importActual<typeof import("@/lib/media-storage")>("@/lib/media-storage");
  return {
    ...actual,
    saveMediaFile: vi.fn(),
    deleteMediaFile: vi.fn(),
  };
});

import { removeMedia, replaceMedia, saveMediaAlt, uploadMedia } from "@/actions/media";
import { countMediaReferences, createMedia, deleteMedia, getMediaById, replaceMediaFile, updateMediaAlt } from "@/models/media";
import { deleteMediaFile, saveMediaFile } from "@/lib/media-storage";
import { revalidatePath } from "next/cache";

function makeFile(bytes: number[], name = "photo.jpg", type = "image/jpeg") {
  return new File([new Uint8Array(bytes)], name, { type });
}

const jpegBytes = [0xff, 0xd8, 0xff, 0x00, 0x10];
const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const existingMedia = {
  id: 1,
  originalFilename: "old.jpg",
  storedFilename: "old-uuid.jpg",
  mimeType: "image/jpeg",
  sizeBytes: 123,
  altText: "Old alt",
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("media actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
    vi.mocked(saveMediaFile).mockResolvedValue("stored-file.jpg");
    vi.mocked(deleteMediaFile).mockResolvedValue(undefined);
  });

  it("uploadMedia rejects when admin auth fails", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));
    const fd = new FormData();
    fd.set("file", makeFile(jpegBytes));
    fd.set("altText", "x");

    await expect(uploadMedia(null, fd)).rejects.toThrow("unauthorized");
    expect(saveMediaFile).not.toHaveBeenCalled();
    expect(createMedia).not.toHaveBeenCalled();
  });

  it("uploadMedia rejects unsupported file content", async () => {
    const fd = new FormData();
    fd.set("file", makeFile([0x3c, 0x68, 0x74, 0x6d, 0x6c], "fake.jpg", "image/jpeg"));
    fd.set("altText", "bad");

    const result = await uploadMedia(null, fd);

    expect(result?.errors?.file?.[0]).toContain("not a supported");
    expect(saveMediaFile).not.toHaveBeenCalled();
    expect(createMedia).not.toHaveBeenCalled();
  });

  it("uploadMedia saves file then creates DB row", async () => {
    vi.mocked(saveMediaFile).mockResolvedValue("new-uuid.jpg");
    vi.mocked(createMedia).mockResolvedValue({ ...existingMedia, storedFilename: "new-uuid.jpg" });

    const fd = new FormData();
    fd.set("file", makeFile(jpegBytes, "coffee.jpg", "image/jpeg"));
    fd.set("altText", "Coffee cup");

    const result = await uploadMedia(null, fd);

    expect(mockRequireAdmin).toHaveBeenCalled();
    expect(saveMediaFile).toHaveBeenCalledWith(expect.any(Buffer), "image/jpeg");
    expect(createMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        originalFilename: "coffee.jpg",
        storedFilename: "new-uuid.jpg",
        mimeType: "image/jpeg",
        altText: "Coffee cup",
      }),
    );
    expect(result?.success).toBe("Image uploaded.");
  });

  it("uploadMedia cleans up file when DB create fails", async () => {
    vi.mocked(saveMediaFile).mockResolvedValue("orphan.jpg");
    vi.mocked(createMedia).mockRejectedValue(new Error("db down"));

    const fd = new FormData();
    fd.set("file", makeFile(pngBytes, "x.png", "image/png"));
    fd.set("altText", "");

    const result = await uploadMedia(null, fd);

    expect(deleteMediaFile).toHaveBeenCalledWith("orphan.jpg");
    expect(result?.errors?.form?.[0]).toContain("Could not save the image record");
  });

  it("saveMediaAlt validates and updates", async () => {
    vi.mocked(getMediaById).mockResolvedValue(existingMedia);
    vi.mocked(updateMediaAlt).mockResolvedValue({ ...existingMedia, altText: "New alt" });

    const fd = new FormData();
    fd.set("id", "1");
    fd.set("altText", "  New alt  ");

    const result = await saveMediaAlt(null, fd);

    expect(updateMediaAlt).toHaveBeenCalledWith(1, "New alt");
    expect(result?.success).toBe("Alt text saved.");
  });

  it("replaceMedia swaps file and cleans old file", async () => {
    vi.mocked(getMediaById).mockResolvedValue(existingMedia);
    vi.mocked(saveMediaFile).mockResolvedValue("new.png");
    vi.mocked(replaceMediaFile).mockResolvedValue({ ...existingMedia, storedFilename: "new.png", mimeType: "image/png" });

    const fd = new FormData();
    fd.set("id", "1");
    fd.set("file", makeFile(pngBytes, "new.png", "image/png"));

    const result = await replaceMedia(null, fd);

    expect(saveMediaFile).toHaveBeenCalledWith(expect.any(Buffer), "image/png");
    expect(replaceMediaFile).toHaveBeenCalledWith(1, expect.objectContaining({ storedFilename: "new.png", mimeType: "image/png" }));
    expect(deleteMediaFile).toHaveBeenCalledWith("old-uuid.jpg");
    expect(result?.success).toBe("Image replaced.");
  });

  it("removeMedia blocks deletion when references exist", async () => {
    vi.mocked(getMediaById).mockResolvedValue(existingMedia);
    vi.mocked(countMediaReferences).mockResolvedValue(2);

    const fd = new FormData();
    fd.set("id", "1");

    const result = await removeMedia(null, fd);

    expect(deleteMedia).not.toHaveBeenCalled();
    expect(deleteMediaFile).not.toHaveBeenCalled();
    expect(result?.errors?.form?.[0]).toContain("still used");
  });

  it("removeMedia deletes unused record and file", async () => {
    vi.mocked(getMediaById).mockResolvedValue(existingMedia);
    vi.mocked(countMediaReferences).mockResolvedValue(0);
    vi.mocked(deleteMedia).mockResolvedValue(existingMedia);

    const fd = new FormData();
    fd.set("id", "1");

    const result = await removeMedia(null, fd);

    expect(deleteMedia).toHaveBeenCalledWith(1);
    expect(deleteMediaFile).toHaveBeenCalledWith("old-uuid.jpg");
    expect(result?.success).toBe("Image deleted.");
  });
});

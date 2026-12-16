import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";

// Private Vercel Blob storage. The database stores only the opaque filename;
// the /media/[filename] route streams the bytes to visitors.

export const MAX_MEDIA_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel functions accept 4.5 MB bodies)

export const ALLOWED_IMAGE_TYPES = {
  "image/jpeg": { ext: "jpg", label: "JPEG" },
  "image/png": { ext: "png", label: "PNG" },
  "image/webp": { ext: "webp", label: "WebP" },
} as const;

export type AllowedImageMime = keyof typeof ALLOWED_IMAGE_TYPES;

// Opaque filename format: <uuid>.<ext> where ext is one we generate.
const STORED_FILENAME_RE = /^[a-f0-9-]+\.(jpg|png|webp)$/;

// Detect the real image type from magic bytes. Never trust the browser MIME or filename.
export function detectImageType(buffer: Buffer): AllowedImageMime | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function isStoredFilenameSafe(filename: string): boolean {
  return STORED_FILENAME_RE.test(filename);
}

export function mediaPublicPath(storedFilename: string): string {
  // The route validates the filename again before reading from Blob storage.
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function assertStoredFilename(storedFilename: string): void {
  if (!isStoredFilenameSafe(storedFilename)) {
    throw new Error("Invalid media filename.");
  }
}

export async function saveMediaFile(
  buffer: Buffer,
  mimeType: AllowedImageMime,
): Promise<string> {
  const ext = ALLOWED_IMAGE_TYPES[mimeType].ext;
  const storedFilename = `${randomUUID()}.${ext}`;

  // addRandomSuffix:false keeps the filename we generate and store in the DB.
  await put(storedFilename, buffer, {
    access: "private",
    addRandomSuffix: false,
    contentType: mimeType,
  });

  return storedFilename;
}

export async function readMediaFile(storedFilename: string): Promise<Buffer> {
  assertStoredFilename(storedFilename);

  const result = await get(storedFilename, { access: "private" });
  if (!result || result.statusCode !== 200 || !result.stream) {
    throw new Error("Media file not found.");
  }

  const response = new Response(result.stream);
  return Buffer.from(await response.arrayBuffer());
}

export async function deleteMediaFile(storedFilename: string): Promise<void> {
  assertStoredFilename(storedFilename);
  await del(storedFilename);
}

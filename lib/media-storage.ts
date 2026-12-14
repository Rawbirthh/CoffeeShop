import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Private file storage (outside public/), like Laravel's storage/app.
// Only the controlled /media/[filename] route serves these bytes.
const MEDIA_DIR = path.join(process.cwd(), "storage", "uploads", "media");

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB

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

// Resolve a stored filename to an absolute path and refuse path traversal.
export function resolveMediaPath(storedFilename: string): string {
  if (!isStoredFilenameSafe(storedFilename)) {
    throw new Error("Invalid media filename.");
  }

  const fullPath = path.resolve(MEDIA_DIR, storedFilename);
  const mediaDirResolved = path.resolve(MEDIA_DIR);
  const relative = path.relative(mediaDirResolved, fullPath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("Invalid media path.");
  }

  return fullPath;
}

export async function saveMediaFile(
  buffer: Buffer,
  mimeType: AllowedImageMime,
): Promise<string> {
  await mkdir(MEDIA_DIR, { recursive: true });
  const ext = ALLOWED_IMAGE_TYPES[mimeType].ext;
  const storedFilename = `${randomUUID()}.${ext}`;
  const fullPath = resolveMediaPath(storedFilename);
  await writeFile(fullPath, buffer, { flag: "wx" }); // fail if it somehow exists
  return storedFilename;
}

export async function readMediaFile(storedFilename: string): Promise<Buffer> {
  const fullPath = resolveMediaPath(storedFilename);
  return readFile(fullPath);
}

export async function deleteMediaFile(storedFilename: string): Promise<void> {
  const fullPath = resolveMediaPath(storedFilename);
  await rm(fullPath, { force: true });
}

export function mediaPublicPath(storedFilename: string): string {
  // The route validates the filename again before reading from disk.
  return `/media/${encodeURIComponent(storedFilename)}`;
}

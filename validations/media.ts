import { z } from "zod";
import { MAX_MEDIA_BYTES } from "@/lib/media-storage";

export const MAX_ALT_TEXT_LENGTH = 160;
export const MAX_MEDIA_BYTES_LIMIT = MAX_MEDIA_BYTES;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

// Alt text is plain text shown to screen readers and when images fail to load.
export const mediaAltSchema = z
  .string()
  .trim()
  .max(MAX_ALT_TEXT_LENGTH, `Alt text must be ${MAX_ALT_TEXT_LENGTH} characters or fewer`);

export const uploadMediaSchema = z.object({
  altText: mediaAltSchema,
});

export type UploadMediaInput = z.infer<typeof uploadMediaSchema>;

export const updateMediaAltSchema = z.object({
  id: z.coerce.number().int().positive("Invalid media id"),
  altText: mediaAltSchema,
});

export type UpdateMediaAltInput = z.infer<typeof updateMediaAltSchema>;

export function validateUploadFile(file: unknown): { ok: true; file: File } | { ok: false; error: string } {
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Choose an image file to upload." };
  }

  if (file.size > MAX_MEDIA_BYTES) {
    return {
      ok: false,
      error: `Image is too large. Maximum size is ${MAX_MEDIA_BYTES / (1024 * 1024)} MB.`,
    };
  }

  // The browser-provided MIME is only a first hint; the action also checks magic bytes.
  if (
    file.type &&
    !ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])
  ) {
    return { ok: false, error: "Only JPEG, PNG, and WebP images are allowed." };
  }

  return { ok: true, file };
}

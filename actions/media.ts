"use server"; // everything exported here is a public entry point, so each action must defend itself

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import {
  countMediaReferences,
  createMedia,
  deleteMedia,
  getMediaById,
  replaceMediaFile,
  updateMediaAlt,
} from "@/models/media";
import {
  deleteMediaFile,
  detectImageType,
  saveMediaFile,
} from "@/lib/media-storage";
import {
  updateMediaAltSchema,
  uploadMediaSchema,
  validateUploadFile,
} from "@/validations/media";

export type MediaFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): MediaFormState {
  return { errors: { form: [message] } };
}

async function getValidatedUpload(formData: FormData) {
  const altParsed = uploadMediaSchema.safeParse({
    altText: formData.get("altText") ?? "",
  });
  if (!altParsed.success) {
    return { ok: false as const, errors: z.flattenError(altParsed.error).fieldErrors };
  }

  const fileResult = validateUploadFile(formData.get("file"));
  if (!fileResult.ok) {
    return { ok: false as const, errors: { file: [fileResult.error] } };
  }

  const buffer = Buffer.from(await fileResult.file.arrayBuffer());
  const detectedType = detectImageType(buffer);
  if (!detectedType) {
    return {
      ok: false as const,
      errors: { file: ["The file content is not a supported JPEG, PNG, or WebP image."] },
    };
  }

  return {
    ok: true as const,
    data: {
      altText: altParsed.data.altText,
      originalFilename: fileResult.file.name.slice(0, 255) || "upload",
      mimeType: detectedType,
      sizeBytes: buffer.byteLength,
      buffer,
    },
  };
}

export async function uploadMedia(_prev: MediaFormState, formData: FormData): Promise<MediaFormState> {
  await requireAdmin();

  const parsed = await getValidatedUpload(formData);
  if (!parsed.ok) return { errors: parsed.errors };

  let storedFilename: string;
  try {
    storedFilename = await saveMediaFile(parsed.data.buffer, parsed.data.mimeType);
  } catch {
    return safeError("Could not save the image file. Please try again.");
  }

  try {
    await createMedia({
      originalFilename: parsed.data.originalFilename,
      storedFilename,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
      altText: parsed.data.altText,
    });
  } catch {
    // The file was saved but the DB row was not; clean up the orphan file.
    try {
      await deleteMediaFile(storedFilename);
    } catch {
      // best-effort cleanup
    }
    return safeError("Could not save the image record. Please try again.");
  }

  revalidatePath("/admin/media");
  return { success: "Image uploaded." };
}

export async function saveMediaAlt(_prev: MediaFormState, formData: FormData): Promise<MediaFormState> {
  await requireAdmin();

  const parsed = updateMediaAltSchema.safeParse({
    id: formData.get("id"),
    altText: formData.get("altText") ?? "",
  });
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const existing = await getMediaById(parsed.data.id);
  if (!existing) return safeError("Image not found.");

  try {
    await updateMediaAlt(parsed.data.id, parsed.data.altText);
  } catch {
    return safeError("Could not update the image. Please try again.");
  }

  revalidatePath("/admin/media");
  return { success: "Alt text saved." };
}

async function getValidatedReplacementFile(formData: FormData) {
  const fileResult = validateUploadFile(formData.get("file"));
  if (!fileResult.ok) {
    return { ok: false as const, errors: { file: [fileResult.error] } };
  }

  const buffer = Buffer.from(await fileResult.file.arrayBuffer());
  const detectedType = detectImageType(buffer);
  if (!detectedType) {
    return {
      ok: false as const,
      errors: { file: ["The file content is not a supported JPEG, PNG, or WebP image."] },
    };
  }

  return {
    ok: true as const,
    data: {
      originalFilename: fileResult.file.name.slice(0, 255) || "upload",
      mimeType: detectedType,
      sizeBytes: buffer.byteLength,
      buffer,
    },
  };
}

export async function replaceMedia(_prev: MediaFormState, formData: FormData): Promise<MediaFormState> {
  await requireAdmin();

  const idParsed = z.coerce.number().int().positive().safeParse(formData.get("id"));
  if (!idParsed.success) return safeError("Invalid media id.");

  const existing = await getMediaById(idParsed.data);
  if (!existing) return safeError("Image not found.");

  const parsed = await getValidatedReplacementFile(formData);
  if (!parsed.ok) return { errors: parsed.errors };

  let newStoredFilename: string;
  try {
    newStoredFilename = await saveMediaFile(parsed.data.buffer, parsed.data.mimeType);
  } catch {
    return safeError("Could not save the replacement image. Please try again.");
  }

  try {
    await replaceMediaFile(existing.id, {
      originalFilename: parsed.data.originalFilename,
      storedFilename: newStoredFilename,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
    });
  } catch {
    await deleteMediaFile(newStoredFilename).catch(() => undefined);
    return safeError("Could not replace the image. Please try again.");
  }

  // Best-effort cleanup of the old private file after the DB points to the new one.
  try {
    await deleteMediaFile(existing.storedFilename);
  } catch {
    // best-effort cleanup
  }

  revalidatePath("/admin/media");
  return { success: "Image replaced." };
}

export async function removeMedia(_prev: MediaFormState, formData: FormData): Promise<MediaFormState> {
  await requireAdmin();

  const idParsed = z.coerce.number().int().positive().safeParse(formData.get("id"));
  if (!idParsed.success) return safeError("Invalid media id.");

  const existing = await getMediaById(idParsed.data);
  if (!existing) return safeError("Image not found.");

  const references = await countMediaReferences(existing.id);
  if (references > 0) {
    return safeError("This image is still used by site content and cannot be deleted.");
  }

  try {
    await deleteMedia(existing.id);
  } catch {
    return safeError("Could not delete the image. Please try again.");
  }

  // Best-effort file cleanup after the DB record is gone.
  try {
    await deleteMediaFile(existing.storedFilename);
  } catch {
    // best-effort cleanup
  }

  revalidatePath("/admin/media");
  return { success: "Image deleted." }
}

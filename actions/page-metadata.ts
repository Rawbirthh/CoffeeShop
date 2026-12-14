"use server"; // public entry point - must defend itself

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import { getMediaById } from "@/models/media";
import { savePageMetadata } from "@/models/page-metadata";
import { PAGE_METADATA_KEYS, pageMetadataSchema } from "@/validations/page-metadata";

export type PageMetadataFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): PageMetadataFormState {
  return { errors: { form: [message] } };
}

async function validateMediaReference(
  id: number | null,
  field: string,
  label: string,
): Promise<Record<string, string[]> | null> {
  if (id === null) return null;
  const media = await getMediaById(id);
  if (!media) {
    return { [field]: [`Selected ${label} was not found. Please choose another image.`] };
  }
  return null;
}

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function savePageMetadataAction(
  _prev: PageMetadataFormState,
  formData: FormData,
): Promise<PageMetadataFormState> {
  await requireAdmin();

  const raw = {
    defaultMetaTitle: getString(formData, "defaultMetaTitle"),
    defaultMetaDescription: getString(formData, "defaultMetaDescription"),
    defaultShareImageMediaId: formData.get("defaultShareImageMediaId"),
    pages: PAGE_METADATA_KEYS.map((key) => ({
      pageKey: key,
      title: getString(formData, `page_${key}_title`),
      description: getString(formData, `page_${key}_description`),
      socialImageMediaId: formData.get(`page_${key}_socialImageMediaId`),
    })),
  };

  const parsed = pageMetadataSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const mediaChecks = await Promise.all([
    validateMediaReference(
      parsed.data.defaultShareImageMediaId,
      "defaultShareImageMediaId",
      "default share image",
    ),
    ...parsed.data.pages.map((page) =>
      validateMediaReference(
        page.socialImageMediaId,
        `page_${page.pageKey}_socialImageMediaId`,
        `${page.pageKey} social image`,
      ),
    ),
  ]);

  const mediaErrors = Object.assign({}, ...mediaChecks.filter(Boolean));
  if (Object.keys(mediaErrors).length > 0) {
    return { errors: mediaErrors };
  }

  try {
    await savePageMetadata(parsed.data);
  } catch {
    return safeError("Could not save page metadata. Please try again.");
  }

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/menu");
  revalidatePath("/about");
  revalidatePath("/gallery");
  revalidatePath("/contact");
  revalidatePath("/admin/metadata");

  return { success: "Page metadata saved." };
}

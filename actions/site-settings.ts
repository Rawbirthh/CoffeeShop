"use server"; // public entry point — must defend itself

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import { getMediaById } from "@/models/media";
import { updateSiteSettings } from "@/models/site-settings";
import { siteSettingsSchema } from "@/validations/site-settings";

export type SiteSettingsFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): SiteSettingsFormState {
  return { errors: { form: [message] } };
}

async function validateMediaReference(
  id: number | null,
  field: "logoMediaId" | "faviconMediaId",
  label: string,
) {
  if (id === null) return null;

  const media = await getMediaById(id);
  if (!media) {
    return { [field]: [`Selected ${label} was not found. Please choose another image.`] };
  }

  return null;
}

export async function saveSiteSettings(
  _prev: SiteSettingsFormState,
  formData: FormData,
): Promise<SiteSettingsFormState> {
  await requireAdmin();

  const parsed = siteSettingsSchema.safeParse({
    siteName: formData.get("siteName"),
    tagline: formData.get("tagline") ?? "",
    logoMediaId: formData.get("logoMediaId"),
    faviconMediaId: formData.get("faviconMediaId"),
    primaryColor: formData.get("primaryColor") ?? "",
    accentColor: formData.get("accentColor") ?? "",
  });

  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const [logoError, faviconError] = await Promise.all([
    validateMediaReference(parsed.data.logoMediaId, "logoMediaId", "logo image"),
    validateMediaReference(parsed.data.faviconMediaId, "faviconMediaId", "favicon image"),
  ]);

  const mediaErrors = { ...logoError, ...faviconError };
  if (Object.keys(mediaErrors).length > 0) {
    return { errors: mediaErrors };
  }

  try {
    await updateSiteSettings(parsed.data);
  } catch {
    return safeError("Could not save site settings. Please try again.");
  }

  // Refresh the public site (layout/header/footer reads settings) and the admin page.
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");

  return { success: "Site settings saved." };
}

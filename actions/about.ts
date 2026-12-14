"use server"; // public entry points — each action must defend itself

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import { getMediaById } from "@/models/media";
import { updateAboutContent } from "@/models/about";
import { aboutContentSchema } from "@/validations/about";

export type AboutFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): AboutFormState {
  return { errors: { form: [message] } };
}

function parseSectionsJson(raw: FormDataEntryValue | null): { ok: true; value: unknown[] } | { ok: false } {
  if (typeof raw !== "string" || raw.trim() === "") return { ok: true, value: [] };
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? { ok: true, value: parsed } : { ok: false };
  } catch {
    return { ok: false };
  }
}

function parseAboutForm(formData: FormData) {
  const sections = parseSectionsJson(formData.get("sectionsJson"));
  if (!sections.ok) {
    return { success: false as const, error: { form: ["The story sections could not be read. Please try again."] } };
  }

  const parsed = aboutContentSchema.safeParse({
    title: formData.get("title"),
    intro: formData.get("intro"),
    heroImageMediaId: formData.get("heroImageMediaId"),
    missionTitle: formData.get("missionTitle") ?? "",
    missionBody: formData.get("missionBody") ?? "",
    valuesTitle: formData.get("valuesTitle") ?? "",
    valuesBody: formData.get("valuesBody") ?? "",
    sections: sections.value,
  });

  if (!parsed.success) {
    return { success: false as const, error: z.flattenError(parsed.error).fieldErrors };
  }

  return { success: true as const, data: parsed.data };
}

export async function saveAboutContent(
  _prev: AboutFormState,
  formData: FormData,
): Promise<AboutFormState> {
  await requireAdmin();

  const parsed = parseAboutForm(formData);
  if (!parsed.success) {
    return { errors: parsed.error };
  }

  if (parsed.data.heroImageMediaId !== null) {
    const media = await getMediaById(parsed.data.heroImageMediaId);
    if (!media) {
      return {
        errors: {
          heroImageMediaId: ["Selected hero image was not found. Please choose another image."],
        },
      };
    }
  }

  for (const [index, section] of parsed.data.sections.entries()) {
    if (section.imageMediaId === null) continue;
    const media = await getMediaById(section.imageMediaId);
    if (!media) {
      return {
        errors: {
          form: [`Selected image for story section ${index + 1} was not found. Please choose another image.`],
        },
      };
    }
  }

  try {
    await updateAboutContent(parsed.data);
  } catch {
    return safeError("Could not save About page content. Please try again.");
  }

  revalidatePath("/about");
  revalidatePath("/admin/about");
  redirect("/admin/about?saved=1");
}
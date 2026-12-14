"use server"; // public entry points — each action must defend itself

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/session";
import { getMediaById } from "@/models/media";
import {
  getEligibleFeaturedMenuItemsByIds,
  updateHomepageContent,
} from "@/models/homepage";
import { homepageContentSchema } from "@/validations/homepage";

export type HomepageFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

function safeError(message: string): HomepageFormState {
  return { errors: { form: [message] } };
}

function parseHomepageForm(formData: FormData) {
  return homepageContentSchema.safeParse({
    heroHeadline: formData.get("heroHeadline"),
    heroSubheadline: formData.get("heroSubheadline"),
    heroImageMediaId: formData.get("heroImageMediaId"),
    primaryCtaLabel: formData.get("primaryCtaLabel"),
    primaryCtaHref: formData.get("primaryCtaHref"),
    secondaryCtaLabel: formData.get("secondaryCtaLabel") ?? "",
    secondaryCtaHref: formData.get("secondaryCtaHref") ?? "",
    heroVisible: formData.get("heroVisible") ?? undefined,
    heroDisplayOrder: formData.get("heroDisplayOrder") ?? "0",

    announcementText: formData.get("announcementText") ?? "",
    announcementLinkLabel: formData.get("announcementLinkLabel") ?? "",
    announcementLinkHref: formData.get("announcementLinkHref") ?? "",
    announcementVisible: formData.get("announcementVisible") ?? undefined,
    announcementDisplayOrder: formData.get("announcementDisplayOrder") ?? "0",

    featuredHeading: formData.get("featuredHeading") ?? "",
    featuredVisible: formData.get("featuredVisible") ?? undefined,
    featuredDisplayOrder: formData.get("featuredDisplayOrder") ?? "0",
    featuredMenuItemIds: formData.getAll("featuredMenuItemIds"),

    introHeading: formData.get("introHeading") ?? "",
    introBody: formData.get("introBody") ?? "",
    introImageMediaId: formData.get("introImageMediaId"),
    introVisible: formData.get("introVisible") ?? undefined,
    introDisplayOrder: formData.get("introDisplayOrder") ?? "0",
  });
}

export async function saveHomepageContent(
  _prev: HomepageFormState,
  formData: FormData,
): Promise<HomepageFormState> {
  await requireAdmin();

  const parsed = parseHomepageForm(formData);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  if (parsed.data.heroImageMediaId !== null) {
    const media = await getMediaById(parsed.data.heroImageMediaId);
    if (!media) {
      return { errors: { heroImageMediaId: ["Selected hero image was not found. Please choose another image."] } };
    }
  }

  if (parsed.data.introImageMediaId !== null) {
    const media = await getMediaById(parsed.data.introImageMediaId);
    if (!media) {
      return { errors: { introImageMediaId: ["Selected intro image was not found. Please choose another image."] } };
    }
  }

  if (parsed.data.featuredMenuItemIds.length > 0) {
    const eligibleItems = await getEligibleFeaturedMenuItemsByIds(parsed.data.featuredMenuItemIds);
    const eligibleIds = new Set(eligibleItems.map((item) => item.id));
    const invalidId = parsed.data.featuredMenuItemIds.find((id) => !eligibleIds.has(id));
    if (invalidId !== undefined) {
      return {
        errors: {
          featuredMenuItemIds: [
            "One or more selected featured items are not eligible. Choose visible, non-archived items from active categories.",
          ],
        },
      };
    }
  }

  try {
    await updateHomepageContent(parsed.data);
  } catch {
    return safeError("Could not save homepage content. Please try again.");
  }

  revalidatePath("/");
  revalidatePath("/admin/homepage");
  redirect("/admin/homepage?saved=1");
}

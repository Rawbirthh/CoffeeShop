"use server"; // public entry point — must defend itself

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { updateShopContact } from "@/models/shop-contact";
import { shopContactSchema, type ShopContactFormState } from "@/validations/shop-contact";

function safeError(message: string): ShopContactFormState {
  return { errors: { form: [message] } };
}

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function flattenErrors(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string[] | undefined> {
  const errors: Record<string, string[] | undefined> = {};

  for (const issue of error.issues) {
    const path = issue.path
      .map((part) => (typeof part === "number" ? String(part) : String(part)))
      .join(".");

    // Map nested hour errors to stable field keys used by the form.
    // e.g. hours.0.openTime -> hours.0.openTime
    const key = path === "" ? "form" : path;
    if (!errors[key]) errors[key] = [];
    errors[key].push(issue.message);
  }

  return errors;
}

export async function saveShopContact(
  _prev: ShopContactFormState,
  formData: FormData,
): Promise<ShopContactFormState> {
  await requireAdmin();

  const hours = Array.from({ length: 7 }, (_, dayOfWeek) => ({
    dayOfWeek,
    isClosed: formData.get(`hours.${dayOfWeek}.isClosed`),
    openTime: readText(formData, `hours.${dayOfWeek}.openTime`),
    closeTime: readText(formData, `hours.${dayOfWeek}.closeTime`),
  }));

  const parsed = shopContactSchema.safeParse({
    phone: readText(formData, "phone"),
    email: readText(formData, "email"),
    address: readText(formData, "address"),
    mapUrl: readText(formData, "mapUrl"),
    facebookUrl: readText(formData, "facebookUrl"),
    instagramUrl: readText(formData, "instagramUrl"),
    tiktokUrl: readText(formData, "tiktokUrl"),
    xUrl: readText(formData, "xUrl"),
    timezone: readText(formData, "timezone"),
    temporaryNoticeEnabled: formData.get("temporaryNoticeEnabled"),
    temporaryNotice: readText(formData, "temporaryNotice"),
    hours,
  });

  if (!parsed.success) {
    return { errors: flattenErrors(parsed.error) };
  }

  try {
    await updateShopContact(parsed.data);
  } catch {
    return safeError("Could not save contact details. Please try again.");
  }

  // Refresh the admin page and the future public contact page.
  revalidatePath("/admin/contact");
  revalidatePath("/contact");

  return { success: "Contact details saved." };
}

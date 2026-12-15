"use server"; // admin inbox mutations - every exported action requires admin

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import {
  setContactMessageArchived,
  setContactMessageRead,
} from "@/models/contact-message";
import { contactMessageIdSchema } from "@/validations/contact-message";

async function parseMessageId(formData: FormData): Promise<number | null> {
  const parsed = contactMessageIdSchema.safeParse(formData.get("id"));
  return parsed.success ? parsed.data : null;
}

export async function markContactMessageRead(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = await parseMessageId(formData);
  if (!id) return;

  try {
    await setContactMessageRead(id, true);
  } catch {
    return;
  }

  revalidatePath("/admin/messages");
  revalidatePath(`/admin/messages/${id}`);
}

export async function markContactMessageUnread(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = await parseMessageId(formData);
  if (!id) return;

  try {
    await setContactMessageRead(id, false);
  } catch {
    return;
  }

  revalidatePath("/admin/messages");
  revalidatePath(`/admin/messages/${id}`);
}

export async function archiveContactMessage(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = await parseMessageId(formData);
  if (!id) return;

  try {
    await setContactMessageArchived(id, true);
  } catch {
    return;
  }

  revalidatePath("/admin/messages");
  revalidatePath(`/admin/messages/${id}`);
}

export async function unarchiveContactMessage(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = await parseMessageId(formData);
  if (!id) return;

  try {
    await setContactMessageArchived(id, false);
  } catch {
    return;
  }

  revalidatePath("/admin/messages");
  revalidatePath(`/admin/messages/${id}`);
}

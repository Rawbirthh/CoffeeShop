"use server"; // public entry point - no requireAdmin; validates/rate-limits before DB write

import { checkContactMessageRateLimit } from "@/lib/contact-rate-limit";
import { createContactMessage } from "@/models/contact-message";
import {
  contactMessageSchema,
  type ContactMessageFormState,
} from "@/validations/contact-message";

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function safeError(message: string): ContactMessageFormState {
  return { errors: { form: [message] } };
}

function flattenErrors(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string[] | undefined> {
  const errors: Record<string, string[] | undefined> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "form";
    if (!errors[key]) errors[key] = [];
    errors[key].push(issue.message);
  }
  return errors;
}

export async function submitContactMessage(
  _prev: ContactMessageFormState,
  formData: FormData,
): Promise<ContactMessageFormState> {
  const parsed = contactMessageSchema.safeParse({
    name: readText(formData, "name"),
    email: readText(formData, "email"),
    subject: readText(formData, "subject"),
    message: readText(formData, "message"),
    website: readText(formData, "website"),
  });

  if (!parsed.success) {
    return { errors: flattenErrors(parsed.error) };
  }

  // Honeypot: bots often fill hidden fields. Pretend success without persisting.
  if (parsed.data.website !== "") {
    return { success: "Thanks for your message. We'll get back to you soon." };
  }

  if (!checkContactMessageRateLimit(parsed.data.email)) {
    return safeError("Too many messages were sent. Please try again later.");
  }

  try {
    await createContactMessage({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });
  } catch {
    return safeError("Could not send your message. Please try again.");
  }

  return { success: "Thanks for your message. We'll get back to you soon." };
}

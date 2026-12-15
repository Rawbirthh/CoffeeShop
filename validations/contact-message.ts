import { z } from "zod";

export const contactMessageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(80, "Name must be 80 characters or fewer"),
  email: z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
    z
      .string()
      .min(1, "Email is required")
      .max(254, "Email must be 254 characters or fewer")
      .email("Enter a valid email address"),
  ),
  subject: z
    .string()
    .trim()
    .max(120, "Subject must be 120 characters or fewer"),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(2000, "Message must be 2000 characters or fewer"),
  // Honeypot: real visitors leave this empty. Bots often fill every field.
  website: z.string().optional().transform((value) => (value ?? "").trim()),
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;

export type ContactMessageFormState = {
  errors?: Record<string, string[] | undefined>;
  success?: string;
} | null;

export const contactMessageIdSchema = z.coerce.number().int().positive();

export type ContactMessageIdInput = z.infer<typeof contactMessageIdSchema>;

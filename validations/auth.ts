import { z } from "zod";

// One schema per form. These rules are the single source of truth —
// the Server Action validates with this before touching the database.
export const loginSchema = z.object({
  email: z.email("Enter a valid email address").max(254),
  password: z.string().min(1, "Password is required").max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;

import { describe, expect, it } from "vitest";
import { loginSchema } from "@/validations/auth";

describe("loginSchema", () => {
  it("accepts a valid email and password", () => {
    const result = loginSchema.safeParse({
      email: "admin@example.com",
      password: "a-password",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid email before anything reaches the database", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: "a-password",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty password", () => {
    const result = loginSchema.safeParse({ email: "admin@example.com", password: "" });
    expect(result.success).toBe(false);
  });

  it("rejects missing fields entirely", () => {
    expect(loginSchema.safeParse({}).success).toBe(false);
  });
});

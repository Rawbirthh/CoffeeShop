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

  it("rejects an email longer than 254 characters", () => {
    const email = `${"a".repeat(250)}@b.co`; // 255 characters
    expect(loginSchema.safeParse({ email, password: "a-password" }).success).toBe(false);
  });

  it("rejects a password longer than 128 characters", () => {
    expect(
      loginSchema.safeParse({ email: "admin@example.com", password: "x".repeat(129) }).success,
    ).toBe(false);
  });
});

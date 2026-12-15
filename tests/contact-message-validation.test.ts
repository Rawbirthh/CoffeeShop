import { describe, expect, it } from "vitest";
import { contactMessageSchema } from "@/validations/contact-message";

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: "  Jane Coffee  ",
    email: "  JANE@Example.COM ",
    subject: "  Catering question  ",
    message: "  Hello, I would like to ask about catering options.  ",
    website: "",
    ...overrides,
  };
}

describe("contactMessageSchema", () => {
  it("accepts a valid submission and normalizes fields", () => {
    const result = contactMessageSchema.safeParse(validPayload());

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Jane Coffee");
      expect(result.data.email).toBe("jane@example.com");
      expect(result.data.subject).toBe("Catering question");
      expect(result.data.message).toBe("Hello, I would like to ask about catering options.");
      expect(result.data.website).toBe("");
    }
  });

  it("accepts an empty subject and missing honeypot value", () => {
    const result = contactMessageSchema.safeParse({
      name: "Jane",
      email: "jane@example.com",
      subject: "",
      message: "This message is long enough.",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.subject).toBe("");
      expect(result.data.website).toBe("");
    }
  });

  it("rejects missing required fields and invalid email", () => {
    const result = contactMessageSchema.safeParse({
      name: "",
      email: "not-an-email",
      subject: "",
      message: "short",
      website: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.name?.[0]).toContain("required");
      expect(errors.email?.[0]).toContain("valid email");
      expect(errors.message?.[0]).toContain("at least 10");
    }
  });

  it("rejects over-length values", () => {
    const result = contactMessageSchema.safeParse(
      validPayload({
        name: "a".repeat(81),
        subject: "s".repeat(121),
        message: "m".repeat(2001),
        email: `${"a".repeat(250)}@example.com`,
      }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.name?.[0]).toContain("80");
      expect(errors.subject?.[0]).toContain("120");
      expect(errors.message?.[0]).toContain("2000");
    }
  });
});

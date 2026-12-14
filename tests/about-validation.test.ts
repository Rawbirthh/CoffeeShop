import { describe, expect, it } from "vitest";
import { aboutContentSchema } from "@/validations/about";

function validInput(overrides: Record<string, unknown> = {}) {
  return {
    title: "Our story",
    intro: "We started with a small roaster and a big love for coffee.",
    heroImageMediaId: 10,
    missionTitle: "Our mission",
    missionBody: "Serve thoughtful coffee every day.",
    valuesTitle: "Our values",
    valuesBody: "Care, craft, community.",
    sections: [
      {
        id: 1,
        heading: "How it began",
        body: "A tiny corner shop became a neighborhood gathering place.",
        imageMediaId: 11,
        displayOrder: 0,
      },
    ],
    ...overrides,
  };
}

describe("aboutContentSchema", () => {
  it("accepts a valid about payload with sections and images", () => {
    const result = aboutContentSchema.safeParse(validInput());
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.sections).toHaveLength(1);
    expect(result.data.heroImageMediaId).toBe(10);
  });

  it("accepts empty optional fields and zero sections", () => {
    const result = aboutContentSchema.safeParse(
      validInput({
        heroImageMediaId: "",
        missionTitle: "",
        missionBody: "",
        valuesTitle: "",
        valuesBody: "",
        sections: [],
      }),
    );

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.heroImageMediaId).toBeNull();
    expect(result.data.sections).toEqual([]);
  });

  it("rejects missing title and intro", () => {
    const result = aboutContentSchema.safeParse(validInput({ title: "   ", intro: "" }));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.flatten().fieldErrors.title?.[0]).toBe("Page title is required");
    expect(result.error.flatten().fieldErrors.intro?.[0]).toBe("Introduction is required");
  });

  it("rejects over-limit text fields", () => {
    const result = aboutContentSchema.safeParse(
      validInput({
        title: "a".repeat(121),
        intro: "b".repeat(601),
        missionTitle: "c".repeat(121),
        missionBody: "d".repeat(1201),
        valuesTitle: "e".repeat(121),
        valuesBody: "f".repeat(1201),
        sections: [{ heading: "h".repeat(121), body: "x".repeat(2001), imageMediaId: 1, displayOrder: 0 }],
      }),
    );

    expect(result.success).toBe(false);
    if (result.success) return;
    const errors = result.error.flatten().fieldErrors;
    expect(errors.title?.[0]).toContain("120");
    expect(errors.intro?.[0]).toContain("600");
    expect(errors.missionTitle?.[0]).toContain("120");
    expect(errors.missionBody?.[0]).toContain("1200");
  });

  it("rejects invalid section image IDs and too many sections", () => {
    const tooMany = Array.from({ length: 9 }, (_, index) => ({
      heading: `Section ${index + 1}`,
      body: "Body",
      imageMediaId: 1,
      displayOrder: index,
    }));

    const result = aboutContentSchema.safeParse(
      validInput({
        sections: [{ heading: "Ok", body: "Body", imageMediaId: -1, displayOrder: 0 }, ...tooMany.slice(1)],
      }),
    );

    expect(result.success).toBe(false);
  });

  it("rejects more than 8 sections", () => {
    const sections = Array.from({ length: 9 }, (_, index) => ({
      heading: `Section ${index + 1}`,
      body: "Body",
      imageMediaId: null,
      displayOrder: index,
    }));

    const result = aboutContentSchema.safeParse(validInput({ sections }));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.flatten().fieldErrors.sections?.[0]).toBe("You can add up to 8 story sections");
  });

  it("rejects malformed section payload", () => {
    const result = aboutContentSchema.safeParse(
      validInput({ sections: [{ heading: "", body: "", imageMediaId: "nope", displayOrder: "x" }] }),
    );
    expect(result.success).toBe(false);
  });
});
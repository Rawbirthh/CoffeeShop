import { describe, expect, it } from "vitest";
import { pageMetadataSchema } from "@/validations/page-metadata";

const valid = {
  defaultMetaTitle: "CoffeeShop",
  defaultMetaDescription: "Fresh coffee and warm seats.",
  defaultShareImageMediaId: "",
  pages: [
    { pageKey: "home", title: "Home title", description: "Home description", socialImageMediaId: "1" },
    { pageKey: "menu", title: "", description: "", socialImageMediaId: "" },
    { pageKey: "about", title: "About us", description: "", socialImageMediaId: "" },
    { pageKey: "gallery", title: "", description: "Gallery description", socialImageMediaId: "" },
    { pageKey: "faq", title: "FAQ", description: "Common questions", socialImageMediaId: "" },
    { pageKey: "contact", title: "", description: "", socialImageMediaId: "" },
  ],
};

describe("pageMetadataSchema", () => {
  it("accepts valid default and page metadata", () => {
    const result = pageMetadataSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.defaultShareImageMediaId).toBeNull();
      expect(result.data.pages[0].socialImageMediaId).toBe(1);
      expect(result.data.pages[1].title).toBe("");
    }
  });

  it("rejects overlong title and description", () => {
    const result = pageMetadataSchema.safeParse({
      ...valid,
      defaultMetaTitle: "a".repeat(121),
      defaultMetaDescription: "b".repeat(321),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.defaultMetaTitle?.[0]).toContain("120");
      expect(result.error.flatten().fieldErrors.defaultMetaDescription?.[0]).toContain("320");
    }
  });

  it("rejects invalid page key and duplicate keys", () => {
    const badKey = pageMetadataSchema.safeParse({
      ...valid,
      pages: valid.pages.map((p, i) => (i === 0 ? { ...p, pageKey: "admin" } : p)),
    });
    expect(badKey.success).toBe(false);

    const dup = pageMetadataSchema.safeParse({
      ...valid,
      pages: valid.pages.map((p, i) => (i === 1 ? { ...p, pageKey: "home" } : p)),
    });
    expect(dup.success).toBe(false);
  });

  it("rejects invalid media ids", () => {
    const result = pageMetadataSchema.safeParse({
      ...valid,
      defaultShareImageMediaId: "-1",
      pages: valid.pages.map((p, i) => (i === 0 ? { ...p, socialImageMediaId: "1.5" } : p)),
    });
    expect(result.success).toBe(false);
  });
});

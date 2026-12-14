import { z } from "zod";

function optionalMediaId(message: string) {
  return z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return null;
    return value;
  }, z.coerce.number().int(message).positive(message).nullable());
}

function displayOrderSchema(label: string) {
  return z.coerce
    .number(`${label} must be a number`)
    .int(`${label} must be a whole number`)
    .min(0, `${label} must be 0 or greater`)
    .max(99, `${label} must be 99 or less`);
}

function requiredText(max: number, label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`);
}

function optionalText(max: number, label: string) {
  return z.string().trim().max(max, `${label} must be ${max} characters or fewer`);
}

export const aboutSectionInputSchema = z.object({
  // Existing sections include an id; new rows omit it.
  id: z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    return value;
  }, z.coerce.number().int("Invalid section id").positive("Invalid section id").optional()),
  heading: requiredText(120, "Section heading"),
  body: requiredText(2000, "Section body"),
  imageMediaId: optionalMediaId("Select a valid section image"),
  displayOrder: displayOrderSchema("Section display order"),
});

export const aboutContentSchema = z.object({
  title: requiredText(120, "Page title"),
  intro: requiredText(600, "Introduction"),
  heroImageMediaId: optionalMediaId("Select a valid hero image"),
  missionTitle: optionalText(120, "Mission title"),
  missionBody: optionalText(1200, "Mission text"),
  valuesTitle: optionalText(120, "Values title"),
  valuesBody: optionalText(1200, "Values text"),
  sections: z.array(aboutSectionInputSchema).max(8, "You can add up to 8 story sections"),
});

export type AboutSectionInput = z.infer<typeof aboutSectionInputSchema>;
export type AboutContentInput = z.infer<typeof aboutContentSchema>;
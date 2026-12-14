import { prisma } from "@/lib/prisma";
import type { AboutContentInput } from "@/validations/about";

const publicMediaSelect = {
  id: true,
  storedFilename: true,
  altText: true,
} as const;

const aboutSectionSelect = {
  id: true,
  heading: true,
  body: true,
  imageMediaId: true,
  displayOrder: true,
} as const;

const aboutContentSelect = {
  id: true,
  title: true,
  intro: true,
  heroImageMediaId: true,
  missionTitle: true,
  missionBody: true,
  valuesTitle: true,
  valuesBody: true,
  sections: {
    orderBy: [{ displayOrder: "asc" as const }, { id: "asc" as const }],
    select: aboutSectionSelect,
  },
};

const publicAboutContentSelect = {
  title: true,
  intro: true,
  missionTitle: true,
  missionBody: true,
  valuesTitle: true,
  valuesBody: true,
  heroImage: { select: publicMediaSelect },
  sections: {
    orderBy: [{ displayOrder: "asc" as const }, { id: "asc" as const }],
    select: {
      heading: true,
      body: true,
      displayOrder: true,
      imageMedia: { select: publicMediaSelect },
    },
  },
};

export type AboutSectionRecord = {
  id: number;
  heading: string;
  body: string;
  imageMediaId: number | null;
  displayOrder: number;
};

export type AboutContentRecord = {
  id: number;
  title: string;
  intro: string;
  heroImageMediaId: number | null;
  missionTitle: string;
  missionBody: string;
  valuesTitle: string;
  valuesBody: string;
  sections: AboutSectionRecord[];
};

export type PublicAboutMedia = {
  id: number;
  storedFilename: string;
  altText: string;
};

export type PublicAboutSection = {
  heading: string;
  body: string;
  displayOrder: number;
  imageMedia: PublicAboutMedia | null;
};

export type PublicAboutContent = {
  title: string;
  intro: string;
  missionTitle: string;
  missionBody: string;
  valuesTitle: string;
  valuesBody: string;
  heroImage: PublicAboutMedia | null;
  sections: PublicAboutSection[];
};

export const defaultPublicAboutContent: PublicAboutContent = {
  title: "",
  intro: "",
  missionTitle: "",
  missionBody: "",
  valuesTitle: "",
  valuesBody: "",
  heroImage: null,
  sections: [],
};

function aboutData(data: AboutContentInput) {
  return {
    title: data.title,
    intro: data.intro,
    heroImageMediaId: data.heroImageMediaId,
    missionTitle: data.missionTitle,
    missionBody: data.missionBody,
    valuesTitle: data.valuesTitle,
    valuesBody: data.valuesBody,
  };
}

export function getOrCreateAboutContent(): Promise<AboutContentRecord> {
  return prisma.aboutContent.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
    select: aboutContentSelect,
  });
}

export async function updateAboutContent(data: AboutContentInput): Promise<AboutContentRecord> {
  return prisma.$transaction(async (tx) => {
    await tx.aboutContent.upsert({
      where: { id: 1 },
      update: aboutData(data),
      create: { id: 1, ...aboutData(data) },
      select: { id: true },
    });

    // Replace-all keeps add/edit/remove/reorder simple and atomic for max 8 sections.
    await tx.aboutSection.deleteMany({ where: { aboutContentId: 1 } });

    if (data.sections.length > 0) {
      await tx.aboutSection.createMany({
        data: data.sections.map((section, index) => ({
          aboutContentId: 1,
          heading: section.heading,
          body: section.body,
          imageMediaId: section.imageMediaId,
          displayOrder: section.displayOrder ?? index,
        })),
      });
    }

    return tx.aboutContent.findUniqueOrThrow({
      where: { id: 1 },
      select: aboutContentSelect,
    });
  });
}

export async function getPublicAboutContent(): Promise<PublicAboutContent> {
  const content = await prisma.aboutContent.findUnique({
    where: { id: 1 },
    select: publicAboutContentSelect,
  });

  if (!content) return defaultPublicAboutContent;

  return {
    title: content.title,
    intro: content.intro,
    missionTitle: content.missionTitle,
    missionBody: content.missionBody,
    valuesTitle: content.valuesTitle,
    valuesBody: content.valuesBody,
    heroImage: content.heroImage,
    sections: content.sections.map((section) => ({
      heading: section.heading,
      body: section.body,
      displayOrder: section.displayOrder,
      imageMedia: section.imageMedia,
    })),
  };
}
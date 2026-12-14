import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    aboutContent: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    aboutSection: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import { getOrCreateAboutContent, getPublicAboutContent, updateAboutContent } from "@/models/about";

const sampleInput = {
  title: "Our story",
  intro: "We started small.",
  heroImageMediaId: 10,
  missionTitle: "Mission",
  missionBody: "Serve good coffee.",
  valuesTitle: "Values",
  valuesBody: "Care and craft.",
  sections: [
    { heading: "Beginning", body: "It started here.", imageMediaId: 11, displayOrder: 0 },
    { heading: "Today", body: "Still brewing.", imageMediaId: null, displayOrder: 1 },
  ],
};

describe("about model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (callback: (tx: typeof mockPrisma) => unknown) =>
      callback(mockPrisma),
    );
  });

  it("getOrCreateAboutContent upserts singleton id=1", async () => {
    mockPrisma.aboutContent.upsert.mockResolvedValue({ id: 1, sections: [] });

    await getOrCreateAboutContent();

    expect(mockPrisma.aboutContent.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        create: { id: 1 },
        update: {},
      }),
    );
  });

  it("updateAboutContent replaces sections atomically in submitted order", async () => {
    mockPrisma.aboutContent.upsert.mockResolvedValue({ id: 1 });
    mockPrisma.aboutSection.deleteMany.mockResolvedValue({ count: 2 });
    mockPrisma.aboutSection.createMany.mockResolvedValue({ count: 2 });
    mockPrisma.aboutContent.findUniqueOrThrow.mockResolvedValue({ id: 1, sections: [] });

    await updateAboutContent(sampleInput);

    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
    expect(mockPrisma.aboutContent.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        update: expect.objectContaining({ title: "Our story", heroImageMediaId: 10 }),
        create: expect.objectContaining({ id: 1, title: "Our story" }),
      }),
    );
    expect(mockPrisma.aboutSection.deleteMany).toHaveBeenCalledWith({ where: { aboutContentId: 1 } });
    expect(mockPrisma.aboutSection.createMany).toHaveBeenCalledWith({
      data: [
        {
          aboutContentId: 1,
          heading: "Beginning",
          body: "It started here.",
          imageMediaId: 11,
          displayOrder: 0,
        },
        {
          aboutContentId: 1,
          heading: "Today",
          body: "Still brewing.",
          imageMediaId: null,
          displayOrder: 1,
        },
      ],
    });
  });

  it("updateAboutContent skips createMany when there are no sections", async () => {
    mockPrisma.aboutContent.upsert.mockResolvedValue({ id: 1 });
    mockPrisma.aboutSection.deleteMany.mockResolvedValue({ count: 0 });
    mockPrisma.aboutContent.findUniqueOrThrow.mockResolvedValue({ id: 1, sections: [] });

    await updateAboutContent({ ...sampleInput, sections: [] });

    expect(mockPrisma.aboutSection.deleteMany).toHaveBeenCalledWith({ where: { aboutContentId: 1 } });
    expect(mockPrisma.aboutSection.createMany).not.toHaveBeenCalled();
  });

  it("getPublicAboutContent returns safe defaults when missing", async () => {
    mockPrisma.aboutContent.findUnique.mockResolvedValue(null);

    const result = await getPublicAboutContent();

    expect(result).toEqual({
      title: "",
      intro: "",
      missionTitle: "",
      missionBody: "",
      valuesTitle: "",
      valuesBody: "",
      heroImage: null,
      sections: [],
    });
  });

  it("getPublicAboutContent maps only public fields", async () => {
    mockPrisma.aboutContent.findUnique.mockResolvedValue({
      title: "Our story",
      intro: "Intro",
      missionTitle: "Mission",
      missionBody: "Body",
      valuesTitle: "",
      valuesBody: "",
      heroImage: { id: 1, storedFilename: "hero.webp", altText: "Hero" },
      sections: [
        {
          heading: "Beginning",
          body: "Body",
          displayOrder: 0,
          imageMedia: { id: 2, storedFilename: "a.webp", altText: "A" },
        },
      ],
    });

    const result = await getPublicAboutContent();

    expect(result.title).toBe("Our story");
    expect(result.heroImage?.storedFilename).toBe("hero.webp");
    expect(result.sections[0]).toEqual({
      heading: "Beginning",
      body: "Body",
      displayOrder: 0,
      imageMedia: { id: 2, storedFilename: "a.webp", altText: "A" },
    });
    expect((result as Record<string, unknown>).createdAt).toBeUndefined();
  });
});
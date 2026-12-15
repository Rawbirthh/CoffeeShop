import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  faqEntry: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

import {
  createFaqEntry,
  deleteFaqEntry,
  getFaqEntryById,
  getPublicFaqEntries,
  listFaqEntries,
  setFaqEntryVisible,
  updateFaqEntry,
  updateFaqEntryOrder,
} from "@/models/faq";

describe("faq model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists FAQ entries in admin order with bounds", async () => {
    prismaMock.faqEntry.findMany.mockResolvedValue([]);

    await listFaqEntries({ take: 500, skip: 5 });

    expect(prismaMock.faqEntry.findMany).toHaveBeenCalledWith({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      take: 500,
      skip: 5,
      select: {
        id: true,
        question: true,
        answer: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("gets a FAQ entry by id", async () => {
    prismaMock.faqEntry.findUnique.mockResolvedValue({ id: 7 });

    await getFaqEntryById(7);

    expect(prismaMock.faqEntry.findUnique).toHaveBeenCalledWith({
      where: { id: 7 },
      select: {
        id: true,
        question: true,
        answer: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("creates and updates FAQ entries with validated data", async () => {
    prismaMock.faqEntry.create.mockResolvedValue({ id: 1 });
    prismaMock.faqEntry.update.mockResolvedValue({ id: 1 });

    const data = {
      question: "Do you have Wi-Fi?",
      answer: "Yes.",
      isVisible: true,
      displayOrder: 2,
    };

    await createFaqEntry(data);
    expect(prismaMock.faqEntry.create).toHaveBeenCalledWith({
      data,
      select: {
        id: true,
        question: true,
        answer: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await updateFaqEntry(9, { ...data, isVisible: false });
    expect(prismaMock.faqEntry.update).toHaveBeenCalledWith({
      where: { id: 9 },
      data: { ...data, isVisible: false },
      select: {
        id: true,
        question: true,
        answer: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("toggles visibility, updates order, and deletes by id", async () => {
    prismaMock.faqEntry.update.mockResolvedValue({ id: 1 });
    prismaMock.faqEntry.delete.mockResolvedValue({ id: 1 });

    await setFaqEntryVisible(4, false);
    expect(prismaMock.faqEntry.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { isVisible: false },
      select: expect.objectContaining({ id: true, isVisible: true }),
    });

    await updateFaqEntryOrder(4, 9);
    expect(prismaMock.faqEntry.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { displayOrder: 9 },
      select: expect.objectContaining({ id: true, displayOrder: true }),
    });

    await deleteFaqEntry(4);
    expect(prismaMock.faqEntry.delete).toHaveBeenCalledWith({
      where: { id: 4 },
      select: expect.objectContaining({ id: true }),
    });
  });

  it("reads only visible public FAQ entries in saved order", async () => {
    prismaMock.faqEntry.findMany.mockResolvedValue([]);

    await getPublicFaqEntries();

    expect(prismaMock.faqEntry.findMany).toHaveBeenCalledWith({
      where: { isVisible: true },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        question: true,
        answer: true,
        displayOrder: true,
      },
    });
  });
});

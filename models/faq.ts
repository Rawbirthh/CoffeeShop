import { prisma } from "@/lib/prisma";
import type { FaqInput } from "@/validations/faq";

const faqEntrySelect = {
  id: true,
  question: true,
  answer: true,
  isVisible: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type FaqEntryRecord = {
  id: number;
  question: string;
  answer: string;
  isVisible: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

const publicFaqEntrySelect = {
  id: true,
  question: true,
  answer: true,
  displayOrder: true,
} as const;

export type PublicFaqEntry = {
  id: number;
  question: string;
  answer: string;
  displayOrder: number;
};

export function listFaqEntries({
  take = 200,
  skip = 0,
}: {
  take?: number;
  skip?: number;
} = {}) {
  return prisma.faqEntry.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    take,
    skip,
    select: faqEntrySelect,
  });
}

export function getFaqEntryById(id: number) {
  return prisma.faqEntry.findUnique({
    where: { id },
    select: faqEntrySelect,
  });
}

export function createFaqEntry(data: FaqInput) {
  return prisma.faqEntry.create({
    data: {
      question: data.question,
      answer: data.answer,
      isVisible: data.isVisible,
      displayOrder: data.displayOrder,
    },
    select: faqEntrySelect,
  });
}

export function updateFaqEntry(id: number, data: FaqInput) {
  return prisma.faqEntry.update({
    where: { id },
    data: {
      question: data.question,
      answer: data.answer,
      isVisible: data.isVisible,
      displayOrder: data.displayOrder,
    },
    select: faqEntrySelect,
  });
}

export function setFaqEntryVisible(id: number, isVisible: boolean) {
  return prisma.faqEntry.update({
    where: { id },
    data: { isVisible },
    select: faqEntrySelect,
  });
}

export function updateFaqEntryOrder(id: number, displayOrder: number) {
  return prisma.faqEntry.update({
    where: { id },
    data: { displayOrder },
    select: faqEntrySelect,
  });
}

export function deleteFaqEntry(id: number) {
  return prisma.faqEntry.delete({ where: { id }, select: faqEntrySelect });
}

// Public-safe read: visible FAQ entries only, in saved order.
export function getPublicFaqEntries() {
  return prisma.faqEntry.findMany({
    where: { isVisible: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    select: publicFaqEntrySelect,
  });
}

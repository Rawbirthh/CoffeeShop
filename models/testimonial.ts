import { prisma } from "@/lib/prisma";
import type { TestimonialInput } from "@/validations/testimonial";

const testimonialSelect = {
  id: true,
  name: true,
  quote: true,
  roleLabel: true,
  imageMediaId: true,
  isVisible: true,
  displayOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type TestimonialRecord = {
  id: number;
  name: string;
  quote: string;
  roleLabel: string;
  imageMediaId: number | null;
  isVisible: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

const publicTestimonialSelect = {
  id: true,
  name: true,
  quote: true,
  roleLabel: true,
  displayOrder: true,
  imageMedia: {
    select: {
      storedFilename: true,
      altText: true,
    },
  },
} as const;

export type PublicTestimonial = {
  id: number;
  name: string;
  quote: string;
  roleLabel: string;
  displayOrder: number;
  imageMedia: {
    storedFilename: string;
    altText: string;
  } | null;
};

export function listTestimonials({
  take = 200,
  skip = 0,
}: {
  take?: number;
  skip?: number;
} = {}) {
  return prisma.testimonial.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    take,
    skip,
    select: testimonialSelect,
  });
}

export function getTestimonialById(id: number) {
  return prisma.testimonial.findUnique({
    where: { id },
    select: testimonialSelect,
  });
}

export function createTestimonial(data: TestimonialInput) {
  return prisma.testimonial.create({
    data: {
      name: data.name,
      quote: data.quote,
      roleLabel: data.roleLabel,
      imageMediaId: data.imageMediaId,
      isVisible: data.isVisible,
      displayOrder: data.displayOrder,
    },
    select: testimonialSelect,
  });
}

export function updateTestimonial(id: number, data: TestimonialInput) {
  return prisma.testimonial.update({
    where: { id },
    data: {
      name: data.name,
      quote: data.quote,
      roleLabel: data.roleLabel,
      imageMediaId: data.imageMediaId,
      isVisible: data.isVisible,
      displayOrder: data.displayOrder,
    },
    select: testimonialSelect,
  });
}

export function setTestimonialVisible(id: number, isVisible: boolean) {
  return prisma.testimonial.update({
    where: { id },
    data: { isVisible },
    select: testimonialSelect,
  });
}

export function updateTestimonialOrder(id: number, displayOrder: number) {
  return prisma.testimonial.update({
    where: { id },
    data: { displayOrder },
    select: testimonialSelect,
  });
}

// Deletes only the testimonial row. Media rows/files are never deleted here.
export function deleteTestimonial(id: number) {
  return prisma.testimonial.delete({ where: { id }, select: testimonialSelect });
}

// Public-safe read: visible testimonials only, in saved order, with safe image fields.
export function getPublicTestimonials() {
  return prisma.testimonial.findMany({
    where: { isVisible: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    select: publicTestimonialSelect,
  });
}

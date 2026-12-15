import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    testimonial: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  createTestimonial,
  deleteTestimonial,
  getPublicTestimonials,
  getTestimonialById,
  listTestimonials,
  setTestimonialVisible,
  updateTestimonial,
  updateTestimonialOrder,
} from "@/models/testimonial";

describe("testimonial model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists testimonials in display order with explicit select", async () => {
    mockPrisma.testimonial.findMany.mockResolvedValue([]);

    await listTestimonials({ take: 50, skip: 10 });

    expect(mockPrisma.testimonial.findMany).toHaveBeenCalledWith({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      take: 50,
      skip: 10,
      select: {
        id: true,
        name: true,
        quote: true,
        roleLabel: true,
        imageMediaId: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("gets a testimonial by id", async () => {
    mockPrisma.testimonial.findUnique.mockResolvedValue(null);

    await getTestimonialById(7);

    expect(mockPrisma.testimonial.findUnique).toHaveBeenCalledWith({
      where: { id: 7 },
      select: {
        id: true,
        name: true,
        quote: true,
        roleLabel: true,
        imageMediaId: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("creates a testimonial with validated data", async () => {
    mockPrisma.testimonial.create.mockResolvedValue({ id: 1 });

    await createTestimonial({
      name: "Alex M.",
      quote: "Best latte in town.",
      roleLabel: "Regular customer",
      imageMediaId: 9,
      isVisible: true,
      displayOrder: 2,
    });

    expect(mockPrisma.testimonial.create).toHaveBeenCalledWith({
      data: {
        name: "Alex M.",
        quote: "Best latte in town.",
        roleLabel: "Regular customer",
        imageMediaId: 9,
        isVisible: true,
        displayOrder: 2,
      },
      select: {
        id: true,
        name: true,
        quote: true,
        roleLabel: true,
        imageMediaId: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("updates a testimonial with validated data", async () => {
    mockPrisma.testimonial.update.mockResolvedValue({ id: 3 });

    await updateTestimonial(3, {
      name: "Sam",
      quote: "Great coffee.",
      roleLabel: "",
      imageMediaId: null,
      isVisible: false,
      displayOrder: 4,
    });

    expect(mockPrisma.testimonial.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: {
        name: "Sam",
        quote: "Great coffee.",
        roleLabel: "",
        imageMediaId: null,
        isVisible: false,
        displayOrder: 4,
      },
      select: {
        id: true,
        name: true,
        quote: true,
        roleLabel: true,
        imageMediaId: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("toggles visibility", async () => {
    mockPrisma.testimonial.update.mockResolvedValue({ id: 4 });

    await setTestimonialVisible(4, false);

    expect(mockPrisma.testimonial.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { isVisible: false },
      select: {
        id: true,
        name: true,
        quote: true,
        roleLabel: true,
        imageMediaId: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("updates display order", async () => {
    mockPrisma.testimonial.update.mockResolvedValue({ id: 4 });

    await updateTestimonialOrder(4, 9);

    expect(mockPrisma.testimonial.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { displayOrder: 9 },
      select: {
        id: true,
        name: true,
        quote: true,
        roleLabel: true,
        imageMediaId: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("deletes only the testimonial row", async () => {
    mockPrisma.testimonial.delete.mockResolvedValue({ id: 8 });

    await deleteTestimonial(8);

    expect(mockPrisma.testimonial.delete).toHaveBeenCalledWith({
      where: { id: 8 },
      select: {
        id: true,
        name: true,
        quote: true,
        roleLabel: true,
        imageMediaId: true,
        isVisible: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("lists public testimonials with visible-only filter and safe select", async () => {
    mockPrisma.testimonial.findMany.mockResolvedValue([]);

    await getPublicTestimonials();

    expect(mockPrisma.testimonial.findMany).toHaveBeenCalledWith({
      where: { isVisible: true },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      select: {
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
      },
    });
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    contactMessage: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  countContactMessages,
  createContactMessage,
  getContactMessageById,
  listContactMessages,
  setContactMessageArchived,
  setContactMessageRead,
} from "@/models/contact-message";

describe("contact message model", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a contact message with safe defaults", async () => {
    mockPrisma.contactMessage.create.mockResolvedValue({ id: 1 });

    await createContactMessage({
      name: "Jane",
      email: "jane@example.com",
      subject: "Hello",
      message: "Test message body",
    });

    expect(mockPrisma.contactMessage.create).toHaveBeenCalledWith({
      data: {
        name: "Jane",
        email: "jane@example.com",
        subject: "Hello",
        message: "Test message body",
        isRead: false,
        isArchived: false,
      },
      select: { id: true },
    });
  });

  it("lists messages newest-first with pagination and archive filter", async () => {
    mockPrisma.contactMessage.findMany.mockResolvedValue([]);

    await listContactMessages({ take: 20, skip: 40, archived: false });

    expect(mockPrisma.contactMessage.findMany).toHaveBeenCalledWith({
      where: { isArchived: false },
      orderBy: [{ createdAt: "desc" }],
      take: 20,
      skip: 40,
      select: {
        id: true,
        name: true,
        email: true,
        subject: true,
        isRead: true,
        isArchived: true,
        createdAt: true,
      },
    });
  });

  it("counts messages with the same filter", async () => {
    mockPrisma.contactMessage.count.mockResolvedValue(3);

    const count = await countContactMessages({ archived: true });

    expect(count).toBe(3);
    expect(mockPrisma.contactMessage.count).toHaveBeenCalledWith({
      where: { isArchived: true },
    });
  });

  it("gets a message by id with full detail select", async () => {
    mockPrisma.contactMessage.findUnique.mockResolvedValue(null);

    await getContactMessageById(9);

    expect(mockPrisma.contactMessage.findUnique).toHaveBeenCalledWith({
      where: { id: 9 },
      select: {
        id: true,
        name: true,
        email: true,
        subject: true,
        isRead: true,
        isArchived: true,
        createdAt: true,
        message: true,
        updatedAt: true,
      },
    });
  });

  it("updates read and archived state explicitly", async () => {
    mockPrisma.contactMessage.update.mockResolvedValue({ id: 9, isRead: true });

    await setContactMessageRead(9, true);
    await setContactMessageArchived(9, false);

    expect(mockPrisma.contactMessage.update).toHaveBeenNthCalledWith(1, {
      where: { id: 9 },
      data: { isRead: true },
      select: { id: true, isRead: true },
    });
    expect(mockPrisma.contactMessage.update).toHaveBeenNthCalledWith(2, {
      where: { id: 9 },
      data: { isArchived: false },
      select: { id: true, isArchived: true },
    });
  });
});

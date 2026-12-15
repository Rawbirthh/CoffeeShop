import { prisma } from "@/lib/prisma";
import type { ContactMessageInput } from "@/validations/contact-message";

const contactMessageListSelect = {
  id: true,
  name: true,
  email: true,
  subject: true,
  isRead: true,
  isArchived: true,
  createdAt: true,
} as const;

const contactMessageDetailSelect = {
  ...contactMessageListSelect,
  message: true,
  updatedAt: true,
} as const;

export type ContactMessageListItem = {
  id: number;
  name: string;
  email: string;
  subject: string;
  isRead: boolean;
  isArchived: boolean;
  createdAt: Date;
};

export type ContactMessageRecord = ContactMessageListItem & {
  message: string;
  updatedAt: Date;
};

export function createContactMessage(data: Pick<ContactMessageInput, "name" | "email" | "subject" | "message">) {
  return prisma.contactMessage.create({
    data: {
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      isRead: false,
      isArchived: false,
    },
    select: { id: true },
  });
}

export function listContactMessages({
  take = 20,
  skip = 0,
  archived,
}: {
  take?: number;
  skip?: number;
  archived?: boolean;
} = {}): Promise<ContactMessageListItem[]> {
  return prisma.contactMessage.findMany({
    where: archived === undefined ? undefined : { isArchived: archived },
    orderBy: [{ createdAt: "desc" }],
    take,
    skip,
    select: contactMessageListSelect,
  });
}

export function countContactMessages({
  archived,
}: {
  archived?: boolean;
} = {}) {
  return prisma.contactMessage.count({
    where: archived === undefined ? undefined : { isArchived: archived },
  });
}

export function getContactMessageById(id: number): Promise<ContactMessageRecord | null> {
  return prisma.contactMessage.findUnique({
    where: { id },
    select: contactMessageDetailSelect,
  });
}

export function setContactMessageRead(id: number, isRead: boolean) {
  return prisma.contactMessage.update({
    where: { id },
    data: { isRead },
    select: { id: true, isRead: true },
  });
}

export function setContactMessageArchived(id: number, isArchived: boolean) {
  return prisma.contactMessage.update({
    where: { id },
    data: { isArchived },
    select: { id: true, isArchived: true },
  });
}

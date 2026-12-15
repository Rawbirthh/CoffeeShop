import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireAdmin } = vi.hoisted(() => ({
  mockRequireAdmin: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdmin: mockRequireAdmin,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/models/contact-message", () => ({
  createContactMessage: vi.fn(),
  setContactMessageRead: vi.fn(),
  setContactMessageArchived: vi.fn(),
}));

import { submitContactMessage } from "@/actions/contact-form";
import { resetContactMessageRateLimitForTests } from "@/lib/contact-rate-limit";
import {
  archiveContactMessage,
  markContactMessageRead,
  markContactMessageUnread,
  unarchiveContactMessage,
} from "@/actions/contact-message";
import {
  createContactMessage,
  setContactMessageArchived,
  setContactMessageRead,
} from "@/models/contact-message";
import { revalidatePath } from "next/cache";

function makeFormData(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

function validMessageData() {
  return makeFormData({
    name: "Jane Coffee",
    email: "jane@example.com",
    subject: "Question",
    message: "Hello, I would like to know your opening hours.",
    website: "",
  });
}

describe("submitContactMessage action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetContactMessageRateLimitForTests();
  });

  it("saves a valid message and returns a success state", async () => {
    vi.mocked(createContactMessage).mockResolvedValue({ id: 1 } as never);

    const result = await submitContactMessage(null, validMessageData());

    expect(createContactMessage).toHaveBeenCalledWith({
      name: "Jane Coffee",
      email: "jane@example.com",
      subject: "Question",
      message: "Hello, I would like to know your opening hours.",
    });
    expect(result?.success).toContain("Thanks for your message");
  });

  it("returns validation errors for invalid input and does not persist", async () => {
    const result = await submitContactMessage(
      null,
      makeFormData({
        name: "",
        email: "bad",
        subject: "",
        message: "short",
        website: "",
      }),
    );

    expect(result?.errors?.name?.[0]).toBeTruthy();
    expect(result?.errors?.email?.[0]).toContain("valid email");
    expect(result?.errors?.message?.[0]).toContain("at least 10");
    expect(createContactMessage).not.toHaveBeenCalled();
  });

  it("treats honeypot-filled submissions as a silent success and does not persist", async () => {
    const result = await submitContactMessage(
      null,
      makeFormData({
        name: "Bot",
        email: "bot@example.com",
        subject: "Spam",
        message: "Buy now buy now buy now",
        website: "https://spam.example.com",
      }),
    );

    expect(createContactMessage).not.toHaveBeenCalled();
    expect(result?.success).toContain("Thanks for your message");
  });

  it("rate-limits repeated submissions safely and does not persist extra messages", async () => {
    vi.mocked(createContactMessage).mockResolvedValue({ id: 1 } as never);

    for (let i = 0; i < 5; i++) {
      const result = await submitContactMessage(null, validMessageData());
      expect(result?.success).toContain("Thanks");
    }

    const blocked = await submitContactMessage(null, validMessageData());

    expect(createContactMessage).toHaveBeenCalledTimes(5);
    expect(blocked?.errors?.form?.[0]).toContain("Too many messages");
    expect(blocked?.errors?.form?.[0]).not.toContain("prisma");
  });

  it("returns a generic error when persistence fails", async () => {
    vi.mocked(createContactMessage).mockRejectedValue(new Error("db down"));

    const result = await submitContactMessage(null, validMessageData());

    expect(result?.errors?.form?.[0]).toContain("Could not send your message");
    expect(result?.errors?.form?.[0]).not.toContain("db down");
  });
});

describe("admin message actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ id: 1 });
  });

  it("marks a message read and revalidates inbox paths", async () => {
    vi.mocked(setContactMessageRead).mockResolvedValue({ id: 7, isRead: true } as never);

    await markContactMessageRead(makeFormData({ id: "7" }));

    expect(mockRequireAdmin).toHaveBeenCalledTimes(1);
    expect(setContactMessageRead).toHaveBeenCalledWith(7, true);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/messages");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/messages/7");
  });

  it("marks a message unread", async () => {
    vi.mocked(setContactMessageRead).mockResolvedValue({ id: 7, isRead: false } as never);

    await markContactMessageUnread(makeFormData({ id: "7" }));

    expect(setContactMessageRead).toHaveBeenCalledWith(7, false);
  });

  it("archives and unarchives a message", async () => {
    vi.mocked(setContactMessageArchived).mockResolvedValue({ id: 7, isArchived: true } as never);

    await archiveContactMessage(makeFormData({ id: "7" }));
    await unarchiveContactMessage(makeFormData({ id: "7" }));

    expect(setContactMessageArchived).toHaveBeenNthCalledWith(1, 7, true);
    expect(setContactMessageArchived).toHaveBeenNthCalledWith(2, 7, false);
  });

  it("rejects invalid ids before model updates", async () => {
    await markContactMessageRead(makeFormData({ id: "abc" }));
    await archiveContactMessage(makeFormData({ id: "-1" }));

    expect(mockRequireAdmin).toHaveBeenCalledTimes(2);
    expect(setContactMessageRead).not.toHaveBeenCalled();
    expect(setContactMessageArchived).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("does not update when admin auth fails", async () => {
    mockRequireAdmin.mockRejectedValue(new Error("unauthorized"));

    await expect(markContactMessageRead(makeFormData({ id: "7" }))).rejects.toThrow("unauthorized");
    expect(setContactMessageRead).not.toHaveBeenCalled();
  });
});

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { getContactMessageById } from "@/models/contact-message";
import {
  archiveContactMessage,
  markContactMessageRead,
  markContactMessageUnread,
  unarchiveContactMessage,
} from "@/actions/contact-message";
import { Button } from "@/components/ui/button";

type Props = {
  params: Promise<{ id: string }>;
};

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(value);
}

export default async function AdminMessageDetailPage({ params }: Props) {
  await requireAdmin(); // every admin page protects itself

  const { id } = await params;
  const messageId = Number(id);
  if (!Number.isInteger(messageId) || messageId <= 0) notFound();

  const message = await getContactMessageById(messageId);
  if (!message) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/messages"
          className="inline-flex min-h-9 items-center text-sm font-medium text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
        >
          Back to messages
        </Link>
        <p className="mt-4 text-sm font-medium text-muted-foreground">Inbox</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Message</h1>
      </div>

      <section className="rounded-lg border p-5 sm:p-6">
        <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-semibold text-foreground">{message.name}</p>
              {!message.isRead ? (
                <span className="inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  Unread
                </span>
              ) : (
                <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  Read
                </span>
              )}
              {message.isArchived ? (
                <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  Archived
                </span>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">
              <a href={`mailto:${message.email}`} className="underline decoration-border underline-offset-4 hover:text-foreground">
                {message.email}
              </a>
            </p>
            <p className="text-sm text-muted-foreground">{formatDate(message.createdAt)}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {message.isRead ? (
              <form action={markContactMessageUnread}>
                <input type="hidden" name="id" value={message.id} />
                <Button type="submit" variant="outline" size="sm">
                  Mark unread
                </Button>
              </form>
            ) : (
              <form action={markContactMessageRead}>
                <input type="hidden" name="id" value={message.id} />
                <Button type="submit" variant="outline" size="sm">
                  Mark read
                </Button>
              </form>
            )}

            {message.isArchived ? (
              <form action={unarchiveContactMessage}>
                <input type="hidden" name="id" value={message.id} />
                <Button type="submit" variant="outline" size="sm">
                  Unarchive
                </Button>
              </form>
            ) : (
              <form action={archiveContactMessage}>
                <input type="hidden" name="id" value={message.id} />
                <Button type="submit" variant="outline" size="sm">
                  Archive
                </Button>
              </form>
            )}
          </div>
        </div>

        <dl className="mt-5 space-y-4">
          <div>
            <dt className="text-sm font-medium text-foreground">Subject</dt>
            <dd className="mt-1 text-sm text-muted-foreground">
              {message.subject.trim() !== "" ? message.subject : "(No subject)"}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-foreground">Message</dt>
            <dd className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
              {message.message}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

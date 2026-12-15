import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { countContactMessages, listContactMessages } from "@/models/contact-message";

type Props = {
  searchParams: Promise<{ page?: string; view?: string }>;
};

const PAGE_SIZE = 20;

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export default async function AdminMessagesPage({ searchParams }: Props) {
  await requireAdmin(); // every admin page protects itself

  const { page, view } = await searchParams;
  const showArchived = view === "archived";
  const parsedPage = Number(page);
  const currentPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const skip = (currentPage - 1) * PAGE_SIZE;

  const [messages, total] = await Promise.all([
    listContactMessages({ take: PAGE_SIZE, skip, archived: showArchived }),
    countContactMessages({ archived: showArchived }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Inbox</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Messages</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Contact form submissions from visitors. Review messages, mark them read, or archive them.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/messages"
          className={`inline-flex min-h-9 items-center rounded-md border px-3 text-sm font-medium transition-colors ${
            !showArchived
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-background text-foreground hover:bg-accent"
          }`}
        >
          Inbox
        </Link>
        <Link
          href="/admin/messages?view=archived"
          className={`inline-flex min-h-9 items-center rounded-md border px-3 text-sm font-medium transition-colors ${
            showArchived
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-background text-foreground hover:bg-accent"
          }`}
        >
          Archived
        </Link>
      </div>

      <section className="rounded-lg border">
        <div className="border-b px-5 py-4">
          <h2 className="text-lg font-semibold text-foreground">
            {showArchived ? "Archived messages" : "Inbox messages"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {total} {total === 1 ? "message" : "messages"}
          </p>
        </div>

        {messages.length === 0 ? (
          <div className="px-5 py-10 text-sm text-muted-foreground">
            {showArchived ? "No archived messages." : "No messages yet."}
          </div>
        ) : (
          <ul className="divide-y">
            {messages.map((message) => (
              <li key={message.id}>
                <Link
                  href={`/admin/messages/${message.id}`}
                  className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`truncate text-sm ${message.isRead ? "font-medium text-foreground" : "font-semibold text-foreground"}`}>
                        {message.name}
                      </p>
                      {!message.isRead ? (
                        <span className="inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                          Unread
                        </span>
                      ) : null}
                      {message.isArchived ? (
                        <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          Archived
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">
                      {message.subject.trim() !== "" ? message.subject : "(No subject)"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{message.email}</p>
                  </div>
                  <p className="shrink-0 text-xs text-muted-foreground">{formatDate(message.createdAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between gap-3 border-t px-5 py-4 text-sm">
            <p className="text-muted-foreground">
              Page {safePage} of {totalPages}
            </p>
            <div className="flex gap-2">
              {safePage > 1 ? (
                <Link
                  href={`/admin/messages?${new URLSearchParams({
                    ...(showArchived ? { view: "archived" } : {}),
                    page: String(safePage - 1),
                  }).toString()}`}
                  className="inline-flex min-h-9 items-center rounded-md border border-input px-3 font-medium hover:bg-accent"
                >
                  Previous
                </Link>
              ) : null}
              {safePage < totalPages ? (
                <Link
                  href={`/admin/messages?${new URLSearchParams({
                    ...(showArchived ? { view: "archived" } : {}),
                    page: String(safePage + 1),
                  }).toString()}`}
                  className="inline-flex min-h-9 items-center rounded-md border border-input px-3 font-medium hover:bg-accent"
                >
                  Next
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import type { PublicAnnouncement } from "@/models/announcement";

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function isExternalHref(href: string): boolean {
  return href.startsWith("https://");
}

export function AnnouncementsSection({
  announcements,
}: {
  announcements: PublicAnnouncement[];
}) {
  if (announcements.length === 0) return null;

  return (
    <section className="space-y-7" aria-labelledby="announcements-heading">
      <div className="max-w-2xl space-y-3">
        <p className="text-sm font-medium tracking-wide text-muted-foreground">What&apos;s happening</p>
        <h2
          id="announcements-heading"
          className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          Announcements &amp; events
        </h2>
        <p className="text-sm leading-6 text-muted-foreground sm:text-base">
          News, seasonal promotions, and moments to look forward to at the coffee shop.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {announcements.map((item) => {
          const hasCta = item.ctaLabel.trim() !== "" && item.ctaHref.trim() !== "";

          return (
            <article
              key={item.id}
              className="flex h-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm"
            >
              {item.imageMedia ? (
                <div className="overflow-hidden border-b bg-muted/20">
                  <Image
                    src={mediaPath(item.imageMedia.storedFilename)}
                    alt={item.imageMedia.altText || item.title}
                    width={800}
                    height={500}
                    sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="aspect-[16/10] w-full object-cover"
                    unoptimized
                  />
                </div>
              ) : null}

              <div className="flex flex-1 flex-col p-5">
                {item.eventDateText ? (
                  <p className="text-xs font-medium tracking-wide text-muted-foreground">
                    {item.eventDateText}
                  </p>
                ) : null}

                <h3 className="mt-2 text-lg font-semibold tracking-tight text-foreground">{item.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">{item.description}</p>

                {hasCta ? (
                  isExternalHref(item.ctaHref) ? (
                    <a
                      href={item.ctaHref}
                      className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-200 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      {item.ctaLabel}
                    </a>
                  ) : (
                    <Link
                      href={item.ctaHref}
                      className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-200 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {item.ctaLabel}
                    </Link>
                  )
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

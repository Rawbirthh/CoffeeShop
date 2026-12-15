import Image from "next/image";
import type { PublicTestimonial } from "@/models/testimonial";

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

export function TestimonialsSection({
  testimonials,
}: {
  testimonials: PublicTestimonial[];
}) {
  if (testimonials.length === 0) return null;

  return (
    <section className="space-y-7" aria-labelledby="testimonials-heading">
      <div className="max-w-2xl space-y-3">
        <p className="text-sm font-medium tracking-wide text-muted-foreground">From our guests</p>
        <h2
          id="testimonials-heading"
          className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          What guests say
        </h2>
        <p className="text-sm leading-6 text-muted-foreground sm:text-base">
          A few kind words from people who make our coffee shop feel like home.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {testimonials.map((item) => {
          const imageAlt = item.imageMedia
            ? item.imageMedia.altText || `Photo of ${item.name}`
            : null;

          return (
            <figure
              key={item.id}
              className="flex h-full flex-col rounded-xl border bg-card p-6 text-card-foreground shadow-sm"
            >
              <blockquote className="flex-1 text-base leading-7 text-foreground">
                <span aria-hidden="true" className="mr-1 text-primary">
                  “
                </span>
                {item.quote}
                <span aria-hidden="true" className="ml-1 text-primary">
                  ”
                </span>
              </blockquote>

              <figcaption className="mt-6 flex items-center gap-3 border-t pt-4">
                {item.imageMedia ? (
                  <Image
                    src={mediaPath(item.imageMedia.storedFilename)}
                    alt={imageAlt ?? `Photo of ${item.name}`}
                    width={48}
                    height={48}
                    className="h-12 w-12 rounded-full border object-cover"
                    unoptimized
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-12 w-12 items-center justify-center rounded-full border bg-secondary/50 text-sm font-medium text-muted-foreground"
                  >
                    {item.name.trim().charAt(0).toUpperCase() || "G"}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{item.name}</p>
                  {item.roleLabel ? (
                    <p className="text-sm text-muted-foreground">{item.roleLabel}</p>
                  ) : null}
                </div>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}

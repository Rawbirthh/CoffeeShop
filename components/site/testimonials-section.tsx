"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";
import type { PublicTestimonial } from "@/models/testimonial";

const emptySubscribe = () => () => {};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function TestimonialCard({ item }: { item: PublicTestimonial }) {
  const imageAlt = item.imageMedia ? item.imageMedia.altText || `Photo of ${item.name}` : null;

  return (
    <figure className="flex h-full flex-col rounded-xl border bg-card p-6 text-card-foreground shadow-sm">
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
          {item.roleLabel ? <p className="text-sm text-muted-foreground">{item.roleLabel}</p> : null}
        </div>
      </figcaption>
    </figure>
  );
}

export function TestimonialsSection({ testimonials }: { testimonials: PublicTestimonial[] }) {
  const reduceMotion = useReducedMotion();
  // False on the server / first hydration, true after mount. Prevents mismatch.
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [pausedByPress, setPausedByPress] = useState(false);
  const [pausedByFocus, setPausedByFocus] = useState(false);
  const [pausedByKey, setPausedByKey] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (pressTimer.current) clearTimeout(pressTimer.current);
    };
  }, []);

  const canLoop = mounted && reduceMotion === false && testimonials.length > 1;
  const paused = pausedByPress || pausedByFocus || pausedByKey;

  if (testimonials.length === 0) return null;

  function handlePointerDown() {
    if (!canLoop) return;
    if (pressTimer.current) clearTimeout(pressTimer.current);
    // A short hold pauses the loop; releasing resumes it.
    pressTimer.current = setTimeout(() => {
      setPausedByPress(true);
    }, 350);
  }

  function clearPress() {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    setPausedByPress(false);
  }

  // Static, accessible layout when motion is reduced or there is nothing to loop.
  if (!canLoop) {
    return (
      <section className="space-y-7" aria-labelledby="testimonials-heading">
        <h2
          id="testimonials-heading"
          className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          What guests say
        </h2>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {testimonials.map((item) => (
            <TestimonialCard key={item.id} item={item} />
          ))}
        </div>
      </section>
    );
  }

  // Duration scales with item count so the pace stays readable.
  const durationSeconds = Math.max(18, testimonials.length * 8);

  return (
    <section className="space-y-7" aria-labelledby="testimonials-heading">
      <h2
        id="testimonials-heading"
        className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
      >
        What guests say
      </h2>

      {/* Marquee: moves left-to-right; a long press (hold) pauses it. */}
      <div
        className="overflow-hidden touch-pan-y rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        tabIndex={0}
        aria-label="Guest testimonials. Press and hold to pause."
        onPointerDown={handlePointerDown}
        onPointerUp={clearPress}
        onPointerLeave={clearPress}
        onPointerCancel={clearPress}
        onFocus={() => setPausedByFocus(true)}
        onBlur={() => setPausedByFocus(false)}
        onKeyDown={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            setPausedByKey((value) => !value);
          }
        }}
      >
        <div
          className="testimonial-marquee-track flex w-max motion-reduce:animate-none"
          data-paused={paused ? "true" : "false"}
          style={{ ["--marquee-duration" as string]: `${durationSeconds}s` }}
        >
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="flex shrink-0 gap-5 pr-5"
              aria-hidden={copy === 1 ? true : undefined}
            >
              {testimonials.map((item) => (
                <div
                  key={`${copy}-${item.id}`}
                  className="w-[min(22rem,calc(100vw-4rem))] shrink-0 md:w-[22rem] xl:w-[24rem]"
                >
                  <TestimonialCard item={item} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

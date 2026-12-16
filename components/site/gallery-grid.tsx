"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MOTION_EASE, MOTION_FAST, MOTION_MEDIUM } from "@/components/site/motion-tokens";
import { Stagger, StaggerItem } from "@/components/site/stagger";

export type GalleryGridItem = {
  id: number;
  src: string;
  alt: string;
  caption: string;
};

// The page stays a Server Component; only the grid + dialog need client state.
export function GalleryGrid({ items }: { items: GalleryGridItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const triggers = useRef<Array<HTMLButtonElement | null>>([]);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const current = openIndex === null ? null : items[openIndex];
  const isOpen = openIndex !== null;

  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenIndex(null);
        return;
      }
      if (event.key === "ArrowRight") {
        setOpenIndex((index) => (index === null ? null : (index + 1) % items.length));
        return;
      }
      if (event.key === "ArrowLeft") {
        setOpenIndex((index) => (index === null ? null : (index - 1 + items.length) % items.length));
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>("button, a[href]"),
      ).filter((element) => !element.hasAttribute("disabled"));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen, items.length]);

  const animation = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, scale: 0.92, y: 16 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.94, y: 8 },
      };

  return (
    <>
      <Stagger as="ul" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" step={0.1} trigger="mount">
        {items.map((item, index) => (
          <StaggerItem as="li" key={item.id}>
            <figure className="group overflow-hidden rounded-xl border bg-card text-card-foreground">
              <button
                type="button"
                ref={(node) => {
                  triggers.current[index] = node;
                }}
                onClick={() => setOpenIndex(index)}
                aria-label={`Open photo: ${item.alt}`}
                className="block w-full overflow-hidden rounded-t-xl transition-transform duration-300 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none motion-reduce:active:transform-none"
              >
                <div className="overflow-hidden bg-muted/20">
                  <Image
                    src={item.src}
                    alt={item.alt}
                    width={900}
                    height={900}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="aspect-[4/4] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.08] motion-reduce:transition-none motion-reduce:transform-none"
                    unoptimized
                  />
                </div>
              </button>
              {item.caption.trim() !== "" ? (
                <figcaption className="px-4 py-3 text-sm leading-6 text-muted-foreground">
                  {item.caption}
                </figcaption>
              ) : null}
            </figure>
          </StaggerItem>
        ))}
      </Stagger>

      <AnimatePresence>
        {current ? (
          <motion.div
            key="gallery-lightbox"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay-backdrop)] p-4 sm:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION_FAST, ease: MOTION_EASE }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setOpenIndex(null);
            }}
          >
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={current.alt}
              {...animation}
              transition={{ duration: MOTION_MEDIUM, ease: MOTION_EASE }}
              className="relative flex max-h-full w-full max-w-4xl flex-col items-center"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-background">
                <Image
                  src={current.src}
                  alt={current.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 80vw"
                  className="object-contain"
                  unoptimized
                />
              </div>
              {current.caption.trim() !== "" ? (
                <p className="mt-4 text-center text-sm text-[var(--on-image)]">{current.caption}</p>
              ) : null}

              <button
                type="button"
                ref={closeRef}
                onClick={() => setOpenIndex(null)}
                aria-label="Close photo"
                className="absolute right-0 top-0 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-background/40 text-[var(--on-image)] transition-transform duration-300 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--on-image)] motion-reduce:transition-none motion-reduce:transform-none"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>

              {items.length > 1 ? (
                <div className="mt-5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setOpenIndex((index) => (index === null ? null : (index - 1 + items.length) % items.length))}
                    aria-label="Previous photo"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-background/40 text-[var(--on-image)] transition-transform duration-300 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--on-image)] motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    <ChevronLeft aria-hidden="true" className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenIndex((index) => (index === null ? null : (index + 1) % items.length))}
                    aria-label="Next photo"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-background/40 text-[var(--on-image)] transition-transform duration-300 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--on-image)] motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    <ChevronRight aria-hidden="true" className="h-5 w-5" />
                  </button>
                </div>
              ) : null}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

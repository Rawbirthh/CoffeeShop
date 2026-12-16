import Link from "next/link";
import { ArrowRight } from "lucide-react";

// CMS-labelled CTA with press feedback, a light sweep, and an arrow shift on hover/focus.
export function CtaLink({
  href,
  label,
  variant = "primary",
}: {
  href: string;
  label: string;
  variant?: "primary" | "secondary";
}) {
  const base =
    "group relative inline-flex min-h-11 items-center justify-center gap-2 overflow-hidden rounded-md px-5 py-3 text-sm font-medium transition-transform duration-300 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:transform-none motion-reduce:active:transform-none before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:w-full before:-translate-x-full before:bg-white/15 before:transition-transform before:duration-500 hover:before:translate-x-full focus-visible:before:translate-x-full";
  const style =
    variant === "primary"
      ? "bg-primary text-primary-foreground hover:bg-primary/90"
      : "border border-border bg-background text-foreground hover:bg-secondary";
  const arrow = (
    <ArrowRight
      aria-hidden="true"
      className="relative z-10 h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5 group-focus-visible:translate-x-1.5 motion-reduce:transition-none motion-reduce:transform-none"
    />
  );

  if (href.startsWith("https://")) {
    return (
      <a href={href} className={`${base} ${style}`} target="_blank" rel="noreferrer noopener">
        <span className="relative z-10">{label}</span>
        {arrow}
      </a>
    );
  }

  return (
    <Link href={href} className={`${base} ${style}`}>
      <span className="relative z-10">{label}</span>
      {arrow}
    </Link>
  );
}

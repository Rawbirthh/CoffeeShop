"use client";

import { motion, useReducedMotion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { MOTION_EASE } from "@/components/site/motion-tokens";

// The one subtle ambient motion on the site: a quiet nudge to keep exploring.
export function ScrollCue() {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return (
      <span aria-hidden="true" className="absolute bottom-5 left-1/2 -translate-x-1/2 text-[var(--on-image-muted)]">
        <ChevronDown className="h-5 w-5" />
      </span>
    );
  }

  return (
    <motion.span
      aria-hidden="true"
      className="absolute bottom-5 left-1/2 -translate-x-1/2 text-[var(--on-image-muted)]"
      animate={{ y: [0, 6, 0] }}
      transition={{ repeat: Infinity, duration: 2.4, ease: MOTION_EASE }}
    >
      <ChevronDown className="h-5 w-5" />
    </motion.span>
  );
}

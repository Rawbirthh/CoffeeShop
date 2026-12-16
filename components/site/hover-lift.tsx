"use client";

import { motion, useReducedMotion } from "motion/react";
import { MOTION_EASE, MOTION_MEDIUM } from "@/components/site/motion-tokens";

// Hover/focus lift for linked cards. Touch devices use active: tap feedback in CSS.
export function HoverLift({
  children,
  className,
  lift = 8,
}: {
  children: React.ReactNode;
  className?: string;
  lift?: number;
}) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      whileHover={{ y: -lift }}
      transition={{ duration: MOTION_MEDIUM, ease: MOTION_EASE }}
    >
      {children}
    </motion.div>
  );
}

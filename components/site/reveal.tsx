"use client";

import { motion, useReducedMotion } from "motion/react";
import { MOTION_EASE, MOTION_SLOW, MOTION_VIEWPORT } from "@/components/site/motion-tokens";

// Gentle entrance for public sections. Reveals once, respects reduced motion.
export function Reveal({
  children,
  className,
  delay = 0,
  y = 56,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={MOTION_VIEWPORT}
      transition={{ duration: MOTION_SLOW, delay, ease: MOTION_EASE }}
    >
      {children}
    </motion.div>
  );
}

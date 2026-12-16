"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { MOTION_EASE, MOTION_SLOW } from "@/components/site/motion-tokens";

// Reveals the hero photo once, then shifts it gently as the visitor scrolls.
export function HeroMedia({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, -56]);

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className={className}>
      <motion.div
        className="relative h-full w-full"
        style={{ y }}
        initial={{ opacity: 0, scale: 1.12 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: MOTION_SLOW, ease: MOTION_EASE, delay: 0.12 }}
      >
        {children}
      </motion.div>
    </div>
  );
}

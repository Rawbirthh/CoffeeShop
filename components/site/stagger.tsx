"use client";

import { motion, useReducedMotion } from "motion/react";
import { MOTION_EASE, MOTION_SLOW, MOTION_VIEWPORT } from "@/components/site/motion-tokens";

// Small wrappers for one orchestrated entrance (the hero copy), not for every section.
export function Stagger({
  children,
  className,
  step = 0.14,
  as = "div",
  trigger = "mount",
}: {
  children: React.ReactNode;
  className?: string;
  step?: number;
  as?: "div" | "ul";
  trigger?: "mount" | "inView";
}) {
  const reduceMotion = useReducedMotion();
  const Tag = as === "ul" ? motion.ul : motion.div;

  if (reduceMotion) {
    return as === "ul" ? <ul className={className}>{children}</ul> : <div className={className}>{children}</div>;
  }

  return (
    <Tag
      className={className}
      initial="hidden"
      animate={trigger === "mount" ? "visible" : undefined}
      whileInView={trigger === "inView" ? "visible" : undefined}
      viewport={trigger === "inView" ? MOTION_VIEWPORT : undefined}
      variants={{ visible: { transition: { staggerChildren: step } } }}
    >
      {children}
    </Tag>
  );
}

export function StaggerItem({
  children,
  className,
  y = 44,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  y?: number;
  as?: "div" | "span" | "li";
}) {
  const reduceMotion = useReducedMotion();
  const Tag = as === "span" ? motion.span : as === "li" ? motion.li : motion.div;

  if (reduceMotion) {
    if (as === "span") return <span className={className}>{children}</span>;
    if (as === "li") return <li className={className}>{children}</li>;
    return <div className={className}>{children}</div>;
  }

  return (
    <Tag
      className={className}
      variants={{
        hidden: { opacity: 0, y, scale: 0.97 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: MOTION_SLOW, ease: MOTION_EASE },
        },
      }}
    >
      {children}
    </Tag>
  );
}

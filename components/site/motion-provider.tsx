"use client";

import { MotionConfig } from "motion/react";

// Public-only provider: honours the visitor's prefers-reduced-motion setting.
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

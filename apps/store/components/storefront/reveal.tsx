"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  // Seconds; stagger items in a row with index * 0.06.
  delay?: number;
};

const EASE = [0.22, 1, 0.36, 1] as const;

// Content that settles into place the first time it scrolls into view. Adapted from React Bits'
// FadeContent / AnimatedContent (reactbits.dev) with motion; skipped when the visitor prefers
// reduced motion.
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const is_reduced = useReducedMotion();
  if (is_reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.6, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

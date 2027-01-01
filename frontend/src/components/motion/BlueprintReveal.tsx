"use client";

import { motion, useReducedMotion } from "framer-motion";
import { MOTION_DURATION, MOTION_EASE, VIEWPORT_ONCE } from "@/components/motion/tokens";

export function BlueprintReveal({
  colorClass = "bg-charcoal",
  className = "",
}: {
  colorClass?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div aria-hidden="true" className={`h-[2px] w-full ${colorClass} ${className}`} />;
  }

  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: MOTION_DURATION.reveal, ease: MOTION_EASE }}
      className={`h-[2px] w-full origin-left ${colorClass} ${className}`}
    />
  );
}

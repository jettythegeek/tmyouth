"use client";

import * as React from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import {
  motionTokens,
  useShouldReduceMotion,
} from "@animate-ui/react/utils/motion";

export type StickerBadgeVariant =
  | "yellow"
  | "amber"
  | "lime"
  | "orange"
  | "ember"
  | "forest"
  | "white";
export type StickerBadgeTilt = "left" | "right" | "none";

export interface StickerBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StickerBadgeVariant;
  tilt?: StickerBadgeTilt;
  className?: string;
  children: React.ReactNode;
}

const AMBER_CLASSES = "bg-[#FEB835] text-[#13311A]";
const EMBER_CLASSES = "bg-[#D64215] text-white";

const variantClasses: Record<StickerBadgeVariant, string> = {
  yellow: AMBER_CLASSES,
  amber: AMBER_CLASSES,
  lime: "bg-[#93D35C] text-[#13311A]",
  orange: EMBER_CLASSES,
  ember: EMBER_CLASSES,
  forest: "bg-[#1C4425] text-white",
  white: "bg-white text-[#1C4425]",
};

const tiltDegrees: Record<StickerBadgeTilt, number> = {
  left: -2,
  right: 2,
  none: 0,
};

/**
 * Tilted white-bordered die-cut sticker badge with spring pop-in & playful hover straighten.
 */
export function StickerBadge({
  variant = "yellow",
  tilt = "left",
  className = "",
  children,
  ...props
}: StickerBadgeProps) {
  const reduce = useShouldReduceMotion();
  const baseRotate = tiltDegrees[tilt];

  return (
    <motion.span
      initial={reduce ? false : { opacity: 0, scale: 0.88, rotate: baseRotate * 2 }}
      whileInView={{ opacity: 1, scale: 1, rotate: baseRotate }}
      viewport={{ once: true, margin: "120px" }}
      whileHover={reduce ? undefined : { rotate: 0, scale: 1.04 }}
      transition={reduce ? { duration: 0 } : motionTokens.spring.pop}
      className={[
        "inline-flex max-w-full items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-extrabold uppercase tracking-wider",
        "ring-2 ring-white shadow-md select-none",
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...(props as HTMLMotionProps<"span">)}
    >
      {children}
    </motion.span>
  );
}

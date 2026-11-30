"use client";

import * as React from "react";
import { motion, useInView } from "motion/react";
import {
  motionTokens,
  useShouldReduceMotion,
} from "@animate-ui/react/utils/motion";

export type SparkAccentColor = "yellow" | "lime" | "orange" | "white" | "forest";

export interface SparkAccentProps {
  color?: SparkAccentColor;
  flip?: boolean;
  className?: string;
}

const strokeColors: Record<SparkAccentColor, string> = {
  yellow: "#FEB835",
  lime: "#93D35C",
  orange: "#FF5C00",
  white: "#FFFFFF",
  forest: "#1C4425",
};

/**
 * Three crisp hand-drawn radiating botanical stroke marks with Animate UI draw-in motion.
 */
export function SparkAccent({
  color = "yellow",
  flip = false,
  className = "",
}: SparkAccentProps) {
  const stroke = strokeColors[color];
  const ref = React.useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "80px" });
  const reduce = useShouldReduceMotion();

  const animateState = reduce || inView ? "visible" : "hidden";

  return (
    <motion.svg
      ref={ref}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      initial={reduce ? false : "hidden"}
      animate={animateState}
      className={[
        "size-7 shrink-0 pointer-events-none select-none",
        flip ? "-scale-x-100" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <motion.path
        d="M8.5 14.5C7.2 10.6 6.4 7.5 6 4.2"
        stroke={stroke}
        strokeWidth="3.2"
        strokeLinecap="round"
        variants={{
          hidden: { pathLength: 0, opacity: 0 },
          visible: {
            pathLength: 1,
            opacity: 1,
            transition: { duration: 0.35, ease: motionTokens.ease.draw, delay: 0.05 },
          },
        }}
      />
      <motion.path
        d="M15.2 17.8C19.6 13.1 23.4 9.5 28.5 5.8"
        stroke={stroke}
        strokeWidth="3.2"
        strokeLinecap="round"
        variants={{
          hidden: { pathLength: 0, opacity: 0 },
          visible: {
            pathLength: 1,
            opacity: 1,
            transition: { duration: 0.38, ease: motionTokens.ease.draw, delay: 0.14 },
          },
        }}
      />
      <motion.path
        d="M18.8 25.5C23.5 24.4 27.6 24.1 32 24.4"
        stroke={stroke}
        strokeWidth="3.2"
        strokeLinecap="round"
        variants={{
          hidden: { pathLength: 0, opacity: 0 },
          visible: {
            pathLength: 1,
            opacity: 1,
            transition: { duration: 0.35, ease: motionTokens.ease.draw, delay: 0.22 },
          },
        }}
      />
    </motion.svg>
  );
}

"use client";

import * as React from "react";
import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";

export interface AnimatedIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

export interface AnimatedIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: number;
}

/**
 * Triggers lucide-animated icon motion when the user hovers either the icon
 * itself or its nearest interactive ancestor (link, button, or `.group` card),
 * while respecting `prefers-reduced-motion`.
 */
export function useParentHoverTrigger(
  containerRef: React.RefObject<HTMLSpanElement | null>,
  onStart: () => void,
  onStop: () => void,
  disabled = false
) {
  const reduce = useShouldReduceMotion();
  const startRef = React.useRef(onStart);
  const stopRef = React.useRef(onStop);

  React.useEffect(() => {
    startRef.current = onStart;
    stopRef.current = onStop;
  });

  React.useEffect(() => {
    if (reduce || disabled) return;
    const node = containerRef.current;
    if (!node) return;
    const target = node.closest("a, button, [role='button'], .group");
    if (!target) return;

    const handleEnter = () => startRef.current();
    const handleLeave = () => stopRef.current();

    target.addEventListener("mouseenter", handleEnter, { passive: true });
    target.addEventListener("mouseleave", handleLeave, { passive: true });

    return () => {
      target.removeEventListener("mouseenter", handleEnter);
      target.removeEventListener("mouseleave", handleLeave);
    };
  }, [containerRef, reduce, disabled]);

  return reduce;
}

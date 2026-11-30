"use client";

import * as React from "react";
import { AnimateUIProvider } from "@animate-ui/react/provider";
import { MotionConfig } from "motion/react";

export interface MotionProviderProps {
  children: React.ReactNode;
}

export function MotionProvider({ children }: MotionProviderProps) {
  return (
    <AnimateUIProvider reducedMotion="user" tempo={1}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </AnimateUIProvider>
  );
}

"use client";

import * as React from "react";
import { Loader2 } from "@/components/icons";
import {
  Button as AnimateButton,
  type ButtonProps as AnimateButtonProps,
} from "@animate-ui/react/primitives/buttons/button";
import {
  buttonStyles,
  type ButtonSize,
  type ButtonVariant,
} from "./button-styles";

export { buttonStyles, type ButtonSize, type ButtonVariant };

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  pill?: boolean;
  hoverScale?: number;
  tapScale?: number;
  ref?: React.Ref<HTMLButtonElement>;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  pill,
  hoverScale = 1.015,
  tapScale = 0.98,
  disabled,
  className = "",
  type = "button",
  children,
  ref,
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <AnimateButton
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      hoverScale={isDisabled ? 1 : hoverScale}
      tapScale={isDisabled ? 1 : tapScale}
      className={buttonStyles({ variant, size, fullWidth, pill, className })}
      {...(props as Omit<AnimateButtonProps, "asChild" | "hoverScale" | "tapScale">)}
    >
      {loading && <Loader2 className="size-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />}
      {children}
    </AnimateButton>
  );
}

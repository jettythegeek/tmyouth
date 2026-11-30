"use client";

import * as React from "react";
import { motion } from "motion/react";
import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { AnimatedIconSwap } from "@/components/animate-ui";
import { Eye, EyeOff } from "@/components/icons";
import { baseControlClasses } from "./Input";

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  hasError?: boolean;
  ref?: React.Ref<HTMLInputElement>;
}

export function PasswordInput({
  className = "",
  hasError,
  ref,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false);
  const reduce = useShouldReduceMotion();

  return (
    <div className="relative flex w-full items-center">
      <input
        ref={ref}
        type={visible ? "text" : "password"}
        aria-invalid={hasError ? "true" : props["aria-invalid"]}
        className={[
          baseControlClasses,
          "pr-12",
          hasError ? "border-[#b42318] bg-[#fef3f2]" : "",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      />
      <motion.button
        type="button"
        aria-pressed={visible}
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((prev) => !prev)}
        whileTap={reduce ? undefined : { scale: 0.92 }}
        className="absolute right-0.5 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-forest cursor-pointer"
      >
        <AnimatedIconSwap swapKey={visible ? "visible" : "hidden"}>
          {visible ? (
            <EyeOff className="size-4.5" aria-hidden="true" />
          ) : (
            <Eye className="size-4.5" aria-hidden="true" />
          )}
        </AnimatedIconSwap>
      </motion.button>
    </div>
  );
}

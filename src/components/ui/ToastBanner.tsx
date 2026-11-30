"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "@/components/icons";
import {
  motionTokens,
  useShouldReduceMotion,
} from "@animate-ui/react/utils/motion";

export type ToastVariant = "info" | "success" | "warning" | "error";

export interface ToastBannerProps {
  variant?: ToastVariant;
  title?: string;
  message: string;
  dismissible?: boolean;
  onDismiss?: () => void;
  action?: React.ReactNode;
  className?: string;
}

const variantConfig: Record<
  ToastVariant,
  {
    container: string;
    Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
    role: "status" | "alert";
  }
> = {
  info: {
    container: "border-[#bfd7f2] bg-[#edf4fb] text-[#17355c]",
    Icon: Info,
    role: "status",
  },
  success: {
    container: "border-[#b7dfc2] bg-[#e8f5ec] text-[#14532d]",
    Icon: CheckCircle2,
    role: "status",
  },
  warning: {
    container: "border-[#f2d08a] bg-[#fef6e7] text-[#6d4e0e]",
    Icon: AlertTriangle,
    role: "alert",
  },
  error: {
    container: "border-[#f5b8b8] bg-[#fef2f2] text-[#991b1b]",
    Icon: AlertCircle,
    role: "alert",
  },
};

export function ToastBanner({
  variant = "info",
  title,
  message,
  dismissible = false,
  onDismiss,
  action,
  className = "",
}: ToastBannerProps) {
  const [dismissed, setDismissed] = React.useState(false);
  const reduce = useShouldReduceMotion();

  const { container, Icon, role } = variantConfig[variant];

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };

  return (
    <AnimatePresence initial={true}>
      {!dismissed && (
        <motion.div
          role={role}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: motionTokens.scale.toast }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={
            reduce
              ? { opacity: 0, transition: { duration: 0.12 } }
              : {
                  opacity: 0,
                  y: -6,
                  scale: motionTokens.scale.toast,
                  transition: motionTokens.transition.dismiss,
                }
          }
          transition={reduce ? { duration: 0.14 } : motionTokens.spring.toast}
          className={[
            "flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm shadow-xs",
            container,
            className,
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <Icon className="mt-0.5 size-5 shrink-0" aria-hidden={true} />
          <div className="min-w-0 flex-1">
            {title && <p className="font-semibold leading-snug">{title}</p>}
            <p className={title ? "mt-0.5 leading-relaxed opacity-95" : "font-medium leading-relaxed"}>
              {message}
            </p>
            {action && <div className="mt-2.5">{action}</div>}
          </div>
          {dismissible && (
            <motion.button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss notification"
              whileTap={reduce ? undefined : { scale: 0.92 }}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-black/5 cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </motion.button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

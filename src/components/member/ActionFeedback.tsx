"use client";

import { ToastBanner } from "@/components/ui/ToastBanner";
import type { ActionState } from "./actionTypes";

export function ActionFeedback({
  state,
  className = "",
}: {
  state: ActionState;
  className?: string;
}) {
  if (state.status === "idle" || !state.message) {
    return null;
  }

  return (
    <ToastBanner
      variant={state.status === "success" ? "success" : "error"}
      message={state.message}
      className={className}
    />
  );
}

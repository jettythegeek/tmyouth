"use client";

import * as React from "react";
import { Download } from "@/components/icons";
import { usePwa } from "./PwaProvider";

export function InstallAppButton({
  className = "",
  label = "Install App",
}: {
  className?: string;
  label?: string;
}) {
  const { canInstall, installPending, installStatus, triggerInstall } = usePwa();

  if (!canInstall) {
    return null;
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        aria-disabled={installPending ? "true" : undefined}
        onClick={() => void triggerInstall()}
        className={[
          "inline-flex min-h-10 items-center gap-2 rounded-full border border-lime/40 bg-lime/15 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-lime/25 focus-visible:outline-2 focus-visible:outline-white cursor-pointer",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Download className="size-3.5 shrink-0 text-lime" aria-hidden="true" />
        <span>{installPending ? "Installing..." : label}</span>
      </button>
      {installStatus && (
        <span role="status" className="text-[11px] text-lime">
          {installStatus}
        </span>
      )}
    </div>
  );
}

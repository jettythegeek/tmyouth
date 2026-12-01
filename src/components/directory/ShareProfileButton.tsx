"use client";

import * as React from "react";
import { Check, Share2 } from "@/components/icons";
import { Button } from "@/components/ui";

export interface ShareProfileButtonProps {
  memberName: string;
  size?: "sm" | "md";
}

export function ShareProfileButton({
  memberName,
  size = "sm",
}: ShareProfileButtonProps) {
  const [copied, setCopied] = React.useState(false);

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (!url) return;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${memberName} — TPYA Member Profile`,
          url,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard copy
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      } catch {
        // Ignore clipboard denial
      }
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      onClick={handleShare}
      aria-live="polite"
    >
      {copied ? (
        <>
          <Check className="size-4 shrink-0 text-forest" aria-hidden="true" />
          <span>Link Copied</span>
        </>
      ) : (
        <>
          <Share2 className="size-4 shrink-0" aria-hidden="true" />
          <span>Share</span>
        </>
      )}
    </Button>
  );
}

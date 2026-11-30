"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Share2 } from "@/components/icons";
import { motionTokens, useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { Button } from "@/components/ui";

export interface ShareButtonProps {
  title: string;
}

export function ShareButton({ title }: ShareButtonProps) {
  const [statusMessage, setStatusMessage] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const reduce = useShouldReduceMotion();

  const handleShare = React.useCallback(async () => {
    const url = window.location.href;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
        setStatusMessage("Shared announcement.");
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setStatusMessage("Announcement link copied to clipboard.");
      window.setTimeout(() => {
        setCopied(false);
        setStatusMessage("");
      }, 2500);
    } catch {
      setStatusMessage("Copy the address bar URL to share this announcement.");
    }
  }, [title]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="outline" size="sm" onClick={handleShare}>
        <AnimatePresence mode="wait" initial={false}>
          {copied ? (
            <motion.span
              key="copied"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              transition={reduce ? { duration: 0.1 } : motionTokens.spring.checkPop}
              className="inline-flex"
            >
              <Check className="size-4 text-forest" aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="share"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              transition={reduce ? { duration: 0.1 } : motionTokens.transition.swap}
              className="inline-flex"
            >
              <Share2 className="size-4" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
        <span>{copied ? "Link copied" : "Share notice"}</span>
      </Button>
      <span role="status" aria-live="polite" className="text-xs font-medium text-forest">
        {statusMessage}
      </span>
    </div>
  );
}

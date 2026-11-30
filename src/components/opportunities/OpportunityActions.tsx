"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatedIconSwap } from "@/components/animate-ui";
import { Bookmark, BookmarkCheck, Check, Share2 } from "@/components/icons";
import { toggleSaveOpportunityAction } from "@/app/opportunities/actions";
import { Button, buttonStyles, ToastBanner } from "@/components/ui";

export interface OpportunityActionsProps {
  opportunityId: string;
  slug: string;
  title: string;
  initialSaved: boolean;
  isLoggedIn: boolean;
}

export function OpportunityActions({
  opportunityId,
  slug,
  title,
  initialSaved,
  isLoggedIn,
}: OpportunityActionsProps) {
  const [saved, setSaved] = React.useState(initialSaved);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [statusVariant, setStatusVariant] = React.useState<"info" | "success" | "error">(
    "info",
  );
  const [showLoginPrompt, setShowLoginPrompt] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const handleToggleSave = () => {
    setStatusMessage(null);
    setShowLoginPrompt(false);

    if (!isLoggedIn) {
      setShowLoginPrompt(true);
      setStatusVariant("info");
      setStatusMessage("Sign in to save this opportunity to your member portal.");
      return;
    }

    startTransition(async () => {
      const result = await toggleSaveOpportunityAction(opportunityId, slug);
      if (result.requiresAuth) {
        setShowLoginPrompt(true);
        setStatusVariant("info");
        setStatusMessage(result.message);
        return;
      }
      if (!result.ok) {
        setStatusVariant("error");
        setStatusMessage(result.message);
        return;
      }
      setSaved(result.saved);
      setStatusVariant("success");
      setStatusMessage(result.message);
    });
  };

  const handleShare = async () => {
    setShowLoginPrompt(false);
    const shareUrl = window.location.href;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${title} — TPYA Opportunities`,
          text: `Check out this opportunity on TPYA: ${title}`,
          url: shareUrl,
        });
        setStatusVariant("success");
        setStatusMessage("Share sheet opened.");
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const temp = document.createElement("textarea");
        temp.value = shareUrl;
        temp.setAttribute("readonly", "");
        temp.style.position = "absolute";
        temp.style.left = "-9999px";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
      }
      setCopied(true);
      setStatusVariant("success");
      setStatusMessage("Opportunity link copied to clipboard.");
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setStatusVariant("error");
      setStatusMessage("Unable to copy link. Please copy the address from your browser.");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          type="button"
          variant={saved ? "secondary" : "outline"}
          aria-pressed={saved}
          loading={isPending}
          onClick={handleToggleSave}
          className="w-full sm:w-auto"
        >
          <AnimatedIconSwap swapKey={saved ? "saved" : "unsaved"}>
            {saved ? (
              <BookmarkCheck className="size-4 shrink-0 text-forest" aria-hidden="true" />
            ) : (
              <Bookmark className="size-4 shrink-0" aria-hidden="true" />
            )}
          </AnimatedIconSwap>
          <span>{saved ? "Saved" : "Save Opportunity"}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={handleShare}
          className="w-full sm:w-auto"
        >
          <AnimatedIconSwap swapKey={copied ? "copied" : "share"}>
            {copied ? (
              <Check className="size-4 shrink-0 text-forest" aria-hidden="true" />
            ) : (
              <Share2 className="size-4 shrink-0" aria-hidden="true" />
            )}
          </AnimatedIconSwap>
          <span>{copied ? "Link Copied" : "Share"}</span>
        </Button>
      </div>

      {statusMessage && (
        <ToastBanner
          variant={statusVariant}
          message={statusMessage}
          action={
            showLoginPrompt ? (
              <Link
                href={`/login?next=${encodeURIComponent(`/opportunities/${slug}`)}`}
                className={buttonStyles({ variant: "primary", size: "sm" })}
              >
                Sign in to Save
              </Link>
            ) : undefined
          }
        />
      )}
    </div>
  );
}

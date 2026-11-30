"use client";

import * as React from "react";
import { AnimatedIconSwap } from "@/components/animate-ui";
import { Bookmark, BookmarkCheck } from "@/components/icons";
import { toggleSaveOpportunityAction } from "@/app/member/opportunities/actions";
import { Button } from "@/components/ui/Button";

export interface SaveOpportunityButtonProps {
  opportunityId: string;
  initialSaved: boolean;
  labelWhenSaved?: string;
  labelWhenUnsaved?: string;
  className?: string;
}

export function SaveOpportunityButton({
  opportunityId,
  initialSaved,
  labelWhenSaved = "Saved",
  labelWhenUnsaved = "Save",
  className = "",
}: SaveOpportunityButtonProps) {
  const [saved, setSaved] = React.useState(initialSaved);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const handleToggle = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await toggleSaveOpportunityAction(opportunityId, saved);
      if (res.ok) {
        setSaved(res.saved);
      } else {
        setErrorMsg(res.message || "Unable to update saved state.");
      }
    });
  };

  return (
    <div className={["flex flex-col gap-1", className].filter(Boolean).join(" ")}>
      <Button
        type="button"
        variant={saved ? "secondary" : "outline"}
        size="sm"
        loading={isPending}
        onClick={handleToggle}
        aria-pressed={saved}
        className="w-full sm:w-auto"
      >
        <AnimatedIconSwap swapKey={saved ? "saved" : "unsaved"}>
          {saved ? (
            <BookmarkCheck className="size-4 shrink-0 text-forest" aria-hidden="true" />
          ) : (
            <Bookmark className="size-4 shrink-0" aria-hidden="true" />
          )}
        </AnimatedIconSwap>
        <span>{saved ? labelWhenSaved : labelWhenUnsaved}</span>
      </Button>
      {errorMsg && (
        <p role="alert" className="text-xs text-[#b42318]">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

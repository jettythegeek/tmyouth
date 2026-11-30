"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Reveal } from "@/components/animate-ui";
import { AlertTriangle, RefreshCw } from "@/components/icons";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

export default function MemberError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Member portal error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl py-8">
      <Reveal inView={false} offset={14} zoom>
        <Card>
        <CardContent className="space-y-4 text-center sm:p-8">
          <div
            className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#fef2f2] text-[#b42318]"
            aria-hidden="true"
          >
            <AlertTriangle className="size-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold text-ink">
              Something went wrong
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              We could not load this section of the Member Portal right now.
              Please try again or return to your dashboard.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
            <Button type="button" onClick={reset}>
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>Try Again</span>
            </Button>
            <Link
              href="/member/dashboard"
              className={buttonStyles({ variant: "outline" })}
            >
              Back to Dashboard
            </Link>
          </div>
        </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}

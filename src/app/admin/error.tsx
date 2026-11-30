"use client";

import * as React from "react";
import Link from "next/link";
import { Reveal } from "@/components/animate-ui";
import { AlertTriangle, RefreshCw } from "@/components/icons";
import { Button, Card, CardContent, buttonStyles } from "@/components/ui";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Admin portal error:", error);
  }, [error]);

  return (
    <Reveal inView={false} offset={14} zoom>
      <Card className="border-[#f5b8b8] bg-[#fffafa]">
      <CardContent className="space-y-4 p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <div
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#fef2f2] text-[#991b1b]"
            aria-hidden="true"
          >
            <AlertTriangle className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="font-display text-xl font-bold text-ink">
              Something went wrong in the Admin Portal
            </h1>
            <p className="text-sm text-muted break-words leading-relaxed">
              {error.message || "An unexpected error occurred while loading this module."}
            </p>
            {error.digest && (
              <p className="text-xs text-muted break-all">Reference: {error.digest}</p>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
          <Button type="button" onClick={() => reset()} className="w-full sm:w-auto">
            <RefreshCw className="size-4" aria-hidden="true" />
            <span>Try Again</span>
          </Button>
          <Link
            href="/admin/overview"
            className={buttonStyles({ variant: "outline", className: "w-full sm:w-auto" })}
          >
            Back to Overview
          </Link>
        </div>
      </CardContent>
      </Card>
    </Reveal>
  );
}

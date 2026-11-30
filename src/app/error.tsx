"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Reveal } from "@/components/animate-ui";
import { AlertTriangle, Home, RefreshCw } from "@/components/icons";
import { Button, Card, CardContent, buttonStyles } from "@/components/ui";

export default function RootError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[70dvh] w-full max-w-xl items-center px-4 py-12 sm:px-6"
    >
      <Reveal inView={false} offset={14} zoom className="w-full">
        <Card className="w-full">
        <CardContent className="space-y-5 p-6 text-center sm:p-8">
          <div
            className="mx-auto flex size-13 items-center justify-center rounded-full bg-[#fef2f2] text-[#b42318]"
            aria-hidden="true"
          >
            <AlertTriangle className="size-6" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-ink">
              Something went wrong
            </h1>
            <p className="text-sm leading-relaxed text-muted">
              We hit an unexpected issue loading this page. Please try again or
              return to the TPYA homepage.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button type="button" variant="primary" onClick={() => retry()}>
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>Try Again</span>
            </Button>
            <Link href="/" className={buttonStyles({ variant: "outline" })}>
              <Home className="size-4" aria-hidden="true" />
              <span>Return Home</span>
            </Link>
          </div>
        </CardContent>
        </Card>
      </Reveal>
    </main>
  );
}

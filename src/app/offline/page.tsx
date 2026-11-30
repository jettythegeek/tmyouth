"use client";

import * as React from "react";
import Link from "next/link";
import { Home, RefreshCw, ShieldCheck } from "@/components/icons";
import { TpyaBrandMark } from "@/components/layout/TpyaBrandMark";
import { Button, Card, CardContent, buttonStyles } from "@/components/ui";

export default function OfflinePage() {
  const [isOnline, setIsOnline] = React.useState(false);

  React.useEffect(() => {
    const syncStatus = () => setIsOnline(navigator.onLine);
    syncStatus();
    window.addEventListener("online", syncStatus);
    window.addEventListener("offline", syncStatus);
    return () => {
      window.removeEventListener("online", syncStatus);
      window.removeEventListener("offline", syncStatus);
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-12 text-ink">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <TpyaBrandMark />
        </div>

        <Card className="overflow-hidden border-border shadow-sm">
          <CardContent className="space-y-5 p-6 text-center sm:p-8">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-soft text-forest">
              <ShieldCheck className="size-7" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                {isOnline ? "Connection Restored" : "You're Currently Offline"}
              </h1>
              <p className="text-sm leading-relaxed text-muted">
                {isOnline
                  ? "Your internet connection is back. Tap below to reload the latest TPYA updates."
                  : "This page hasn't been saved for offline viewing yet. Any pages you recently visited — including announcements, opportunities, events, and your member card — remain accessible offline."}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Button
                type="button"
                variant="primary"
                onClick={() => window.location.reload()}
              >
                <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
                <span>{isOnline ? "Reload Page" : "Try Again"}</span>
              </Button>
              <Link
                href="/"
                className={buttonStyles({ variant: "outline" })}
              >
                <Home className="size-4 shrink-0" aria-hidden="true" />
                <span>Go to Home</span>
              </Link>
            </div>

            <div className="border-t border-border pt-4">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted">
                Quick Links (Cached Pages)
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                {[
                  { href: "/announcements", label: "Announcements" },
                  { href: "/opportunities", label: "Opportunities" },
                  { href: "/events", label: "Events" },
                  { href: "/marketplace", label: "Marketplace" },
                  { href: "/member/membership", label: "Digital ID Card" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex min-h-9 items-center rounded-full border border-border bg-canvas px-3 py-1 font-medium text-forest transition-colors hover:bg-soft"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import Link from "next/link";
import { Reveal } from "@/components/animate-ui";
import { ShieldAlert, ArrowLeft } from "@/components/icons";
import { Badge, Card, CardContent, buttonStyles } from "@/components/ui";

export interface AccessDeniedPanelProps {
  title?: string;
  description?: string;
  requiredPermission?: string;
  confidentialNotice?: string;
  backHref?: string;
  backLabel?: string;
}

export function AccessDeniedPanel({
  title = "403 — Restricted Administrative Module",
  description = "Your current officer role does not include the permission required to view or manage this module.",
  requiredPermission,
  confidentialNotice,
  backHref = "/admin/overview",
  backLabel = "Return to Admin Overview",
}: AccessDeniedPanelProps) {
  return (
    <Reveal inView={false} offset={14} zoom>
      <Card className="border-[#f5b8b8] bg-[#fffafa]">
        <CardContent className="space-y-4 p-5 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div
              className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#fef2f2] text-[#991b1b] border border-[#f5b8b8]"
              aria-hidden="true"
            >
              <ShieldAlert className="size-6" />
            </div>
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="danger">403 Forbidden</Badge>
                {requiredPermission && (
                  <Badge variant="neutral">Requires: {requiredPermission}</Badge>
                )}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-ink">
                {title}
              </h1>
              <p className="text-sm sm:text-base text-muted leading-relaxed">
                {description}
              </p>
              {confidentialNotice && (
                <div className="rounded-xl border border-[#f2d08a] bg-[#fef6e7] p-3.5 text-sm text-[#6d4e0e]">
                  {confidentialNotice}
                </div>
              )}
              <div className="pt-2">
                <Link
                  href={backHref}
                  className={buttonStyles({
                    variant: "outline",
                    size: "md",
                    className: "w-full sm:w-auto",
                  })}
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  <span>{backLabel}</span>
                </Link>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Reveal>
  );
}

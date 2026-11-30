import * as React from "react";
import { Reveal } from "@/components/animate-ui";
import { ShieldAlert } from "@/components/icons";
import { Badge } from "./Badge";

export interface FeatureGateNoticeProps {
  title: string;
  description: string;
  phaseLabel?: string;
  statusLabel?: string;
  action?: React.ReactNode;
  className?: string;
}

export function FeatureGateNotice({
  title,
  description,
  phaseLabel = "Phase 2 / 3 Module",
  statusLabel = "Pending Association Approval",
  action,
  className = "",
}: FeatureGateNoticeProps) {
  return (
    <Reveal offset={14} zoom>
      <section
        aria-label={title}
        className={[
          "rounded-2xl border border-gold/45 bg-[#fcf8ee] p-5 sm:p-6 text-ink shadow-xs",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
          <div
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#f5e7c2] text-[#6d4e0e]"
            aria-hidden="true"
          >
            <ShieldAlert className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="gold">{phaseLabel}</Badge>
              <Badge variant="neutral">{statusLabel}</Badge>
            </div>
            <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
            <p className="text-sm text-muted leading-relaxed">{description}</p>
            {action && <div className="pt-1">{action}</div>}
          </div>
        </div>
      </section>
    </Reveal>
  );
}

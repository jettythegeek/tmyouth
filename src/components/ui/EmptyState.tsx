import * as React from "react";
import { Reveal } from "@/components/animate-ui";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <Reveal offset={12} zoom>
      <div
        className={[
          "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface/80 px-5 py-10 text-center sm:px-8 sm:py-12",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {icon && (
          <div
            className="mb-3 flex size-12 items-center justify-center rounded-full bg-soft text-forest"
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
        <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
        {description && (
          <p className="mt-1.5 max-w-md text-sm text-muted leading-relaxed">{description}</p>
        )}
        {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
      </div>
    </Reveal>
  );
}

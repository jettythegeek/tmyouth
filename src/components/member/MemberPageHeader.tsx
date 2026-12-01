import type { ReactNode } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/Breadcrumbs";

export interface MemberPageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
}

export function MemberPageHeader({
  title,
  description,
  breadcrumbs,
  actions,
}: MemberPageHeaderProps) {
  return (
    <header className="space-y-2 border-b border-border pb-3 sm:space-y-3 sm:pb-4">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="hidden sm:block">
          <Breadcrumbs items={breadcrumbs} />
        </div>
      )}
      <div className="flex items-center justify-between gap-2 sm:items-end">
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="font-display text-xl font-bold tracking-tight text-ink sm:text-3xl break-words">
            {title}
          </h1>
          {description && (
            <p className="hidden max-w-2xl text-sm text-muted leading-relaxed sm:block sm:text-base">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

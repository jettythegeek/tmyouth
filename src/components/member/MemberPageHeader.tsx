import type { ReactNode } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/Breadcrumbs";
import { Reveal } from "@/components/animate-ui";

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
    <Reveal inView={false} offset={10} asChild>
      <header className="space-y-3 border-b border-border pb-4">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <Breadcrumbs items={breadcrumbs} />
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl break-words">
              {title}
            </h1>
            {description && (
              <p className="max-w-2xl text-sm text-muted leading-relaxed sm:text-base">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:shrink-0 sm:flex-row sm:flex-wrap sm:items-center">
              {actions}
            </div>
          )}
        </div>
      </header>
    </Reveal>
  );
}

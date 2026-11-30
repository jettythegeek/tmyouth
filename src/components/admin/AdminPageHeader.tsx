import * as React from "react";
import { Breadcrumbs, type BreadcrumbItem, ToastBanner } from "@/components/ui";
import { Reveal } from "@/components/animate-ui";

export interface AdminPageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  badges?: React.ReactNode;
  successMessage?: string;
  errorMessage?: string;
}

export function AdminPageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  badges,
  successMessage,
  errorMessage,
}: AdminPageHeaderProps) {
  return (
    <Reveal inView={false} offset={10} asChild>
      <header className="space-y-4">
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            {badges && <div className="flex flex-wrap items-center gap-2">{badges}</div>}
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink break-words">
              {title}
            </h1>
            {description && (
              <p className="max-w-3xl text-sm sm:text-base text-muted leading-relaxed">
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

        {successMessage && (
          <ToastBanner variant="success" message={successMessage} dismissible />
        )}
        {errorMessage && (
          <ToastBanner variant="error" message={errorMessage} dismissible />
        )}
      </header>
    </Reveal>
  );
}

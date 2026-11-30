import * as React from "react";
import {
  Breadcrumbs,
  type BreadcrumbItem,
  SparkAccent,
  ToastBanner,
} from "@/components/ui";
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
        {breadcrumbs && breadcrumbs.length > 0 && (
          <Breadcrumbs items={breadcrumbs} />
        )}

        <div className="relative overflow-hidden rounded-3xl bg-[#1C4425] p-5 text-white shadow-sm sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-[#93D35C]/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-1/3 size-40 rounded-full bg-[#D64215]/18 blur-2xl"
          />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              {badges && (
                <div className="flex flex-wrap items-center gap-2 [&>*]:border-white/20">
                  {badges}
                </div>
              )}
              <div className="flex items-start gap-2">
                <h1 className="min-w-0 font-display text-2xl font-extrabold tracking-tight text-white break-words sm:text-3xl">
                  {title}
                </h1>
                <SparkAccent
                  color="lime"
                  className="-mt-1 hidden size-5 shrink-0 sm:block"
                />
              </div>
              {description && (
                <p className="max-w-3xl font-sans text-sm leading-relaxed text-[#E5F0D5] sm:text-base">
                  {description}
                </p>
              )}
            </div>
            {actions && (
              <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:shrink-0 sm:flex-row sm:flex-wrap sm:items-center [&_a]:bg-white/95 [&_a]:text-[#1C4425] [&_a]:border-white/30 [&_a]:hover:bg-white">
                {actions}
              </div>
            )}
          </div>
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

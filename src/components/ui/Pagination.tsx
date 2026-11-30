import Link from "next/link";
import { ChevronLeft, ChevronRight } from "@/components/icons";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  basePath?: string;
  searchParams?: Record<string, string | string[] | undefined>;
  pageParam?: string;
  onPageChange?: (page: number) => void;
  className?: string;
}

function buildPageHref(
  basePath: string,
  page: number,
  pageParam: string,
  searchParams?: Record<string, string | string[] | undefined>
): string {
  const params = new URLSearchParams();
  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (key === pageParam || value === undefined) continue;
      if (Array.isArray(value)) {
        for (const item of value) params.append(key, item);
      } else {
        params.set(key, value);
      }
    }
  }
  if (page > 1) {
    params.set(pageParam, String(page));
  }
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

function getVisiblePages(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function Pagination({
  currentPage,
  totalPages,
  basePath = "",
  searchParams,
  pageParam = "page",
  onPageChange,
  className = "",
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const safeCurrent = Math.max(1, Math.min(currentPage, totalPages));
  const pages = getVisiblePages(safeCurrent, totalPages);

  const renderControl = (
    page: number,
    label: React.ReactNode,
    ariaLabel: string,
    isCurrent = false,
    disabled = false,
    extraClass = ""
  ) => {
    const baseClasses = [
      "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border px-3 text-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 motion-safe:active:scale-[0.96]",
      isCurrent
        ? "border-forest bg-forest text-white shadow-xs"
        : "border-border bg-surface text-ink hover:bg-soft hover:border-forest/30",
      disabled ? "pointer-events-none opacity-45" : "",
      extraClass,
    ]
      .filter(Boolean)
      .join(" ");

    if (disabled) {
      return (
        <span aria-disabled="true" className={baseClasses}>
          {label}
        </span>
      );
    }

    if (onPageChange) {
      return (
        <button
          type="button"
          onClick={() => onPageChange(page)}
          aria-label={ariaLabel}
          aria-current={isCurrent ? "page" : undefined}
          className={`${baseClasses} cursor-pointer`}
        >
          {label}
        </button>
      );
    }

    return (
      <Link
        href={buildPageHref(basePath, page, pageParam, searchParams)}
        aria-label={ariaLabel}
        aria-current={isCurrent ? "page" : undefined}
        className={baseClasses}
      >
        {label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Pagination"
      data-nowrap="true"
      className={["flex flex-nowrap items-center justify-between gap-2 sm:justify-center", className]
        .filter(Boolean)
        .join(" ")}
    >
      {renderControl(
        safeCurrent - 1,
        <>
          <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
          <span className="ml-1">Prev</span>
        </>,
        "Previous page",
        false,
        safeCurrent <= 1,
        "shrink-0 whitespace-nowrap"
      )}

      <span className="min-w-0 text-center text-xs font-medium text-muted sm:hidden">
        Page {safeCurrent} of {totalPages}
      </span>

      <ul className="hidden items-center gap-1.5 sm:flex">
        {pages.map((item, idx) =>
          item === "ellipsis" ? (
            <li key={`ellipsis-${idx}`} className="px-2 text-muted" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={item}>
              {renderControl(
                item,
                item,
                `Page ${item}`,
                item === safeCurrent,
                false
              )}
            </li>
          )
        )}
      </ul>

      {renderControl(
        safeCurrent + 1,
        <>
          <span className="mr-1">Next</span>
          <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
        </>,
        "Next page",
        false,
        safeCurrent >= totalPages,
        "shrink-0 whitespace-nowrap"
      )}
    </nav>
  );
}

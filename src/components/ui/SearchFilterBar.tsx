"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, X } from "@/components/icons";
import { Button } from "./Button";
import { buttonStyles } from "./button-styles";
import { Input } from "./Input";
import { Select, type SelectOption } from "./Select";

export interface SearchFilterSelect {
  name: string;
  label: string;
  value: string;
  options: SelectOption[];
}

export interface SearchFilterTextInput {
  name: string;
  label: string;
  value: string;
  placeholder: string;
}

export interface SearchFilterCheckbox {
  name: string;
  label: string;
  checked: boolean;
  value?: string;
}

export interface SearchFilterHiddenField {
  name: string;
  value: string;
}

export interface SearchFilterConfig {
  action: string;
  title: string;
  searchName?: string;
  searchValue: string;
  searchPlaceholder: string;
  searchLabel: string;
  selects?: SearchFilterSelect[];
  textInputs?: SearchFilterTextInput[];
  checkboxes?: SearchFilterCheckbox[];
  hiddenFields?: SearchFilterHiddenField[];
  resetHref: string;
  submitLabel?: string;
}

interface SearchFilterContextValue {
  open: boolean;
  toggle: () => void;
  close: () => void;
  activeCount: number;
  panelId: string;
  config: SearchFilterConfig;
}

const SearchFilterContext = React.createContext<SearchFilterContextValue | null>(
  null,
);

function useSearchFilterContext() {
  const ctx = React.useContext(SearchFilterContext);
  if (!ctx) {
    throw new Error(
      "SearchToggleButton and SearchFilterPanel must be rendered inside SearchFilterGroup.",
    );
  }
  return ctx;
}

export interface SearchFilterGroupProps extends SearchFilterConfig {
  children: React.ReactNode;
}

export function SearchFilterGroup({
  action,
  title,
  searchName = "q",
  searchValue,
  searchPlaceholder,
  searchLabel,
  selects = [],
  textInputs = [],
  checkboxes = [],
  hiddenFields = [],
  resetHref,
  submitLabel = "Search",
  children,
}: SearchFilterGroupProps) {
  const pathname = usePathname() ?? "";
  const panelId = `search-panel-${React.useId().replace(/:/g, "")}`;
  const [openForPathname, setOpenForPathname] = React.useState<string | null>(
    null,
  );
  const open = openForPathname === pathname;

  const activeCount =
    (searchValue.trim() ? 1 : 0) +
    selects.filter((s) => Boolean(s.value)).length +
    textInputs.filter((t) => Boolean(t.value.trim())).length +
    checkboxes.filter((c) => c.checked).length;

  const toggle = React.useCallback(() => {
    setOpenForPathname((prev) => (prev === pathname ? null : pathname));
  }, [pathname]);

  const close = React.useCallback(() => {
    setOpenForPathname(null);
  }, []);

  const value = React.useMemo<SearchFilterContextValue>(
    () => ({
      open,
      toggle,
      close,
      activeCount,
      panelId,
      config: {
        action,
        title,
        searchName,
        searchValue,
        searchPlaceholder,
        searchLabel,
        selects,
        textInputs,
        checkboxes,
        hiddenFields,
        resetHref,
        submitLabel,
      },
    }),
    [
      open,
      toggle,
      close,
      activeCount,
      panelId,
      action,
      title,
      searchName,
      searchValue,
      searchPlaceholder,
      searchLabel,
      selects,
      textInputs,
      checkboxes,
      hiddenFields,
      resetHref,
      submitLabel,
    ],
  );

  return (
    <SearchFilterContext.Provider value={value}>
      {children}
    </SearchFilterContext.Provider>
  );
}

export interface SearchToggleButtonProps {
  variant?: "dark" | "light";
  className?: string;
}

export function SearchToggleButton({
  variant = "light",
  className = "",
}: SearchToggleButtonProps) {
  const { open, toggle, activeCount, panelId, config } = useSearchFilterContext();

  const variantClasses =
    variant === "dark"
      ? "border border-white/20 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-white"
      : "border border-border bg-surface text-ink hover:bg-soft";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={
        open
          ? `Close ${config.title}`
          : activeCount > 0
            ? `${config.title} (${activeCount} active)`
            : config.title
      }
      className={[
        "relative inline-flex size-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer sm:hidden",
        variantClasses,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {open ? (
        <X className="size-5 shrink-0" aria-hidden="true" />
      ) : (
        <Search className="size-5 shrink-0" aria-hidden="true" />
      )}
      {activeCount > 0 && !open && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#D64215] px-1 text-[10px] font-bold leading-none text-white shadow-xs ring-2 ring-white"
        >
          {activeCount > 9 ? "9+" : activeCount}
        </span>
      )}
    </button>
  );
}

export interface SearchFilterPanelProps {
  className?: string;
}

export function SearchFilterPanel({ className = "" }: SearchFilterPanelProps) {
  const { open, close, activeCount, panelId, config } = useSearchFilterContext();
  const reactId = React.useId().replace(/:/g, "");
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      searchInputRef.current?.focus();
    }
  }, [open]);

  const {
    action,
    title,
    searchName = "q",
    searchValue,
    searchPlaceholder,
    searchLabel,
    selects = [],
    textInputs = [],
    checkboxes = [],
    hiddenFields = [],
    resetHref,
    submitLabel = "Search",
  } = config;

  const formKey = [
    searchValue,
    ...selects.map((s) => `${s.name}:${s.value}`),
    ...textInputs.map((t) => `${t.name}:${t.value}`),
    ...checkboxes.map((c) => `${c.name}:${c.checked ? "1" : "0"}`),
    ...hiddenFields.map((h) => `${h.name}:${h.value}`),
  ].join("|");

  const totalColumns = 2 + selects.length + textInputs.length;
  const gridColsClass =
    totalColumns >= 4
      ? "sm:grid-cols-2 lg:grid-cols-4"
      : totalColumns === 3
        ? "sm:grid-cols-3"
        : "sm:grid-cols-[1fr_auto]";

  return (
    <search
      id={panelId}
      aria-label={title}
      className={[open ? "block" : "hidden sm:block", className]
        .filter(Boolean)
        .join(" ")}
    >
      <form
        key={formKey}
        method="GET"
        action={action}
        onSubmit={() => close()}
        className="space-y-3 rounded-2xl border border-[#DCE7D8] bg-white p-3.5 shadow-xs sm:p-5"
      >
        {hiddenFields.map((field) =>
          field.value ? (
            <input
              key={field.name}
              type="hidden"
              name={field.name}
              value={field.value}
            />
          ) : null,
        )}

        <div className={`grid grid-cols-1 gap-2.5 sm:gap-3 ${gridColsClass} sm:items-end`}>
          <div className={totalColumns >= 4 ? "sm:col-span-2 lg:col-span-1" : "min-w-0"}>
            <label htmlFor={`${reactId}-inline-q`} className="sr-only">
              {searchLabel}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <Input
                ref={searchInputRef}
                id={`${reactId}-inline-q`}
                name={searchName}
                type="search"
                defaultValue={searchValue}
                placeholder={searchPlaceholder}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                className="pl-10"
              />
            </div>
          </div>

          {selects.map((sel) => (
            <div key={sel.name}>
              <label htmlFor={`${reactId}-inline-${sel.name}`} className="sr-only">
                {sel.label}
              </label>
              <Select
                id={`${reactId}-inline-${sel.name}`}
                name={sel.name}
                defaultValue={sel.value}
                options={sel.options}
                onChange={(e) => e.currentTarget.form?.requestSubmit()}
              />
            </div>
          ))}

          {textInputs.map((input) => (
            <div key={input.name}>
              <label htmlFor={`${reactId}-inline-${input.name}`} className="sr-only">
                {input.label}
              </label>
              <Input
                id={`${reactId}-inline-${input.name}`}
                name={input.name}
                type="text"
                defaultValue={input.value}
                placeholder={input.placeholder}
              />
            </div>
          ))}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="submit"
              variant="primary"
              pill
              size="sm"
              className="flex-1 sm:flex-none"
            >
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <span>{submitLabel}</span>
            </Button>
            {activeCount > 0 && (
              <Link
                href={resetHref}
                onClick={close}
                className={buttonStyles({
                  variant: "outline",
                  pill: true,
                  size: "sm",
                })}
              >
                Reset
              </Link>
            )}
          </div>
        </div>

        {checkboxes.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 border-t border-[#DCE7D8] pt-3">
            {checkboxes.map((cb) => (
              <label
                key={cb.name}
                htmlFor={`${reactId}-inline-${cb.name}`}
                className="inline-flex min-h-10 cursor-pointer select-none items-center gap-2 text-sm font-medium text-[#1C4425]"
              >
                <input
                  id={`${reactId}-inline-${cb.name}`}
                  name={cb.name}
                  type="checkbox"
                  value={cb.value ?? "1"}
                  defaultChecked={cb.checked}
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                  className="size-4.5 cursor-pointer rounded border-border accent-[#D64215]"
                />
                <span>{cb.label}</span>
              </label>
            ))}
          </div>
        )}
      </form>
    </search>
  );
}

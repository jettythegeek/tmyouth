"use client";

import * as React from "react";
import Link from "next/link";
import { Search } from "@/components/icons";
import { Button } from "./Button";
import { buttonStyles } from "./button-styles";
import { FormField } from "./FormField";
import { Input } from "./Input";
import { MobileSheetDialog, useMobileSheet } from "./MobileSheetDialog";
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

export interface SearchFilterBarProps {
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
  mode: "trigger-only" | "desktop-inline";
  triggerVariant?: "dark" | "light";
  triggerClassName?: string;
  submitLabel?: string;
}

function SheetSearchForm({
  formKey,
  action,
  hiddenFields,
  reactId,
  searchName,
  searchLabel,
  searchValue,
  searchPlaceholder,
  selects,
  textInputs,
  checkboxes,
  submitLabel,
  activeCount,
  resetHref,
}: {
  formKey: string;
  action: string;
  hiddenFields: SearchFilterHiddenField[];
  reactId: string;
  searchName: string;
  searchLabel: string;
  searchValue: string;
  searchPlaceholder: string;
  selects: SearchFilterSelect[];
  textInputs: SearchFilterTextInput[];
  checkboxes: SearchFilterCheckbox[];
  submitLabel: string;
  activeCount: number;
  resetHref: string;
}) {
  const sheet = useMobileSheet();
  const closeSheet = () => sheet?.close();

  return (
    <form
      key={formKey}
      method="GET"
      action={action}
      onSubmit={closeSheet}
      className="space-y-3.5"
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

      <FormField id={`${reactId}-sheet-q`} label={searchLabel}>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            id={`${reactId}-sheet-q`}
            name={searchName}
            type="search"
            autoFocus
            defaultValue={searchValue}
            placeholder={searchPlaceholder}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            className="pl-10"
          />
        </div>
      </FormField>

      {selects.map((sel) => (
        <FormField
          key={sel.name}
          id={`${reactId}-sheet-${sel.name}`}
          label={sel.label}
        >
          <Select
            id={`${reactId}-sheet-${sel.name}`}
            name={sel.name}
            defaultValue={sel.value}
            options={sel.options}
          />
        </FormField>
      ))}

      {textInputs.map((input) => (
        <FormField
          key={input.name}
          id={`${reactId}-sheet-${input.name}`}
          label={input.label}
        >
          <Input
            id={`${reactId}-sheet-${input.name}`}
            name={input.name}
            type="text"
            defaultValue={input.value}
            placeholder={input.placeholder}
          />
        </FormField>
      ))}

      {checkboxes.map((cb) => (
        <label
          key={cb.name}
          htmlFor={`${reactId}-sheet-${cb.name}`}
          className="inline-flex min-h-11 w-full cursor-pointer select-none items-center gap-2.5 rounded-xl border border-border bg-soft/40 px-3 py-2 text-sm font-medium text-[#1C4425]"
        >
          <input
            id={`${reactId}-sheet-${cb.name}`}
            name={cb.name}
            type="checkbox"
            value={cb.value ?? "1"}
            defaultChecked={cb.checked}
            className="size-5 cursor-pointer rounded border-border accent-[#D64215]"
          />
          <span>{cb.label}</span>
        </label>
      ))}

      <div className="flex flex-col gap-2 pt-1">
        <Button type="submit" variant="primary" pill fullWidth>
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span>{submitLabel}</span>
        </Button>
        {activeCount > 0 && (
          <Link
            href={resetHref}
            onClick={closeSheet}
            className={buttonStyles({
              variant: "outline",
              pill: true,
              fullWidth: true,
            })}
          >
            Reset Filters
          </Link>
        )}
      </div>
    </form>
  );
}

export function SearchFilterBar({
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
  mode,
  triggerVariant = "light",
  triggerClassName = "",
  submitLabel = "Search",
}: SearchFilterBarProps) {
  const reactId = React.useId().replace(/:/g, "");

  const activeCount =
    (searchValue.trim() ? 1 : 0) +
    selects.filter((s) => Boolean(s.value)).length +
    textInputs.filter((t) => Boolean(t.value.trim())).length +
    checkboxes.filter((c) => c.checked).length;

  const formKey = [
    searchValue,
    ...selects.map((s) => `${s.name}:${s.value}`),
    ...textInputs.map((t) => `${t.name}:${t.value}`),
    ...checkboxes.map((c) => `${c.name}:${c.checked ? "1" : "0"}`),
    ...hiddenFields.map((h) => `${h.name}:${h.value}`),
  ].join("|");

  if (mode === "trigger-only") {
    const defaultTriggerStyle =
      triggerVariant === "dark"
        ? "size-11 border border-white/20 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-white"
        : "size-11 border border-border bg-surface text-ink hover:bg-soft";

    return (
      <MobileSheetDialog
        title={title}
        triggerLabel={activeCount > 0 ? `${title} (${activeCount} active)` : title}
        triggerContent={<Search className="size-5 shrink-0" aria-hidden="true" />}
        triggerClassName={[defaultTriggerStyle, triggerClassName]
          .filter(Boolean)
          .join(" ")}
        badgeCount={activeCount}
      >
        <SheetSearchForm
          formKey={formKey}
          action={action}
          hiddenFields={hiddenFields}
          reactId={reactId}
          searchName={searchName}
          searchLabel={searchLabel}
          searchValue={searchValue}
          searchPlaceholder={searchPlaceholder}
          selects={selects}
          textInputs={textInputs}
          checkboxes={checkboxes}
          submitLabel={submitLabel}
          activeCount={activeCount}
          resetHref={resetHref}
        />
      </MobileSheetDialog>
    );
  }

  const totalColumns = 2 + selects.length + textInputs.length;
  const gridColsClass =
    totalColumns >= 4
      ? "sm:grid-cols-2 lg:grid-cols-4"
      : totalColumns === 3
        ? "sm:grid-cols-3"
        : "sm:grid-cols-[1fr_auto]";

  return (
    <search aria-label={title} className="hidden sm:block">
      <form
        key={formKey}
        method="GET"
        action={action}
        className="space-y-3 rounded-2xl border border-[#DCE7D8] bg-white p-4 shadow-xs sm:p-5"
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

        <div className={`grid grid-cols-1 gap-3 ${gridColsClass} sm:items-end`}>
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
            <Button type="submit" variant="primary" pill size="sm">
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <span>{submitLabel}</span>
            </Button>
            {activeCount > 0 && (
              <Link
                href={resetHref}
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

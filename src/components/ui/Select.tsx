import * as React from "react";
import { baseControlClasses } from "./Input";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options?: SelectOption[];
  placeholder?: string;
  hasError?: boolean;
  ref?: React.Ref<HTMLSelectElement>;
}

export function Select({
  options,
  placeholder,
  hasError,
  className = "",
  children,
  ref,
  ...props
}: SelectProps) {
  return (
    <select
      ref={ref}
      aria-invalid={hasError ? "true" : (props["aria-invalid"] ?? "false")}
      className={[
        baseControlClasses,
        "cursor-pointer pr-8 user-invalid:border-[#b42318] user-invalid:bg-[#fef3f2]",
        hasError ? "border-[#b42318] bg-[#fef3f2]" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {placeholder !== undefined && (
        <option value="" disabled={props.required}>
          {placeholder}
        </option>
      )}
      {options
        ? options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))
        : children}
    </select>
  );
}

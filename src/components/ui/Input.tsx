import * as React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  ref?: React.Ref<HTMLInputElement>;
}

export const baseControlClasses =
  "w-full min-w-0 max-w-full min-h-11 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-muted/75 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest disabled:cursor-not-allowed disabled:bg-soft disabled:opacity-70";

export function Input({
  className = "",
  hasError,
  type = "text",
  ref,
  ...props
}: InputProps) {
  return (
    <input
      ref={ref}
      type={type}
      aria-invalid={hasError ? "true" : props["aria-invalid"]}
      className={[
        baseControlClasses,
        hasError ? "border-[#b42318] bg-[#fef3f2]" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

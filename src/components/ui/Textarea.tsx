import * as React from "react";
import { baseControlClasses } from "./Input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
  ref?: React.Ref<HTMLTextAreaElement>;
}

export function Textarea({
  className = "",
  hasError,
  rows = 4,
  ref,
  ...props
}: TextareaProps) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={hasError ? "true" : props["aria-invalid"]}
      className={[
        baseControlClasses,
        "min-h-28 resize-y leading-relaxed",
        hasError ? "border-[#b42318] bg-[#fef3f2]" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

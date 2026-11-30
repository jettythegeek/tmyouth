import * as React from "react";
import { AlertCircle } from "@/components/icons";
import { AnimatedFieldError } from "@/components/animate-ui";

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  error,
  required = false,
  className = "",
  children,
}: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const isInvalid = Boolean(error);

  let control = children;
  if (React.isValidElement<Record<string, unknown>>(children)) {
    const existingProps = children.props;
    control = React.cloneElement(children, {
      id: existingProps.id ?? id,
      "aria-invalid": existingProps["aria-invalid"] ?? (isInvalid ? "true" : "false"),
      "aria-describedby": existingProps["aria-describedby"] ?? describedBy,
    });
  }

  return (
    <div className={["flex min-w-0 flex-col gap-1.5", className].filter(Boolean).join(" ")}>
      <label
        htmlFor={id}
        className="text-sm font-semibold text-ink leading-snug"
      >
        {label}
        {required && (
          <span className="ml-1 text-[#b42318]" aria-hidden="true">
            *
          </span>
        )}
        {required && <span className="sr-only"> (required)</span>}
      </label>

      {hint && (
        <p id={hintId} className="text-xs sm:text-sm text-muted leading-relaxed">
          {hint}
        </p>
      )}

      {control}

      <AnimatedFieldError
        id={errorId}
        error={error}
        icon={<AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
      />
    </div>
  );
}

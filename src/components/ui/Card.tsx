import * as React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({ interactive = false, className = "", ...props }: CardProps) {
  return (
    <div
      className={[
        "min-w-0 rounded-3xl border border-[#DCE8CB] bg-surface text-ink shadow-[0_2px_14px_-4px_rgba(28,68,37,0.08)]",
        interactive
          ? "transition-[border-color,box-shadow,transform] duration-200 ease-out hover:border-[#1C4425]/35 hover:shadow-[0_12px_28px_-8px_rgba(28,68,37,0.14)] motion-safe:hover:-translate-y-0.5"
          : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function CardHeader({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={["flex flex-col gap-1.5 px-4 pt-4 sm:px-6 sm:pt-6", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function CardTitle({ className = "", ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={["font-display text-lg sm:text-xl font-bold tracking-tight text-ink", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export function CardDescription({
  className = "",
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={["text-sm text-muted leading-relaxed", className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

export function CardContent({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={["p-4 sm:p-6", className].filter(Boolean).join(" ")} {...props} />
  );
}

export function CardFooter({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={[
        "flex flex-wrap items-center gap-3 px-4 pb-4 sm:px-6 sm:pb-6",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

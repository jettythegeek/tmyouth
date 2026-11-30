import * as React from "react";

export type BadgeVariant =
  | "neutral"
  | "forest"
  | "gold"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const badgeVariantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-soft text-ink border-border",
  forest: "bg-forest text-white border-forest",
  gold: "bg-[#fbf3df] text-[#6d4e0e] border-[#e6cb88]",
  success: "bg-[#e8f5ec] text-[#14532d] border-[#b7dfc2]",
  warning: "bg-[#fef6e7] text-[#7c4a03] border-[#f2d08a]",
  danger: "bg-[#fef2f2] text-[#991b1b] border-[#f5b8b8]",
  info: "bg-[#edf4fb] text-[#1e4273] border-[#bfd7f2]",
};

export function Badge({
  variant = "neutral",
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5",
        badgeVariantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </span>
  );
}

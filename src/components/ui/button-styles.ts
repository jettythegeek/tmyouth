export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "lime"
  | "orange"
  | "ember"
  | "white";
export type ButtonSize = "sm" | "md" | "lg";

const EMBER_CLASSES =
  "bg-[#D64215] text-white hover:bg-[#B5340E] active:bg-[#9D2B0A] border border-transparent shadow-[0_6px_18px_-4px_rgba(214,66,21,0.42)]";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#1C4425] text-white hover:bg-[#13311A] active:bg-[#0D2513] border border-transparent shadow-[0_4px_14px_-4px_rgba(19,49,26,0.34)]",
  secondary:
    "bg-soft text-forest-dark hover:bg-soft-strong active:bg-[#D0DFBA] border border-border",
  outline:
    "bg-white/85 text-[#1C4425] border border-[#1C4425]/25 hover:border-[#1C4425] hover:bg-soft active:bg-soft-strong",
  ghost:
    "bg-transparent text-ink hover:bg-soft active:bg-soft-strong border border-transparent",
  danger:
    "bg-[#b42318] text-white hover:bg-[#912018] active:bg-[#7a1b14] border border-transparent",
  lime:
    "bg-[#93D35C] text-[#13311A] hover:bg-[#82C44B] active:bg-[#73B53D] border border-transparent shadow-[0_6px_16px_-4px_rgba(147,211,92,0.45)]",
  orange: EMBER_CLASSES,
  ember: EMBER_CLASSES,
  white:
    "bg-white text-[#1C4425] hover:bg-[#F1F8E7] active:bg-[#E5F0D5] border border-transparent shadow-[0_4px_14px_-4px_rgba(19,49,26,0.16)]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-11 px-4 py-2 text-sm gap-1.5",
  md: "min-h-11 px-5 py-2.5 text-sm sm:text-base gap-2",
  lg: "min-h-12 px-6 py-3 text-base gap-2.5",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  fullWidth = false,
  pill,
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  pill?: boolean;
  className?: string;
} = {}) {
  const isPill =
    pill ??
    (variant === "orange" ||
      variant === "ember" ||
      variant === "lime" ||
      variant === "white");

  return [
    "inline-flex max-w-full items-center justify-center text-center font-semibold tracking-tight",
    isPill ? "rounded-full" : "rounded-2xl",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out",
    "motion-safe:active:scale-[0.98]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest",
    "disabled:opacity-55 disabled:pointer-events-none select-none cursor-pointer",
    variantClasses[variant],
    sizeClasses[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

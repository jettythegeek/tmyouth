import * as React from "react";

export interface TpyaBrandMarkProps {
  compact?: boolean;
  inverted?: boolean;
  className?: string;
}

export interface TpyaEmblemProps {
  inverted?: boolean;
  className?: string;
}

/**
 * Youthful architectural shield emblem for TPYA (Ubani, Umuahia) combining
 * deep forest green, warm lime energy, and a reddish-amber keystone bar.
 */
export function TpyaEmblem({
  inverted = false,
  className = "size-9",
}: TpyaEmblemProps) {
  const shieldFill = inverted ? "#FFFFFF" : "#1C4425";
  const innerStroke = inverted ? "#13311A" : "#FFFFFF";
  const limeAccent = "#93D35C";
  const emberKeystone = inverted ? "#D64215" : "#E85222";

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      className={["shrink-0 transition-transform duration-200 ease-out motion-safe:group-hover:scale-105", className].filter(Boolean).join(" ")}
    >
      {/* Architectural shield */}
      <path
        d="M20 3.5L33 9V19.5C33 27.5 27.3 33.7 20 36.5C12.7 33.7 7 27.5 7 19.5V9L20 3.5Z"
        fill={shieldFill}
        stroke={inverted ? limeAccent : undefined}
        strokeWidth={inverted ? "1.4" : undefined}
      />
      {/* Lime progressive apex spark */}
      <circle cx="20" cy="9.5" r="2.1" fill={limeAccent} />
      {/* Inner architectural chevron & central pillar */}
      <path
        d="M13.5 23.5L20 13.75L26.5 23.5"
        stroke={innerStroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 13.75V28.5"
        stroke={innerStroke}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Reddish-amber youth keystone bar */}
      <rect x="16.25" y="25.75" width="7.5" height="2.4" rx="1.2" fill={emberKeystone} />
    </svg>
  );
}

/**
 * Brand lockup combining the TPYA shield emblem and Manrope wordmark.
 */
export function TpyaBrandMark({
  compact = false,
  inverted = false,
  className = "",
}: TpyaBrandMarkProps) {
  return (
    <span className={["inline-flex items-center gap-2.5", className].filter(Boolean).join(" ")}>
      <TpyaEmblem inverted={inverted} className="size-9" />
      <span className="flex flex-col leading-none">
        <span
          className={[
            "font-display text-[20px] font-extrabold leading-none tracking-tight",
            inverted ? "text-white" : "text-forest",
          ].join(" ")}
        >
          TPYA
        </span>
        {!compact && (
          <span
            className={[
              "hidden pt-0.5 text-[11px] font-medium tracking-tight sm:block",
              inverted ? "text-dark-muted" : "text-muted",
            ].join(" ")}
          >
            Trademore Progressive Youth
          </span>
        )}
      </span>
    </span>
  );
}

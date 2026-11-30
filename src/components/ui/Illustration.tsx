"use client";

import Image from "next/image";
import { Effect } from "@animate-ui/react/primitives/effects/effect";

export interface IllustrationProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
  sizes?: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Responsive editorial illustration wrapper built on Next.js Image with Animate UI reveal.
 */
export function Illustration({
  src,
  alt,
  width = 800,
  height = 600,
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
  className,
  imgClassName,
}: IllustrationProps) {
  return (
    <Effect
      className={className}
      fade
      zoom={{ initialScale: 0.96, scale: 1 }}
      slide={{ direction: "up", offset: 14 }}
      inView={!priority}
      inViewOnce
      inViewMargin="140px"
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
    >
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        preload={priority}
        sizes={sizes}
        className={["h-auto w-full object-contain", imgClassName].filter(Boolean).join(" ")}
      />
    </Effect>
  );
}

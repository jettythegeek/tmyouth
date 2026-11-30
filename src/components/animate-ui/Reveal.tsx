"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Effect,
  Effects,
  type EffectProps,
  type SlideDirection,
} from "@animate-ui/react/primitives/effects/effect";
import {
  Highlight,
  HighlightItem,
} from "@animate-ui/react/primitives/effects/highlight";
import { Shine } from "@animate-ui/react/primitives/effects/shine";
import { Tilt, TiltContent } from "@animate-ui/react/primitives/effects/tilt";
import { AutoHeight } from "@animate-ui/react/primitives/effects/auto-height";
import {
  CopyButton,
  CopyButtonIcon,
} from "@animate-ui/react/primitives/buttons/copy";
import {
  ScrollProgress,
  ScrollProgressProvider,
} from "@animate-ui/react/primitives/scroll-progress";
import {
  Tabs,
  TabsContent,
  TabsContents,
  TabsHighlight,
  TabsHighlightItem,
  TabsList,
  TabsTrigger,
} from "@animate-ui/react/primitives/tabs";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import { SplittingText } from "@animate-ui/react/primitives/texts/splitting";
import {
  motionTokens,
  useShouldReduceMotion,
} from "@animate-ui/react/utils/motion";

export {
  Highlight,
  HighlightItem,
  Shine,
  AutoHeight,
  CopyButton,
  CopyButtonIcon,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsHighlight,
  TabsHighlightItem,
  TabsContents,
  TabsContent,
};

export interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: SlideDirection;
  offset?: number;
  inView?: boolean;
  inViewOnce?: boolean;
  inViewMargin?: EffectProps["inViewMargin"];
  zoom?: boolean;
  asChild?: boolean;
}

/**
 * Scroll- or mount-triggered compositor entrance using Animate UI's Effect primitive.
 * Automatically degrades spatial motion to a gentle fade when prefers-reduced-motion is enabled.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  direction = "up",
  offset = 18,
  inView = true,
  inViewOnce = true,
  inViewMargin = "160px",
  zoom = false,
  asChild = false,
}: RevealProps) {
  const sharedProps = {
    className,
    delay,
    fade: true as const,
    slide: { direction, offset },
    zoom: zoom ? { initialScale: 0.97, scale: 1 } : false,
    inView,
    inViewOnce,
    inViewMargin,
    transition: { duration: 0.42, ease: [0.23, 1, 0.32, 1] as const },
  };

  if (asChild && React.isValidElement(children)) {
    return (
      <Effect {...sharedProps} asChild>
        {children}
      </Effect>
    );
  }

  return (
    <Effect {...sharedProps} asChild={false}>
      {children}
    </Effect>
  );
}

export interface RevealGroupProps {
  children: React.ReactElement | React.ReactElement[];
  delay?: number;
  holdDelay?: number;
  direction?: SlideDirection;
  offset?: number;
  inView?: boolean;
  inViewOnce?: boolean;
  inViewMargin?: EffectProps["inViewMargin"];
  asChild?: boolean;
}

/**
 * Staggers direct React element children using Animate UI's Effects primitive.
 */
export function RevealGroup({
  children,
  delay = 0,
  holdDelay = 55,
  direction = "up",
  offset = 16,
  inView = true,
  inViewOnce = true,
  inViewMargin = "160px",
  asChild = true,
}: RevealGroupProps) {
  const sharedProps = {
    delay,
    holdDelay,
    fade: true as const,
    slide: { direction, offset },
    inView,
    inViewOnce,
    inViewMargin,
    transition: { duration: 0.38, ease: [0.23, 1, 0.32, 1] as const },
  };

  if (asChild) {
    return (
      <Effects {...sharedProps} asChild>
        {children}
      </Effects>
    );
  }

  return (
    <Effects {...sharedProps} asChild={false}>
      {children}
    </Effects>
  );
}

export interface AnimatedHeadingProps {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
}

/**
 * Word-by-word editorial headline reveal powered by Animate UI's SplittingText.
 * Preserves full screen-reader text via sr-only and skips motion under prefers-reduced-motion.
 */
export function AnimatedHeading({
  text,
  className,
  delay = 40,
  stagger = 0.045,
}: AnimatedHeadingProps) {
  return (
    <SplittingText
      text={text}
      type="words"
      delay={delay}
      stagger={stagger}
      initial={{ y: 18, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.44, ease: [0.23, 1, 0.32, 1] }}
      className={className}
    />
  );
}

export interface AnimatedNumberProps {
  value: number;
  className?: string;
  delay?: number;
  suffix?: string;
  prefix?: string;
  thousandSeparator?: string;
}

/**
 * Spring-driven odometer counter powered by Animate UI's CountingNumber.
 */
export function AnimatedNumber({
  value,
  className,
  delay = 80,
  suffix = "",
  prefix = "",
  thousandSeparator = ",",
}: AnimatedNumberProps) {
  return (
    <span className={className}>
      {prefix}
      <CountingNumber
        number={value}
        fromNumber={0}
        inView
        inViewOnce
        delay={delay}
        thousandSeparator={thousandSeparator}
      />
      {suffix}
    </span>
  );
}

export interface ReadingProgressBarProps {
  className?: string;
}

/**
 * GPU-composited (scaleX) reading progress strip powered by Animate UI's ScrollProgress.
 */
export function ReadingProgressBar({ className = "" }: ReadingProgressBarProps) {
  return (
    <ScrollProgressProvider global>
      <div
        aria-hidden="true"
        className={[
          "pointer-events-none h-0.5 w-full overflow-hidden bg-transparent print:hidden",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <ScrollProgress
          mode="scaleX"
          className="h-full w-full origin-left bg-gradient-to-r from-forest via-gold to-forest"
        />
      </div>
    </ScrollProgressProvider>
  );
}

export interface CardTiltProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  shineColor?: string;
  shineOpacity?: number;
  enableShine?: boolean;
}

/**
 * Interactive 3D perspective tilt + optional hover shine powered by Animate UI's Tilt & Shine.
 * Automatically disables motion when prefers-reduced-motion is enabled.
 */
export function CardTilt({
  children,
  className = "",
  maxTilt = 5,
  shineColor = "#e6cb88",
  shineOpacity = 0.2,
  enableShine = true,
}: CardTiltProps) {
  return (
    <Tilt maxTilt={maxTilt} perspective={1100} className={className}>
      <TiltContent>
        {enableShine ? (
          <Shine
            asChild
            enableOnHover
            color={shineColor}
            opacity={shineOpacity}
            duration={900}
            deg={-18}
          >
            {children}
          </Shine>
        ) : (
          children
        )}
      </TiltContent>
    </Tilt>
  );
}

export interface PageTransitionProps {
  routeKey: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Crisp compositor-only route entrance transition for public, member, and admin shells.
 */
export function PageTransition({
  routeKey,
  children,
  className,
}: PageTransitionProps) {
  const reduce = useShouldReduceMotion();
  const initialRouteRef = React.useRef(routeKey);
  const isInitialRoute = initialRouteRef.current === routeKey;

  return (
    <motion.div
      key={routeKey}
      initial={
        isInitialRoute
          ? false
          : reduce
            ? { opacity: 0 }
            : { opacity: 0, y: 8 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduce
          ? { duration: 0.14 }
          : { duration: 0.24, ease: motionTokens.ease.out }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface AnimatedIconSwapProps {
  swapKey: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Spring icon swap for stateful buttons (bookmark/saved, show/hide password, copy/copied).
 */
export function AnimatedIconSwap({
  swapKey,
  children,
  className = "inline-flex items-center justify-center",
}: AnimatedIconSwapProps) {
  const reduce = useShouldReduceMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={swapKey}
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.65, rotate: -10 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.65, rotate: 10 }}
        transition={reduce ? { duration: 0.1 } : motionTokens.spring.checkPop}
        className={className}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

export interface AnimatedFieldErrorProps {
  id?: string;
  error?: string | null;
  icon?: React.ReactNode;
}

/**
 * Smooth entrance/exit animation for inline form validation errors.
 */
export function AnimatedFieldError({ id, error, icon }: AnimatedFieldErrorProps) {
  const reduce = useShouldReduceMotion();

  return (
    <AnimatePresence initial={false}>
      {error && (
        <motion.p
          key={error}
          id={id}
          role="alert"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={reduce ? { duration: 0.12 } : motionTokens.spring.toast}
          className="inline-flex items-start gap-1.5 text-sm font-medium text-[#b42318] leading-snug"
        >
          {icon}
          <span>{error}</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

export interface AnimatedProgressBarProps {
  percentage: number;
  className?: string;
  barClassName?: string;
  ariaLabel?: string;
}

/**
 * Spring-animated progress bar using compositor scaleX.
 */
export function AnimatedProgressBar({
  percentage,
  className = "h-2.5 w-full overflow-hidden rounded-full bg-soft",
  barClassName = "h-full w-full origin-left rounded-full bg-forest",
  ariaLabel,
}: AnimatedProgressBarProps) {
  const reduce = useShouldReduceMotion();
  const clamped = Math.max(0, Math.min(100, percentage));

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className={className}
    >
      <motion.div
        className={barClassName}
        initial={{ scaleX: reduce ? clamped / 100 : 0 }}
        animate={{ scaleX: clamped / 100 }}
        transition={
          reduce
            ? { duration: 0 }
            : { ...motionTokens.spring.progress, delay: 0.1 }
        }
      />
    </div>
  );
}

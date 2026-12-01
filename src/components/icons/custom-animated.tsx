"use client";

import * as React from "react";
import { motion, useAnimation, type Variants } from "motion/react";
import { cn } from "@/lib/utils";
import {
  type AnimatedIconHandle,
  type AnimatedIconProps,
  useParentHoverTrigger,
} from "./use-animated-icon";

type IconSvgRenderer = (controls: ReturnType<typeof useAnimation>) => React.ReactNode;

function createAnimatedIcon(
  displayName: string,
  svgVariants: Variants | undefined,
  renderPaths: IconSvgRenderer
) {
  const Icon = React.forwardRef<AnimatedIconHandle, AnimatedIconProps>(
    ({ onMouseEnter, onMouseLeave, className, size, ...props }, ref) => {
      const controls = useAnimation();
      const isControlledRef = React.useRef(false);
      const containerRef = React.useRef<HTMLSpanElement>(null);
      const reduceMotion = useParentHoverTrigger(
        containerRef,
        () => {
          if (!isControlledRef.current) controls.start("animate");
        },
        () => {
          if (!isControlledRef.current) controls.start("normal");
        }
      );

      React.useImperativeHandle(ref, () => {
        isControlledRef.current = true;
        return {
          startAnimation: () => controls.start("animate"),
          stopAnimation: () => controls.start("normal"),
        };
      });

      const handleMouseEnter = React.useCallback(
        (e: React.MouseEvent<HTMLSpanElement>) => {
          if (isControlledRef.current) {
            onMouseEnter?.(e);
          } else if (!reduceMotion) {
            controls.start("animate");
          }
        },
        [controls, onMouseEnter, reduceMotion]
      );

      const handleMouseLeave = React.useCallback(
        (e: React.MouseEvent<HTMLSpanElement>) => {
          if (isControlledRef.current) {
            onMouseLeave?.(e);
          } else {
            controls.start("normal");
          }
        },
        [controls, onMouseLeave]
      );

      return (
        <span
          ref={containerRef}
          className={cn(
            "inline-flex items-center justify-center shrink-0 leading-none",
            className
          )}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          {...props}
        >
          <motion.svg
            animate={controls}
            initial="normal"
            variants={svgVariants}
            fill="none"
            height={size ?? "100%"}
            width={size ?? "100%"}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            {renderPaths(controls)}
          </motion.svg>
        </span>
      );
    }
  );
  Icon.displayName = displayName;
  return Icon;
}

const WIGGLE: Variants = {
  normal: { rotate: 0, scale: 1 },
  animate: {
    rotate: [0, -8, 8, -4, 0],
    transition: { duration: 0.45, ease: "easeInOut" },
  },
};

const POP: Variants = {
  normal: { scale: 1 },
  animate: {
    scale: [1, 1.12, 1],
    transition: { duration: 0.35, ease: "easeOut" },
  },
};

const LIFT: Variants = {
  normal: { y: 0 },
  animate: {
    y: [0, -2, 0],
    transition: { duration: 0.38, ease: "easeOut" },
  },
};

const DRAW: Variants = {
  normal: { pathLength: 1, opacity: 1 },
  animate: {
    pathLength: [0, 1],
    opacity: [0.2, 1],
    transition: { duration: 0.38, ease: "easeOut" },
  },
};

export const AlertCircleIcon = createAnimatedIcon("AlertCircle", WIGGLE, (controls) => (
  <>
    <circle cx="12" cy="12" r="10" />
    <motion.line animate={controls} x1="12" x2="12" y1="8" y2="12" variants={DRAW} />
    <line x1="12" x2="12.01" y1="16" y2="16" />
  </>
));

export const AlertTriangleIcon = createAnimatedIcon("AlertTriangle", WIGGLE, (controls) => (
  <>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
    <motion.path animate={controls} d="M12 9v4" variants={DRAW} />
    <path d="M12 17h.01" />
  </>
));

export const AwardIcon = createAnimatedIcon("Award", LIFT, (controls) => (
  <>
    <motion.path
      animate={controls}
      d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"
      variants={DRAW}
    />
    <circle cx="12" cy="8" r="6" />
  </>
));

export const BookOpenIcon = createAnimatedIcon("BookOpen", LIFT, () => (
  <>
    <path d="M12 7v14" />
    <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
  </>
));

export const BookOpenCheckIcon = createAnimatedIcon("BookOpenCheck", undefined, (controls) => (
  <>
    <path d="M12 21V7" />
    <motion.path animate={controls} d="m16 12 2 2 4-4" variants={DRAW} />
    <path d="M22 6V4a1 1 0 0 0-1-1h-5a4 4 0 0 0-4 4 4 4 0 0 0-4-4H3a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h6a3 3 0 0 1 3 3 3 3 0 0 1 3-3h6a1 1 0 0 0 1-1v-1.3" />
  </>
));

export const Building2Icon = createAnimatedIcon("Building2", LIFT, () => (
  <>
    <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
    <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
    <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
    <path d="M10 6h4" />
    <path d="M10 10h4" />
    <path d="M10 14h4" />
    <path d="M10 18h4" />
  </>
));

export const CameraIcon = createAnimatedIcon("Camera", undefined, (controls) => (
  <>
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
    <motion.circle
      animate={controls}
      cx="12"
      cy="13"
      r="3"
      variants={POP}
      style={{ transformOrigin: "12px 13px" }}
    />
  </>
));

export const CircleIcon = createAnimatedIcon("Circle", POP, () => (
  <circle cx="12" cy="12" r="10" />
));

export const CircleDotIcon = createAnimatedIcon("CircleDot", undefined, (controls) => (
  <>
    <circle cx="12" cy="12" r="10" />
    <motion.circle
      animate={controls}
      cx="12"
      cy="12"
      r="1"
      variants={{
        normal: { scale: 1 },
        animate: { scale: [1, 1.8, 1], transition: { duration: 0.4 } },
      }}
      style={{ transformOrigin: "12px 12px" }}
    />
  </>
));

export const FlagIcon = createAnimatedIcon(
  "Flag",
  {
    normal: { rotate: 0 },
    animate: {
      rotate: [0, -6, 5, -3, 0],
      transition: { duration: 0.45, ease: "easeInOut" },
    },
  },
  () => (
    <>
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" x2="4" y1="22" y2="15" />
    </>
  )
);

export const InfoIcon = createAnimatedIcon("Info", POP, (controls) => (
  <>
    <circle cx="12" cy="12" r="10" />
    <motion.path animate={controls} d="M12 16v-4" variants={DRAW} />
    <path d="M12 8h.01" />
  </>
));

export const ListIcon = createAnimatedIcon("List", undefined, (controls) => (
  <>
    <path d="M3 12h.01" />
    <path d="M3 18h.01" />
    <path d="M3 6h.01" />
    <motion.path animate={controls} d="M8 6h13" variants={DRAW} />
    <motion.path
      animate={controls}
      d="M8 12h13"
      variants={{
        normal: { pathLength: 1 },
        animate: { pathLength: [0, 1], transition: { duration: 0.35, delay: 0.06 } },
      }}
    />
    <motion.path
      animate={controls}
      d="M8 18h13"
      variants={{
        normal: { pathLength: 1 },
        animate: { pathLength: [0, 1], transition: { duration: 0.35, delay: 0.12 } },
      }}
    />
  </>
));

export const MailIcon = createAnimatedIcon("Mail", undefined, (controls) => (
  <>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <motion.path
      animate={controls}
      d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"
      variants={{
        normal: { y: 0 },
        animate: { y: [0, 1.5, 0], transition: { duration: 0.38 } },
      }}
    />
  </>
));

export const MegaphoneIcon = createAnimatedIcon(
  "Megaphone",
  {
    normal: { rotate: 0 },
    animate: {
      rotate: [0, -12, 6, 0],
      transition: { duration: 0.45, ease: "easeInOut" },
    },
  },
  () => (
    <>
      <path d="m3 11 18-5v12L3 14v-3z" />
      <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
    </>
  )
);

export const MessageSquareWarningIcon = createAnimatedIcon(
  "MessageSquareWarning",
  WIGGLE,
  (controls) => (
    <>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <motion.path animate={controls} d="M12 7v2" variants={DRAW} />
      <path d="M12 13h.01" />
    </>
  )
);

export const PackageIcon = createAnimatedIcon("Package", LIFT, () => (
  <>
    <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
    <path d="M12 22V12" />
    <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7" />
    <path d="m7.5 4.27 9 5.15" />
  </>
));

export const PlusCircleIcon = createAnimatedIcon("PlusCircle", undefined, (controls) => (
  <>
    <circle cx="12" cy="12" r="10" />
    <motion.g
      animate={controls}
      style={{ transformOrigin: "12px 12px" }}
      variants={{
        normal: { rotate: 0 },
        animate: { rotate: 90, transition: { type: "spring", stiffness: 300, damping: 20 } },
      }}
    >
      <path d="M8 12h8" />
      <path d="M12 8v8" />
    </motion.g>
  </>
));

export const PrinterIcon = createAnimatedIcon("Printer", undefined, (controls) => (
  <>
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" />
    <motion.rect
      animate={controls}
      x="6"
      y="14"
      width="12"
      height="8"
      rx="1"
      variants={{
        normal: { y: 0 },
        animate: { y: [0, 1.5, 0], transition: { duration: 0.4 } },
      }}
    />
  </>
));

export const SaveIcon = createAnimatedIcon("Save", POP, () => (
  <>
    <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
    <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />
    <path d="M7 3v4a1 1 0 0 0 1 1h7" />
  </>
));

export const ScaleIcon = createAnimatedIcon(
  "Scale",
  {
    normal: { rotate: 0 },
    animate: {
      rotate: [0, -6, 6, 0],
      transition: { duration: 0.5, ease: "easeInOut" },
    },
  },
  () => (
    <>
      <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="M7 21h10" />
      <path d="M12 3v18" />
      <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
    </>
  )
);

export const Share2Icon = createAnimatedIcon("Share2", POP, (controls) => (
  <>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <motion.line animate={controls} x1="8.59" x2="15.42" y1="13.51" y2="17.49" variants={DRAW} />
    <motion.line animate={controls} x1="15.41" x2="8.59" y1="6.51" y2="10.49" variants={DRAW} />
  </>
));

export const ShieldIcon = createAnimatedIcon("Shield", POP, () => (
  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
));

export const ShieldAlertIcon = createAnimatedIcon("ShieldAlert", WIGGLE, (controls) => (
  <>
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    <motion.path animate={controls} d="M12 8v4" variants={DRAW} />
    <path d="M12 16h.01" />
  </>
));

export const StarIcon = createAnimatedIcon(
  "Star",
  {
    normal: { scale: 1, rotate: 0 },
    animate: {
      scale: [1, 1.18, 1],
      rotate: [0, -12, 8, 0],
      transition: { duration: 0.45, ease: "easeInOut" },
    },
  },
  () => (
    <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />
  )
);

export const StoreIcon = createAnimatedIcon("Store", LIFT, () => (
  <>
    <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
    <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
    <path d="M2 7h20" />
    <path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7" />
  </>
));

export const TargetIcon = createAnimatedIcon("Target", undefined, (controls) => (
  <>
    <circle cx="12" cy="12" r="10" />
    <motion.circle
      animate={controls}
      cx="12"
      cy="12"
      r="6"
      style={{ transformOrigin: "12px 12px" }}
      variants={{
        normal: { scale: 1 },
        animate: { scale: [1, 0.88, 1], transition: { duration: 0.35 } },
      }}
    />
    <motion.circle
      animate={controls}
      cx="12"
      cy="12"
      r="2"
      style={{ transformOrigin: "12px 12px" }}
      variants={{
        normal: { scale: 1 },
        animate: { scale: [1, 1.35, 1], transition: { duration: 0.35, delay: 0.05 } },
      }}
    />
  </>
));

export const UserMinusIcon = createAnimatedIcon("UserMinus", undefined, (controls) => (
  <>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <motion.line animate={controls} x1="22" x2="16" y1="11" y2="11" variants={DRAW} />
  </>
));

export const VoteIcon = createAnimatedIcon("Vote", undefined, (controls) => (
  <>
    <motion.g
      animate={controls}
      variants={{
        normal: { y: 0 },
        animate: { y: [0, -2, 0], transition: { duration: 0.4, ease: "easeOut" } },
      }}
    >
      <path d="m9 12 2 2 4-4" />
      <path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z" />
    </motion.g>
    <path d="M22 19H2" />
  </>
));

export const XCircleIcon = createAnimatedIcon("XCircle", WIGGLE, (controls) => (
  <>
    <circle cx="12" cy="12" r="10" />
    <motion.path animate={controls} d="m15 9-6 6" variants={DRAW} />
    <motion.path animate={controls} d="m9 9 6 6" variants={DRAW} />
  </>
));

export const BanknoteIcon = createAnimatedIcon("Banknote", POP, () => (
  <>
    <rect width="20" height="12" x="2" y="6" rx="2" />
    <circle cx="12" cy="12" r="2" />
    <path d="M6 12h.01M18 12h.01" />
  </>
));

export const ImagePlusIcon = createAnimatedIcon("ImagePlus", POP, (controls) => (
  <>
    <path d="M16 5h6" />
    <path d="M19 2v6" />
    <path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5" />
    <motion.path
      animate={controls}
      d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"
      variants={DRAW}
    />
    <circle cx="9" cy="9" r="2" />
  </>
));

export const LandmarkIcon = createAnimatedIcon("Landmark", LIFT, () => (
  <>
    <line x1="3" x2="21" y1="22" y2="22" />
    <line x1="6" x2="6" y1="18" y2="11" />
    <line x1="10" x2="10" y1="18" y2="11" />
    <line x1="14" x2="14" y1="18" y2="11" />
    <line x1="18" x2="18" y1="18" y2="11" />
    <polygon points="12 2 20 7 4 7" />
  </>
));

export const ShoppingBagIcon = createAnimatedIcon("ShoppingBag", LIFT, () => (
  <>
    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
    <path d="M3 6h18" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </>
));

export const TagIcon = createAnimatedIcon("Tag", WIGGLE, () => (
  <>
    <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
    <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
  </>
));

export const TruckIcon = createAnimatedIcon(
  "Truck",
  {
    normal: { x: 0 },
    animate: {
      x: [0, 2, 0],
      transition: { duration: 0.4, ease: "easeOut" },
    },
  },
  () => (
    <>
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <path d="M15 18H9" />
      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      <circle cx="17" cy="18" r="2" />
      <circle cx="7" cy="18" r="2" />
    </>
  )
);

export const WrenchIcon = createAnimatedIcon("Wrench", WIGGLE, () => (
  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
));

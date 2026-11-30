"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "@/components/icons";

interface MobileDrawerContextValue {
  close: () => void;
}

const MobileDrawerContext = React.createContext<MobileDrawerContextValue | null>(null);

export function useMobileDrawer() {
  return React.useContext(MobileDrawerContext);
}

export interface MobileDrawerProps {
  id?: string;
  title: string;
  subtitle?: string;
  triggerLabel?: string;
  triggerClassName?: string;
  triggerContent?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function MobileDrawer({
  id,
  title,
  subtitle,
  triggerLabel = "Open navigation menu",
  triggerClassName = "",
  triggerContent,
  footer,
  children,
}: MobileDrawerProps) {
  const reactId = React.useId();
  const drawerId = id ?? `mobile-drawer-${reactId.replace(/:/g, "")}`;
  const pathname = usePathname();

  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const sheetRef = React.useRef<HTMLElement>(null);
  const [isOpen, setIsOpen] = React.useState(false);

  const openDrawer = React.useCallback(async () => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    if (typeof CSS !== "undefined" && !CSS.supports("scroll-initial-target", "nearest")) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    }

    scroller.scrollTo({ left: 0, behavior: "auto" });
  }, []);

  const closeDrawer = React.useCallback(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !dialog.open) return;

    if (!scroller) {
      dialog.close();
      setIsOpen(false);
      return;
    }

    scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
  }, []);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
      setIsOpen(false);
    }
  }, [pathname]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const visibleThreshold = Math.max(0.001, 1 / Math.max(window.innerWidth, 320));
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold) {
          if (dialog.open) dialog.close();
          setIsOpen(false);
        } else if (entry.intersectionRatio >= 0.98) {
          setIsOpen(true);
        }
      },
      { root: dialog, threshold: [visibleThreshold, 0.98] }
    );
    observer.observe(sheet);

    const supportsScrollTimeline =
      typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()");

    const handleScrollFallback = () => {
      if (sheet.offsetWidth > 0) {
        const ratio = Math.max(
          0,
          Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth)
        );
        dialog.style.setProperty("--drawer-backdrop", String(ratio));
      }
    };

    if (!supportsScrollTimeline) {
      scroller.addEventListener("scroll", handleScrollFallback, { passive: true });
    }

    const handleCancel = (event: Event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    };

    dialog.addEventListener("cancel", handleCancel);

    return () => {
      observer.disconnect();
      if (!supportsScrollTimeline) {
        scroller.removeEventListener("scroll", handleScrollFallback);
      }
      dialog.removeEventListener("cancel", handleCancel);
    };
  }, [closeDrawer]);

  return (
    <MobileDrawerContext.Provider value={{ close: closeDrawer }}>
      <button
        type="button"
        onClick={openDrawer}
        aria-label={triggerLabel}
        aria-expanded={isOpen}
        aria-controls={drawerId}
        className={[
          "inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-surface p-0 text-ink transition-colors hover:bg-soft cursor-pointer",
          triggerClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {triggerContent ?? <Menu className="size-5 shrink-0" aria-hidden="true" />}
      </button>

      <dialog
        ref={dialogRef}
        id={drawerId}
        className="Drawer"
        aria-label={title}
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          const sheet = sheetRef.current;
          if (sheet && !sheet.contains(event.target as Node)) {
            closeDrawer();
          }
        }}
      >
        <div ref={scrollerRef} className="Drawer-scroller">
          <nav
            ref={sheetRef}
            aria-label={title}
            className="Drawer-sheet"
          >
            <div className="flex min-w-0 items-center justify-between gap-3 border-b border-border px-4 pb-3">
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-bold text-forest-dark truncate">
                  {title}
                </p>
                {subtitle && (
                  <p className="text-xs text-muted truncate">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                autoFocus
                onClick={closeDrawer}
                aria-label="Close navigation menu"
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-soft/70 text-ink hover:bg-soft cursor-pointer"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <div
              className="overflow-y-auto px-3 py-4"
              onClick={(event) => {
                const target = event.target as HTMLElement | null;
                if (target?.closest("a[href]")) {
                  closeDrawer();
                }
              }}
            >
              {children}
            </div>

            {footer && (
              <div className="border-t border-border px-4 pt-3">{footer}</div>
            )}
          </nav>
        </div>
      </dialog>
    </MobileDrawerContext.Provider>
  );
}

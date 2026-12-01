"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { X } from "@/components/icons";

interface MobileSheetContextValue {
  close: () => void;
}

const MobileSheetContext = React.createContext<MobileSheetContextValue | null>(null);

export function useMobileSheet() {
  return React.useContext(MobileSheetContext);
}

export interface MobileSheetDialogProps {
  title: string;
  triggerLabel: string;
  triggerContent: React.ReactNode;
  triggerClassName?: string;
  badgeCount?: number;
  dialogClassName?: string;
  children: React.ReactNode;
}

export function MobileSheetDialog({
  title,
  triggerLabel,
  triggerContent,
  triggerClassName = "",
  badgeCount,
  dialogClassName = "",
  children,
}: MobileSheetDialogProps) {
  const reactId = React.useId();
  const safeId = reactId.replace(/:/g, "");
  const dialogId = `sheet-dialog-${safeId}`;
  const titleId = `sheet-dialog-title-${safeId}`;
  const pathname = usePathname();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = React.useState(false);

  const open = React.useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      dialog.showModal();
    }
    setIsOpen(true);
  }, []);

  const close = React.useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setIsOpen(false);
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
    if (!dialog) return;

    const handleClose = () => setIsOpen(false);
    dialog.addEventListener("close", handleClose);

    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const contextValue = React.useMemo(() => ({ close }), [close]);

  return (
    <MobileSheetContext.Provider value={contextValue}>
      <button
        type="button"
        onClick={open}
        aria-label={triggerLabel}
        aria-expanded={isOpen}
        aria-controls={dialogId}
        className={[
          "relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl transition-colors cursor-pointer",
          triggerClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {triggerContent}
        {typeof badgeCount === "number" && badgeCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 inline-flex min-w-4.5 h-4.5 items-center justify-center rounded-full bg-[#D64215] px-1 text-[10px] font-bold leading-none text-white shadow-xs ring-2 ring-white"
          >
            {badgeCount > 9 ? "9+" : badgeCount}
          </span>
        )}
      </button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-labelledby={titleId}
        {...({ closedby: "any" } as Record<string, string>)}
        className={["tpya-sheet-dialog", dialogClassName]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-border" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5 sm:py-4">
          <h1
            id={titleId}
            className="min-w-0 truncate font-display text-base font-bold text-[#1C4425] sm:text-lg"
          >
            {title}
          </h1>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="inline-flex size-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-soft/60 text-ink transition-colors hover:bg-soft cursor-pointer"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:px-5 sm:pb-5">
          {children}
        </div>
      </dialog>
    </MobileSheetContext.Provider>
  );
}

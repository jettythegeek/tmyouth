"use client";

import * as React from "react";
import { Bell, X } from "@/components/icons";

interface AnnouncementsAlertsContextValue {
  open: boolean;
  toggle: () => void;
  panelId: string;
}

const AnnouncementsAlertsContext =
  React.createContext<AnnouncementsAlertsContextValue | null>(null);

function useAnnouncementsAlerts() {
  const ctx = React.useContext(AnnouncementsAlertsContext);
  if (!ctx) {
    throw new Error(
      "AnnouncementsAlertsButton and AnnouncementsAlertsPanel must be inside AnnouncementsAlertsGroup.",
    );
  }
  return ctx;
}

export function AnnouncementsAlertsGroup({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const panelId = `alerts-panel-${React.useId().replace(/:/g, "")}`;
  const toggle = React.useCallback(() => setOpen((prev) => !prev), []);
  const value = React.useMemo(
    () => ({ open, toggle, panelId }),
    [open, toggle, panelId],
  );

  return (
    <AnnouncementsAlertsContext.Provider value={value}>
      {children}
    </AnnouncementsAlertsContext.Provider>
  );
}

export function AnnouncementsAlertsButton() {
  const { open, toggle, panelId } = useAnnouncementsAlerts();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={open ? "Hide push alert settings" : "Manage announcement alerts"}
      className="inline-flex size-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-white cursor-pointer sm:hidden"
    >
      {open ? (
        <X className="size-5 shrink-0" aria-hidden="true" />
      ) : (
        <Bell className="size-5 shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}

export function AnnouncementsAlertsPanel({
  children,
}: {
  children: React.ReactNode;
}) {
  const { open, panelId } = useAnnouncementsAlerts();

  return (
    <div id={panelId} className={open ? "block" : "hidden sm:block"}>
      {children}
    </div>
  );
}

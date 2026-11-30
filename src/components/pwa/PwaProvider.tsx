"use client";

import * as React from "react";
import Image from "next/image";
import { Download, RefreshCw, X } from "@/components/icons";
import {
  isStandaloneDisplayMode,
  registerServiceWorker,
  syncExistingPushSubscription,
} from "./pwa-utils";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type NavigatorWithInstall = Navigator & {
  install?: () => Promise<void>;
};

interface PwaContextValue {
  canInstall: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  installPending: boolean;
  installStatus: string | null;
  triggerInstall: () => Promise<void>;
}

const PwaContext = React.createContext<PwaContextValue>({
  canInstall: false,
  isInstalled: false,
  isOnline: true,
  installPending: false,
  installStatus: null,
  triggerInstall: async () => {},
});

const INSTALL_BANNER_DISMISS_KEY = "tpya_pwa_install_dismissed_until";
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function subscribeNoop() {
  return () => {};
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getOnlineServerSnapshot() {
  return true;
}

function getStandaloneSnapshot() {
  return isStandaloneDisplayMode();
}

function getWebInstallSupportSnapshot() {
  return (
    typeof (Navigator.prototype as NavigatorWithInstall).install === "function"
  );
}

function getBannerDismissedSnapshot() {
  try {
    const dismissedUntil = Number(
      window.localStorage.getItem(INSTALL_BANNER_DISMISS_KEY) ?? "0",
    );
    return Date.now() < dismissedUntil;
  } catch {
    return false;
  }
}

export function usePwa(): PwaContextValue {
  return React.useContext(PwaContext);
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const isOnline = React.useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getOnlineServerSnapshot,
  );
  const standaloneFromEnv = React.useSyncExternalStore(
    subscribeNoop,
    getStandaloneSnapshot,
    () => false,
  );
  const supportsWebInstall = React.useSyncExternalStore(
    subscribeNoop,
    getWebInstallSupportSnapshot,
    () => false,
  );
  const storedBannerDismissed = React.useSyncExternalStore(
    subscribeNoop,
    getBannerDismissedSnapshot,
    () => true,
  );

  const deferredPromptRef = React.useRef<BeforeInstallPromptEvent | null>(null);
  const [hasDeferredPrompt, setHasDeferredPrompt] = React.useState(false);
  const [installedNow, setInstalledNow] = React.useState(false);
  const [installPending, setInstallPending] = React.useState(false);
  const [installStatus, setInstallStatus] = React.useState<string | null>(null);
  const [dismissedLocally, setDismissedLocally] = React.useState(false);
  const [reconnectedNotice, setReconnectedNotice] = React.useState(false);
  const [updateWaiting, setUpdateWaiting] = React.useState(false);
  const waitingWorkerRef = React.useRef<ServiceWorker | null>(null);

  const isInstalled = standaloneFromEnv || installedNow;
  const bannerDismissed = storedBannerDismissed || dismissedLocally;

  React.useEffect(() => {
    registerServiceWorker().then((registration) => {
      if (!registration) return;
      if (registration.waiting) {
        waitingWorkerRef.current = registration.waiting;
        setUpdateWaiting(true);
      }
      registration.addEventListener("updatefound", () => {
        const nextWorker = registration.installing;
        if (!nextWorker) return;
        nextWorker.addEventListener("statechange", () => {
          if (
            nextWorker.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            waitingWorkerRef.current = nextWorker;
            setUpdateWaiting(true);
          }
        });
      });

      syncExistingPushSubscription();
    });

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredPromptRef.current = event as BeforeInstallPromptEvent;
      setHasDeferredPrompt(true);
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setHasDeferredPrompt(false);
      setInstalledNow(true);
      setInstallStatus("TPYA Portal was installed.");
    };

    let reconnectTimer: number | undefined;
    const handleOnline = () => {
      setReconnectedNotice(true);
      reconnectTimer = window.setTimeout(
        () => setReconnectedNotice(false),
        4000,
      );
    };

    const handleOffline = () => {
      setReconnectedNotice(false);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const canInstall =
    !isInstalled && (supportsWebInstall || hasDeferredPrompt);

  const triggerInstall = React.useCallback(async () => {
    if (installPending) return;
    setInstallPending(true);
    setInstallStatus(null);

    try {
      const nav = navigator as NavigatorWithInstall;
      if (typeof nav.install === "function") {
        await nav.install();
        setInstallStatus("TPYA Portal was installed or opened.");
        setInstalledNow(true);
      } else if (deferredPromptRef.current) {
        // Discard single-use event before awaiting userChoice
        const promptEvent = deferredPromptRef.current;
        deferredPromptRef.current = null;
        setHasDeferredPrompt(false);

        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        if (outcome === "accepted") {
          setInstallStatus("TPYA Portal was installed.");
          setInstalledNow(true);
        } else {
          setInstallStatus("Installation was canceled.");
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        setInstallStatus("Installation was canceled or could not complete.");
      } else {
        setInstallStatus("Installation could not start.");
        console.error("App installation error:", error);
      }
    } finally {
      setInstallPending(false);
    }
  }, [installPending]);

  const dismissBanner = () => {
    setDismissedLocally(true);
    try {
      window.localStorage.setItem(
        INSTALL_BANNER_DISMISS_KEY,
        String(Date.now() + DISMISS_DURATION_MS),
      );
    } catch {
      // Ignore storage errors
    }
  };

  const applyServiceWorkerUpdate = () => {
    const waiting = waitingWorkerRef.current;
    if (waiting) {
      waiting.postMessage({ type: "SKIP_WAITING" });
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => window.location.reload(),
        { once: true },
      );
    } else {
      window.location.reload();
    }
  };

  const contextValue = React.useMemo<PwaContextValue>(
    () => ({
      canInstall,
      isInstalled,
      isOnline,
      installPending,
      installStatus,
      triggerInstall,
    }),
    [
      canInstall,
      isInstalled,
      isOnline,
      installPending,
      installStatus,
      triggerInstall,
    ],
  );

  return (
    <PwaContext.Provider value={contextValue}>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-0 z-50 border-b border-amber/40 bg-[#3B2606] px-4 py-2 text-center text-xs font-medium text-[#FFF6DE]"
        >
          You&apos;re offline — showing saved TPYA pages where available. Changes will require a connection.
        </div>
      )}

      {isOnline && reconnectedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-0 z-50 border-b border-lime/40 bg-[#13311A] px-4 py-2 text-center text-xs font-medium text-[#E5F6D3]"
        >
          Back online — connected to TPYA Portal.
        </div>
      )}

      {updateWaiting && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-forest/20 bg-soft px-4 py-2 text-xs text-forest-dark"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-3">
            <span className="font-medium">
              A newer version of TPYA Portal is ready.
            </span>
            <button
              type="button"
              onClick={applyServiceWorkerUpdate}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-xs font-semibold text-white hover:bg-forest-dark cursor-pointer"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Update now</span>
            </button>
          </div>
        </div>
      )}

      {children}

      {canInstall && !bannerDismissed && (
        <aside
          aria-label="Install TPYA Portal app"
          className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto max-w-md rounded-2xl border border-forest/25 bg-[#13311A] p-3.5 text-white shadow-xl md:bottom-5 md:left-auto md:right-5 md:mx-0"
        >
          <div className="flex items-start gap-3">
            <Image
              src="/icons/icon-192.png"
              alt=""
              width={44}
              height={44}
              className="size-11 shrink-0 rounded-xl border border-white/15"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <p className="font-display text-sm font-bold leading-snug text-white">
                  Install TPYA Portal App
                </p>
                <p className="text-xs leading-relaxed text-dark-muted">
                  Run offline, open faster from your home screen, and get instant push alerts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-disabled={installPending ? "true" : undefined}
                  onClick={() => void triggerInstall()}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-lime px-3.5 py-1.5 text-xs font-bold text-forest-dark transition-colors hover:bg-lime-hover cursor-pointer"
                >
                  <Download className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{installPending ? "Installing..." : "Install App"}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissBanner}
                  className="inline-flex min-h-9 items-center rounded-full px-3 py-1.5 text-xs font-medium text-dark-muted transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  Not now
                </button>
              </div>
              {installStatus && (
                <p role="status" className="text-[11px] text-lime">
                  {installStatus}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss install prompt"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-dark-muted transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}
    </PwaContext.Provider>
  );
}

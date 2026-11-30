export const DEFAULT_PUSH_TOPICS = [
  "announcements",
  "opportunities",
  "events",
  "marketplace",
  "messages",
  "system",
] as const;

export type ClientPushTopic = (typeof DEFAULT_PUSH_TOPICS)[number];

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupportedInBrowser(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function isStandaloneDisplayMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

export function isIosSafariNonStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  return isIos && !isStandaloneDisplayMode();
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });
    return registration;
  } catch (err) {
    console.error("Service worker registration failed:", err);
    return null;
  }
}

export function clearPrivateServiceWorkerCache(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.controller?.postMessage({
    type: "CLEAR_PRIVATE_CACHE",
  });
}

export async function getBrowserPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupportedInBrowser()) return null;
  try {
    const registration = await navigator.serviceWorker.ready;
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function syncExistingPushSubscription(): Promise<void> {
  if (!isPushSupportedInBrowser()) return;
  if (Notification.permission !== "granted") return;

  try {
    const sub = await getBrowserPushSubscription();
    if (!sub) return;
    const json = sub.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return;

    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpoint: json.endpoint,
        keys: {
          p256dh: json.keys.p256dh,
          auth: json.keys.auth,
        },
      }),
    });
  } catch {
    // Non-blocking background sync
  }
}

export async function subscribeBrowserToPush(
  topics?: ClientPushTopic[],
): Promise<{ ok: boolean; error?: string }> {
  if (!isPushSupportedInBrowser()) {
    return {
      ok: false,
      error: "Push notifications are not supported in this browser.",
    };
  }

  try {
    const statusRes = await fetch("/api/push/subscribe", { cache: "no-store" });
    const statusData = (await statusRes.json()) as {
      configured?: boolean;
      publicKey?: string | null;
    };

    if (!statusData.configured || !statusData.publicKey) {
      return {
        ok: false,
        error: "Push notifications are not configured on this server yet.",
      };
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return {
        ok: false,
        error:
          permission === "denied"
            ? "Notifications are blocked for this site. Re-enable them in your browser site settings."
            : "Notification permission was dismissed.",
      };
    }

    const registration =
      (await registerServiceWorker()) ?? (await navigator.serviceWorker.ready);
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(statusData.publicKey),
      });
    }

    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return {
        ok: false,
        error: "Browser returned an incomplete push subscription.",
      };
    }

    const saveRes = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpoint: json.endpoint,
        keys: {
          p256dh: json.keys.p256dh,
          auth: json.keys.auth,
        },
        ...(topics && topics.length > 0 ? { topics } : {}),
      }),
    });

    if (!saveRes.ok) {
      const errData = (await saveRes.json().catch(() => ({}))) as {
        error?: string;
      };
      return {
        ok: false,
        error: errData.error || "Could not save your notification subscription.",
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Could not enable push notifications.",
    };
  }
}

export async function unsubscribeBrowserFromPush(): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (!isPushSupportedInBrowser()) return { ok: true };

  try {
    const subscription = await getBrowserPushSubscription();
    if (!subscription) return { ok: true };

    const endpoint = subscription.endpoint;
    await fetch("/api/push/subscribe", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint }),
    });

    await subscription.unsubscribe();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Could not disable push notifications.",
    };
  }
}

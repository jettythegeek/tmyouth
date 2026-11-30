/// <reference lib="webworker" />

const SW_VERSION = "tpya-pwa-v1";
const STATIC_CACHE = `${SW_VERSION}-static`;
const PAGES_CACHE = `${SW_VERSION}-pages`;
const PRIVATE_PAGES_CACHE = `${SW_VERSION}-private`;
const IMAGES_CACHE = `${SW_VERSION}-images`;

const PRECACHE_URLS = [
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/badge-96.png",
  "/icons/icon.svg",
];

const PUBLIC_CACHEABLE_PREFIXES = [
  "/",
  "/about",
  "/announcements",
  "/opportunities",
  "/events",
  "/marketplace",
  "/constitution",
  "/contact",
  "/privacy",
  "/terms",
  "/offline",
];

const PRIVATE_CACHEABLE_PREFIXES = ["/member"];

function isPublicPagePath(pathname) {
  if (pathname === "/") return true;
  return PUBLIC_CACHEABLE_PREFIXES.some(
    (prefix) =>
      prefix !== "/" &&
      (pathname === prefix || pathname.startsWith(`${prefix}/`)),
  );
}

function isPrivatePagePath(pathname) {
  return PRIVATE_CACHEABLE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: "reload" })),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const validCaches = new Set([
    STATIC_CACHE,
    PAGES_CACHE,
    PRIVATE_PAGES_CACHE,
    IMAGES_CACHE,
  ]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !validCaches.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;

  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }

  if (data.type === "CLEAR_PRIVATE_CACHE") {
    event.waitUntil(caches.delete(PRIVATE_PAGES_CACHE));
  }
});

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const excess = keys.slice(0, keys.length - maxEntries);
  await Promise.all(excess.map((req) => cache.delete(req)));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never intercept non-GET requests (Server Actions, form POSTs, API mutations)
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Only handle same-origin requests; let Supabase API / external hosts go straight to network
  if (url.origin !== self.location.origin) return;

  // Never cache API endpoints, auth endpoints, or Next.js RSC/server action internals
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    request.headers.get("RSC") === "1" ||
    request.headers.get("Next-Action") !== null ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  // 1. Immutable Next.js build assets & PWA icons: Cache-First
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response && response.ok && response.type === "basic") {
              const clone = response.clone();
              caches
                .open(STATIC_CACHE)
                .then((cache) => cache.put(request, clone));
            }
            return response;
          }),
      ),
    );
    return;
  }

  // 2. Local images & illustrations: Stale-While-Revalidate
  if (
    url.pathname.startsWith("/illustrations/") ||
    url.pathname.startsWith("/photos/") ||
    url.pathname.startsWith("/_next/image")
  ) {
    event.respondWith(
      caches.open(IMAGES_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          const networkPromise = fetch(request)
            .then((response) => {
              if (response && response.ok) {
                cache.put(request, response.clone()).then(() => {
                  trimCache(IMAGES_CACHE, 60);
                });
              }
              return response;
            })
            .catch(() => cached);

          return cached || networkPromise;
        }),
      ),
    );
    return;
  }

  // 3. HTML page navigations: Network-First with offline cache fallback
  if (request.mode === "navigate") {
    const cacheTarget = isPublicPagePath(url.pathname)
      ? PAGES_CACHE
      : isPrivatePagePath(url.pathname)
        ? PRIVATE_PAGES_CACHE
        : null;

    event.respondWith(
      fetch(request)
        .then((response) => {
          // Only cache clean 200 HTML responses (never redirect responses like login redirects)
          if (
            cacheTarget &&
            response.ok &&
            response.status === 200 &&
            !response.redirected &&
            (response.headers.get("content-type") || "").includes("text/html")
          ) {
            const clone = response.clone();
            caches.open(cacheTarget).then((cache) => {
              cache.put(request, clone).then(() => {
                trimCache(cacheTarget, 35);
              });
            });
          }
          return response;
        })
        .catch(async () => {
          if (cacheTarget) {
            const cachedPage = await caches.match(request);
            if (cachedPage) return cachedPage;
          }
          const offlineFallback = await caches.match("/offline");
          if (offlineFallback) return offlineFallback;
          return new Response(
            "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Offline | TPYA</title></head><body style='font-family:system-ui,sans-serif;padding:2rem;background:#F1F8E7;color:#13261A'><h1>You are offline</h1><p>Reconnect to the internet to load the latest TPYA portal updates.</p></body></html>",
            {
              status: 503,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            },
          );
        }),
    );
  }
});

// ============================================================================
// Web Push Notification Handlers (100% Free Standard Push API / VAPID)
// ============================================================================

self.addEventListener("push", (event) => {
  let payload = {
    title: "TPYA Portal Update",
    body: "You have a new update from Trademore Progressive Youth Association.",
    url: "/member/notifications",
    tag: "tpya-general",
    category: "system",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        ...payload,
        ...parsed,
      };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const options = {
    body: payload.body,
    icon: payload.icon || "/icons/icon-192.png",
    badge: payload.badge || "/icons/badge-96.png",
    tag: payload.tag || `tpya-${payload.category || "general"}`,
    renotify: true,
    requireInteraction: payload.category === "messages" || payload.urgent === true,
    vibrate: [120, 60, 120],
    data: {
      url: payload.url || "/",
      category: payload.category || "system",
    },
    actions: [
      { action: "open", title: "View now" },
      { action: "dismiss", title: "Dismiss" },
    ],
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  if (event.action === "dismiss") {
    return;
  }

  const targetUrl =
    (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        const absoluteTarget = new URL(targetUrl, self.location.origin).href;

        for (const client of clientList) {
          if (
            "focus" in client &&
            client.url.startsWith(self.location.origin)
          ) {
            if ("navigate" in client && client.url !== absoluteTarget) {
              return client.navigate(absoluteTarget).then((c) => c?.focus());
            }
            return client.focus();
          }
        }

        if (self.clients.openWindow) {
          return self.clients.openWindow(absoluteTarget);
        }
        return undefined;
      }),
  );
});

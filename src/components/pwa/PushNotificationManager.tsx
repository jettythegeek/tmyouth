"use client";

import * as React from "react";
import { Bell, CheckCircle2, Send } from "@/components/icons";
import { Badge, Button, ToastBanner } from "@/components/ui";
import {
  DEFAULT_PUSH_TOPICS,
  getBrowserPushSubscription,
  isIosSafariNonStandalone,
  isPushSupportedInBrowser,
  subscribeBrowserToPush,
  unsubscribeBrowserFromPush,
  type ClientPushTopic,
} from "./pwa-utils";

const TOPIC_OPTIONS: {
  id: ClientPushTopic;
  label: string;
  desc: string;
}[] = [
  {
    id: "announcements",
    label: "Announcements",
    desc: "Official notices & estate updates",
  },
  {
    id: "opportunities",
    label: "Opportunities",
    desc: "Jobs, scholarships, grants & training",
  },
  {
    id: "events",
    label: "Events",
    desc: "Community meetings, workshops & RSVPs",
  },
  {
    id: "marketplace",
    label: "Marketplace Updates",
    desc: "Business approvals & buyer enquiries",
  },
  {
    id: "messages",
    label: "Direct Messages",
    desc: "Instant alerts when buyers or sellers reply",
  },
];

function subscribeNoop() {
  return () => {};
}

export function PushNotificationManager({
  compact = false,
  signedIn = false,
}: {
  compact?: boolean;
  signedIn?: boolean;
}) {
  const supported = React.useSyncExternalStore<boolean | null>(
    subscribeNoop,
    () => isPushSupportedInBrowser(),
    () => null,
  );
  const iosNeedsHomeScreen = React.useSyncExternalStore(
    subscribeNoop,
    () => isIosSafariNonStandalone(),
    () => false,
  );

  const [configured, setConfigured] = React.useState(true);
  const [permission, setPermission] =
    React.useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = React.useState(false);
  const [deviceCount, setDeviceCount] = React.useState(0);
  const [selectedTopics, setSelectedTopics] = React.useState<ClientPushTopic[]>(
    [...DEFAULT_PUSH_TOPICS],
  );
  const [busy, setBusy] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const fetchPushStatus = React.useCallback(async () => {
    const isSup = isPushSupportedInBrowser();
    let nextSub = false;
    let nextPerm: NotificationPermission = "default";

    if (isSup) {
      nextPerm = Notification.permission;
      const sub = await getBrowserPushSubscription();
      nextSub = Boolean(sub);
    }

    let nextConfigured = true;
    let nextDeviceCount: number | null = null;
    try {
      const res = await fetch("/api/push/subscribe", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          configured?: boolean;
          deviceCount?: number;
        };
        nextConfigured = Boolean(data.configured);
        if (typeof data.deviceCount === "number") {
          nextDeviceCount = data.deviceCount;
        }
      }
    } catch {
      // Offline or transient error
    }

    return { nextPerm, nextSub, nextConfigured, nextDeviceCount };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    fetchPushStatus().then((status) => {
      if (cancelled) return;
      setPermission(status.nextPerm);
      setSubscribed(status.nextSub);
      setConfigured(status.nextConfigured);
      if (status.nextDeviceCount !== null) {
        setDeviceCount(status.nextDeviceCount);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fetchPushStatus]);

  const syncAfterAction = async () => {
    const status = await fetchPushStatus();
    setPermission(status.nextPerm);
    setSubscribed(status.nextSub);
    setConfigured(status.nextConfigured);
    if (status.nextDeviceCount !== null) {
      setDeviceCount(status.nextDeviceCount);
    }
  };

  const handleEnable = async () => {
    setBusy(true);
    setFeedback(null);
    const result = await subscribeBrowserToPush(selectedTopics);
    setBusy(false);

    if (result.ok) {
      setSubscribed(true);
      setPermission("granted");
      setFeedback({
        variant: "success",
        message:
          "Push notifications enabled on this device! You'll get instant alerts for new updates and messages.",
      });
    } else {
      setFeedback({
        variant: "error",
        message: result.error || "Unable to enable push notifications.",
      });
    }
    void syncAfterAction();
  };

  const handleDisable = async () => {
    setBusy(true);
    setFeedback(null);
    const result = await unsubscribeBrowserFromPush();
    setBusy(false);

    if (result.ok) {
      setSubscribed(false);
      setFeedback({
        variant: "info",
        message: "Push notifications have been turned off on this device.",
      });
    } else {
      setFeedback({
        variant: "error",
        message: result.error || "Unable to turn off push notifications.",
      });
    }
    void syncAfterAction();
  };

  const handleSendTest = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        sent?: number;
        error?: string;
      };
      if (res.ok && data.ok) {
        setFeedback({
          variant: "success",
          message: `Test push sent to ${data.sent ?? 1} subscribed device(s).`,
        });
      } else {
        setFeedback({
          variant: "error",
          message: data.error || "Could not send a test notification.",
        });
      }
    } catch {
      setFeedback({
        variant: "error",
        message: "You appear to be offline. Reconnect to send a test alert.",
      });
    } finally {
      setTesting(false);
    }
  };

  const toggleTopic = (topic: ClientPushTopic) => {
    setSelectedTopics((prev) =>
      prev.includes(topic)
        ? prev.filter((item) => item !== topic)
        : [...prev, topic],
    );
  };

  if (supported === null) {
    return null;
  }

  if (iosNeedsHomeScreen) {
    return (
      <ToastBanner
        variant="info"
        title="Push Notifications on iPhone / iPad"
        message="To receive push alerts on iOS, tap the Share button in Safari and select 'Add to Home Screen', then open TPYA Portal from your Home Screen."
      />
    );
  }

  if (!supported) {
    if (compact) return null;
    return (
      <ToastBanner
        variant="info"
        title="Browser Push Not Supported"
        message="This browser does not support Web Push notifications. Use Chrome, Edge, Firefox, or an installed Safari web app on iOS 16.4+."
      />
    );
  }

  if (!configured) {
    if (compact) return null;
    return (
      <ToastBanner
        variant="info"
        title="Push Service Awaiting Server Keys"
        message="Web Push VAPID keys are not configured on this environment yet."
      />
    );
  }

  if (compact) {
    if (subscribed) {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/25 bg-soft/75 px-4 py-3 text-sm">
          <div className="flex items-center gap-2.5 text-forest-dark">
            <CheckCircle2 className="size-4.5 shrink-0 text-forest" aria-hidden="true" />
            <span>
              <strong>Push alerts active</strong> on this device for announcements, opportunities, events, and messages.
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={busy}
            onClick={() => void handleDisable()}
          >
            Turn Off
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-2.5 rounded-2xl border border-forest/20 bg-surface px-4 py-3.5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-soft text-forest">
              <Bell className="size-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-ink">
                Get Instant Push Notifications (Free)
              </p>
              <p className="text-xs text-muted leading-relaxed">
                Receive live alerts for new announcements, opportunities, events, and buyer/seller marketplace messages — even when the app is closed.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={busy}
            onClick={() => void handleEnable()}
            className="shrink-0"
          >
            <Bell className="size-4 shrink-0" aria-hidden="true" />
            <span>Enable Push Alerts</span>
          </Button>
        </div>
        {feedback && (
          <ToastBanner variant={feedback.variant} message={feedback.message} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-canvas p-3.5">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-ink">
              This Device Status
            </span>
            {subscribed ? (
              <Badge variant="success">Subscribed</Badge>
            ) : permission === "denied" ? (
              <Badge variant="danger">Blocked in Browser</Badge>
            ) : (
              <Badge variant="neutral">Not Subscribed</Badge>
            )}
            {signedIn && deviceCount > 0 && (
              <Badge variant="info">
                {deviceCount} active {deviceCount === 1 ? "device" : "devices"}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted">
            Powered by free standard Web Push (VAPID) — works on Android, Desktop, and installed iOS web apps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subscribed ? (
            <>
              {signedIn && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={testing}
                  onClick={() => void handleSendTest()}
                >
                  <Send className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Send Test Alert</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={busy}
                onClick={() => void handleEnable()}
              >
                <span>Update Topics</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                loading={busy}
                onClick={() => void handleDisable()}
              >
                <span>Disable on Device</span>
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={busy}
              onClick={() => void handleEnable()}
            >
              <Bell className="size-4 shrink-0" aria-hidden="true" />
              <span>Enable Push Notifications</span>
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <ToastBanner variant={feedback.variant} message={feedback.message} />
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {TOPIC_OPTIONS.map((topic) => (
          <label
            key={topic.id}
            className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas p-3 text-sm text-ink"
          >
            <input
              type="checkbox"
              checked={selectedTopics.includes(topic.id)}
              onChange={() => toggleTopic(topic.id)}
              className="mt-0.5 size-4 shrink-0 accent-forest"
            />
            <span className="min-w-0">
              <strong className="block text-sm">{topic.label}</strong>
              <span className="text-xs text-muted">{topic.desc}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

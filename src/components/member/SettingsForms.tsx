"use client";

import * as React from "react";
import { useActionState } from "react";
import { Save, Shield } from "@/components/icons";
import {
  submitDataSubjectRequestAction,
  updateDirectoryPrivacyAction,
  updateNotificationPreferencesAction,
} from "@/app/member/settings/actions";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { Button, FormField, Select, Textarea } from "@/components/ui";

export function DirectoryPrivacyForm({
  directoryOptIn,
  showEmailInDirectory,
  showPhoneInDirectory,
}: {
  directoryOptIn: boolean;
  showEmailInDirectory: boolean;
  showPhoneInDirectory: boolean;
}) {
  const [optIn, setOptIn] = React.useState(directoryOptIn);
  const [state, formAction, isPending] = useActionState(
    updateDirectoryPrivacyAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <form action={formAction} className="space-y-4">
      <ActionFeedback state={state} />

      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas p-3.5 text-sm text-ink">
        <input
          type="checkbox"
          name="directory_opt_in"
          checked={optIn}
          onChange={(e) => setOptIn(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-forest"
        />
        <span className="min-w-0">
          <strong className="block">Opt in to Verified Member Directory</strong>
          <span className="text-xs text-muted">
            Allow other verified TPYA members to discover your name, profession, and skills in the directory.
          </span>
        </span>
      </label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas p-3 text-sm text-ink">
          <input
            type="checkbox"
            name="show_email_in_directory"
            defaultChecked={showEmailInDirectory}
            disabled={!optIn}
            className="mt-0.5 size-4 shrink-0 accent-forest"
          />
          <span className="min-w-0">Allow email contact badge in directory</span>
        </label>

        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas p-3 text-sm text-ink">
          <input
            type="checkbox"
            name="show_phone_in_directory"
            defaultChecked={showPhoneInDirectory}
            disabled={!optIn}
            className="mt-0.5 size-4 shrink-0 accent-forest"
          />
          <span className="min-w-0">Allow phone contact badge in directory</span>
        </label>
      </div>

      <Button type="submit" loading={isPending} className="w-full sm:w-auto">
        <Save className="size-4 shrink-0" aria-hidden="true" />
        <span>Save Directory Privacy</span>
      </Button>
    </form>
  );
}

export function NotificationPreferencesForm({
  prefs,
}: {
  prefs: {
    push_enabled: boolean;
    email_enabled: boolean;
    sms_enabled: boolean;
    whatsapp_enabled: boolean;
    in_app_announcements: boolean;
    in_app_events: boolean;
    in_app_opportunities: boolean;
    in_app_marketplace: boolean;
    in_app_messages: boolean;
  };
}) {
  const [state, formAction, isPending] = useActionState(
    updateNotificationPreferencesAction,
    INITIAL_ACTION_STATE,
  );

  const items: { name: keyof typeof prefs; label: string; desc: string }[] = [
    {
      name: "push_enabled",
      label: "Push Notifications (All Devices)",
      desc: "Deliver instant web & mobile push alerts to your subscribed devices.",
    },
    {
      name: "email_enabled",
      label: "Email Notifications",
      desc: "Receive official updates and application notices by email.",
    },
    {
      name: "whatsapp_enabled",
      label: "WhatsApp Alerts",
      desc: "Urgent estate notices when WhatsApp broadcasts are active.",
    },
    {
      name: "sms_enabled",
      label: "SMS Alerts",
      desc: "Critical security or membership reminders via SMS.",
    },
    {
      name: "in_app_announcements",
      label: "Announcements",
      desc: "Show announcement alerts in your inbox and push feed.",
    },
    {
      name: "in_app_events",
      label: "Event Reminders",
      desc: "Updates on new community events and RSVP changes.",
    },
    {
      name: "in_app_opportunities",
      label: "Opportunity Alerts",
      desc: "New published opportunities and submission updates.",
    },
    {
      name: "in_app_marketplace",
      label: "Marketplace Updates",
      desc: "Updates on your business profile, listings, and buyer enquiries.",
    },
    {
      name: "in_app_messages",
      label: "Buyer & Seller Messages",
      desc: "Instant alerts when someone messages you to buy or replies to your enquiry.",
    },
  ];

  return (
    <form action={formAction} className="space-y-4">
      <ActionFeedback state={state} />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {items.map((item) => (
          <label
            key={item.name}
            className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas p-3 text-sm text-ink"
          >
            <input
              type="checkbox"
              name={item.name}
              defaultChecked={prefs[item.name]}
              className="mt-0.5 size-4 shrink-0 accent-forest"
            />
            <span className="min-w-0">
              <strong className="block text-sm">{item.label}</strong>
              <span className="text-xs text-muted">{item.desc}</span>
            </span>
          </label>
        ))}
      </div>

      <Button type="submit" loading={isPending} className="w-full sm:w-auto">
        <Save className="size-4 shrink-0" aria-hidden="true" />
        <span>Save Notification Preferences</span>
      </Button>
    </form>
  );
}

export function DataSubjectRequestForm() {
  const [state, formAction, isPending] = useActionState(
    submitDataSubjectRequestAction,
    INITIAL_ACTION_STATE,
  );

  return (
    <form action={formAction} className="space-y-4">
      <ActionFeedback state={state} />

      <FormField
        id="ndpa_request_type"
        label="Request Type (Nigeria Data Protection Act)"
        required
        error={state.fieldErrors?.request_type?.[0]}
      >
        <Select
          name="request_type"
          defaultValue="access"
          options={[
            { value: "access", label: "Data Access (Export my personal data)" },
            {
              value: "correction",
              label: "Data Correction (Rectify inaccurate records)",
            },
            {
              value: "deletion",
              label: "Data Deletion (Request account/data erasure)",
            },
          ]}
        />
      </FormField>

      <FormField
        id="ndpa_request_note"
        label="Request Details"
        required
        hint="Specify the records you want accessed, corrected, or deleted."
        error={state.fieldErrors?.request_note?.[0]}
      >
        <Textarea
          name="request_note"
          required
          rows={3}
          placeholder="Describe your NDPA request clearly..."
        />
      </FormField>

      <Button
        type="submit"
        variant="outline"
        loading={isPending}
        className="w-full sm:w-auto"
      >
        <Shield className="size-4 shrink-0" aria-hidden="true" />
        <span>Submit NDPA Request</span>
      </Button>
    </form>
  );
}

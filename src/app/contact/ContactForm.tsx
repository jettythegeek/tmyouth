"use client";

import * as React from "react";
import Link from "next/link";
import { CopyButton, CopyButtonIcon, Reveal } from "@/components/animate-ui";
import { Check, CheckCircle2, FileText, Lock, Send } from "@/components/icons";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Select,
  Textarea,
  ToastBanner,
} from "@/components/ui";
import { ENQUIRY_CATEGORY_LABELS } from "@/lib/format";
import {
  submitContactEnquiry,
  type ContactActionState,
} from "./actions";

const INITIAL_STATE: ContactActionState = { success: false };

const CATEGORY_OPTIONS = Object.entries(ENQUIRY_CATEGORY_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

export interface ContactFormProps {
  defaultCategory?: string;
  defaultName?: string;
  defaultContact?: string;
}

export function ContactForm(props: ContactFormProps) {
  const [formKey, setFormKey] = React.useState(0);
  return (
    <ContactFormInner
      key={formKey}
      {...props}
      onResetForm={() => setFormKey((k) => k + 1)}
    />
  );
}

function ContactFormInner({
  defaultCategory = "general",
  defaultName = "",
  defaultContact = "",
  onResetForm,
}: ContactFormProps & { onResetForm: () => void }) {
  const [state, formAction, isPending] = React.useActionState(
    submitContactEnquiry,
    INITIAL_STATE,
  );
  const [category, setCategory] = React.useState(
    CATEGORY_OPTIONS.some((c) => c.value === defaultCategory)
      ? defaultCategory
      : "general",
  );
  const successRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (state.success) {
      successRef.current?.focus();
    }
  }, [state.success]);

  const isSensitiveCategory =
    category === "welfare" || category === "complaint";

  if (state.success && state.referenceNumber) {
    return (
      <Reveal inView={false} offset={14} zoom>
        <Card className="border-[#b7dfc2] bg-[#e8f5ec]/60">
          <CardContent className="p-6 sm:p-8">
            <div
              ref={successRef}
              tabIndex={-1}
              role="status"
              className="space-y-4 focus:outline-none"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 size-6 shrink-0 text-[#14532d]"
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-bold text-[#14532d]">
                    Enquiry submitted successfully
                  </h2>
                  <p className="text-sm leading-relaxed text-[#14532d]/90">
                    Thank you for contacting TPYA. Please keep your reference code
                    for follow-up:
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#b7dfc2] bg-surface px-4 py-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Reference Number
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-forest-dark">
                    {state.referenceNumber}
                  </p>
                </div>
                <CopyButton
                  content={state.referenceNumber}
                  aria-label="Copy reference number"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-soft px-3 py-2 text-xs font-semibold text-forest-dark transition-colors hover:bg-soft-strong cursor-pointer"
                >
                  <CopyButtonIcon
                    icon={<FileText className="size-4" aria-hidden="true" />}
                    copiedIcon={<Check className="size-4 text-forest" aria-hidden="true" />}
                  />
                  <span>Copy</span>
                </CopyButton>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onResetForm}
                >
                  Submit another enquiry
                </Button>
                <Link
                  href="/"
                  className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-forest hover:underline"
                >
                  Return home
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </Reveal>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle id="contact-form-heading">Send an Enquiry</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          action={formAction}
          aria-labelledby="contact-form-heading"
          className="space-y-5"
        >
          {state.error && (
            <ToastBanner variant="error" message={state.error} />
          )}

          {/* Honeypot field hidden from screen readers and keyboard navigation */}
          <input
            type="text"
            name="website_hp"
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            className="hidden"
          />

          <FormField
            id="sender_name"
            label="Your Full Name"
            required
            error={state.fieldErrors?.sender_name}
          >
            <Input
              name="sender_name"
              defaultValue={defaultName}
              autoComplete="name"
              placeholder="e.g. Amina Bello"
              enterKeyHint="next"
              required
              hasError={Boolean(state.fieldErrors?.sender_name)}
            />
          </FormField>

          <FormField
            id="sender_contact"
            label="Email Address or Phone Number"
            hint="Provide an active email or phone number so our team can respond."
            required
            error={state.fieldErrors?.sender_contact}
          >
            <Input
              name="sender_contact"
              defaultValue={defaultContact}
              autoComplete="email"
              spellCheck={false}
              placeholder="e.g. name@example.com or 0803 000 0000"
              enterKeyHint="next"
              required
              hasError={Boolean(state.fieldErrors?.sender_contact)}
            />
          </FormField>

          <FormField
            id="category"
            label="Enquiry Category"
            required
            error={state.fieldErrors?.category}
          >
            <Select
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={CATEGORY_OPTIONS}
              required
              hasError={Boolean(state.fieldErrors?.category)}
            />
          </FormField>

          {/* Confidentiality Notice */}
          <div
            className={[
              "flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm leading-relaxed",
              isSensitiveCategory
                ? "border-[#e6cb88] bg-[#fdf6e7] text-[#6d4e0e]"
                : "border-border bg-soft/60 text-muted",
            ].join(" ")}
          >
            <Lock
              className="mt-0.5 size-4 shrink-0 text-forest"
              aria-hidden="true"
            />
            <p>
              <strong>Confidentiality Protection:</strong>{" "}
              <span className="font-medium">Welfare Support</span> and{" "}
              <span className="font-medium">Complaint</span> submissions are
              strictly restricted from general administrators and routed only to
              designated Welfare &amp; sensitive-enquiry officers.
            </p>
          </div>

          <FormField
            id="subject"
            label="Subject"
            required
            error={state.fieldErrors?.subject}
          >
            <Input
              name="subject"
              placeholder="Brief summary of your enquiry"
              enterKeyHint="next"
              required
              hasError={Boolean(state.fieldErrors?.subject)}
            />
          </FormField>

          <FormField
            id="message"
            label="Message"
            hint="Minimum 10 characters. Please avoid sharing sensitive banking PINs or passwords."
            required
            error={state.fieldErrors?.message}
          >
            <Textarea
              name="message"
              rows={5}
              placeholder="Write your message clearly..."
              required
              hasError={Boolean(state.fieldErrors?.message)}
            />
          </FormField>

          <div className="space-y-1.5">
            <label
              htmlFor="consent_given"
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-canvas/70 p-3 text-sm text-ink"
            >
              <input
                id="consent_given"
                name="consent_given"
                type="checkbox"
                required
                className="mt-0.5 size-5 shrink-0 accent-forest"
              />
              <span className="leading-relaxed">
                I consent to TPYA collecting and routing this enquiry in line
                with the{" "}
                <Link
                  href="/privacy"
                  className="font-semibold text-forest underline"
                >
                  NDPA Privacy Notice
                </Link>
                .
              </span>
            </label>
            {state.fieldErrors?.consent_given && (
              <p role="alert" className="text-sm font-medium text-[#b42318]">
                {state.fieldErrors.consent_given}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isPending}
          >
            <Send className="size-4" aria-hidden="true" />
            <span>Submit Enquiry</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

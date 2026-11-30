"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MailCheck } from "@/components/icons";
import {
  Button,
  FormField,
  Input,
  PasswordInput,
  SparkAccent,
  StickerBadge,
  ToastBanner,
} from "@/components/ui";
import {
  signUpAccountAction,
  type SignUpActionState,
} from "@/app/join/actions";

const INITIAL_STATE: SignUpActionState = {};

export function SignUpForm() {
  const [state, formAction, isPending] = React.useActionState(
    signUpAccountAction,
    INITIAL_STATE,
  );
  const [confirmError, setConfirmError] = React.useState<string | undefined>();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirm_password") ?? "");

    if (password !== confirmPassword) {
      event.preventDefault();
      setConfirmError("Passwords do not match. Please check and try again.");
      return;
    }

    setConfirmError(undefined);
  }

  if (state.needsEmailConfirmation) {
    return (
      <div
        role="status"
        className="rounded-3xl border border-[#1C4425]/12 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="space-y-4">
          <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-[#E5F0D5] text-[#1C4425]">
            <MailCheck className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <StickerBadge variant="lime" tilt="left">
              Almost there
            </StickerBadge>
            <h1 className="font-display pt-1 text-2xl font-bold tracking-tight text-[#1C4425]">
              Confirm your email
            </h1>
            <p className="text-sm leading-relaxed text-[#385147]">
              We sent a link to <strong className="text-[#1C4425]">{state.email}</strong>.
              Open it to activate your account and continue to your TPYA profile.
            </p>
          </div>

          <Link
            href="/login?next=/join"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#D64215] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#BC370E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D64215]"
          >
            <span>Sign in after confirming</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#1C4425]/12 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <StickerBadge variant="orange" tilt="left" className="bg-[#D64215] text-white">
              Youth Portal
            </StickerBadge>
            <SparkAccent color="yellow" className="size-5" />
          </div>
          <h1 className="font-display pt-1 text-2xl font-bold tracking-tight text-[#1C4425] sm:text-3xl">
            Join TPYA
          </h1>
        </div>

        <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl border border-[#1C4425]/10 bg-[#F1F8E7]">
          <Image
            src="/illustrations/hub-membership.jpg"
            alt=""
            fill
            sizes="56px"
            className="object-cover"
          />
        </div>
      </div>

      <div className="space-y-4">
        {state.error && <ToastBanner variant="error" message={state.error} />}

        <form action={formAction} onSubmit={handleSubmit} className="space-y-4">
          <FormField
            id="signup-full-name"
            label="Full Name"
            required
            error={state.fieldErrors?.full_name}
          >
            <Input
              name="full_name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Chidi Okafor"
              enterKeyHint="next"
              required
              hasError={Boolean(state.fieldErrors?.full_name)}
            />
          </FormField>

          <FormField
            id="signup-email"
            label="Email"
            required
            error={state.fieldErrors?.email}
          >
            <Input
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              placeholder="you@example.com"
              enterKeyHint="next"
              required
              hasError={Boolean(state.fieldErrors?.email)}
            />
          </FormField>

          <FormField
            id="signup-password"
            label="Password"
            hint="At least 8 characters."
            required
            error={state.fieldErrors?.password}
          >
            <PasswordInput
              name="password"
              autoComplete="new-password"
              minLength={8}
              placeholder="Create a password"
              enterKeyHint="next"
              required
              onChange={() => confirmError && setConfirmError(undefined)}
              hasError={Boolean(state.fieldErrors?.password)}
            />
          </FormField>

          <FormField
            id="signup-confirm-password"
            label="Confirm Password"
            required
            error={confirmError}
          >
            <PasswordInput
              name="confirm_password"
              autoComplete="new-password"
              minLength={8}
              placeholder="Re-enter your password"
              enterKeyHint="done"
              required
              onChange={() => confirmError && setConfirmError(undefined)}
              hasError={Boolean(confirmError)}
            />
          </FormField>

          <div className="pt-1">
            <Button
              type="submit"
              variant="orange"
              size="lg"
              fullWidth
              loading={isPending}
              className="!bg-[#D64215] !text-white hover:!bg-[#BC370E] active:!bg-[#A62F0B] focus-visible:!outline-[#D64215]"
            >
              <span>Create Account</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </form>

        <p className="border-t border-[#E2E8E1] pt-4 text-center text-sm text-[#4A6158]">
          Already have an account?{" "}
          <Link
            href="/login?next=/join"
            className="font-semibold text-[#D64215] underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

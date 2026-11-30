"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  motionTokens,
  useShouldReduceMotion,
} from "@animate-ui/react/utils/motion";
import {
  AutoHeight,
  Highlight,
  HighlightItem,
  Reveal,
} from "@/components/animate-ui";
import { KeyRound, LogIn, Mail, Sparkles } from "@/components/icons";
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
  resetPasswordAction,
  sendMagicLinkAction,
  signInWithPasswordAction,
  type LoginActionState,
} from "./actions";

type AuthMode = "password" | "magic_link" | "reset_password";

export interface LoginFormProps {
  initialNext: string;
  initialError?: string;
  initialMessage?: string;
}

const EMPTY_STATE: LoginActionState = {};

export function LoginForm({
  initialNext,
  initialError,
  initialMessage,
}: LoginFormProps) {
  const [mode, setMode] = React.useState<AuthMode>("password");
  const reduce = useShouldReduceMotion();

  const [pwState, pwAction, pwPending] = React.useActionState(
    signInWithPasswordAction,
    EMPTY_STATE,
  );
  const [magicState, magicAction, magicPending] = React.useActionState(
    sendMagicLinkAction,
    EMPTY_STATE,
  );
  const [resetState, resetAction, resetPending] = React.useActionState(
    resetPasswordAction,
    EMPTY_STATE,
  );

  const activeState =
    mode === "password"
      ? pwState
      : mode === "magic_link"
        ? magicState
        : resetState;

  return (
    <Reveal inView={false} offset={14} zoom className="mx-auto w-full max-w-md">
      <div className="w-full rounded-3xl border border-[#1C4425]/12 bg-white p-5 shadow-sm sm:p-8">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <StickerBadge
                  variant="orange"
                  tilt="left"
                  className="bg-[#D64215] text-white"
                >
                  Member Hub
                </StickerBadge>
                <SparkAccent color="yellow" className="size-5" />
              </div>
              <h1 className="font-display pt-1 text-2xl font-bold tracking-tight text-[#1C4425] sm:text-3xl">
                Sign in to TPYA
              </h1>
            </div>

            <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl border border-[#1C4425]/10 bg-[#F1F8E7]">
              <Image
                src="/illustrations/page-auth.jpg"
                alt=""
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
          </div>

          {/* Accessible Mode Tabs with Animate UI Highlight */}
          <div
            role="tablist"
            aria-label="Sign in method"
            className="rounded-2xl border border-[#1C4425]/10 bg-[#F1F8E7] p-1"
          >
            <Highlight
              mode="parent"
              controlledItems
              value={mode === "reset_password" ? null : mode}
              className="rounded-xl bg-[#D64215] shadow-xs"
              containerClassName="grid grid-cols-2 gap-1.5"
            >
              <HighlightItem value="password" asChild>
                <button
                  type="button"
                  role="tab"
                  id="tab-password"
                  aria-selected={mode === "password"}
                  aria-controls="panel-password"
                  onClick={() => setMode("password")}
                  className={[
                    "relative z-1 inline-flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm",
                    mode === "password"
                      ? "text-white"
                      : "text-[#385147] hover:text-[#1C4425]",
                  ].join(" ")}
                >
                  <KeyRound className="size-4 shrink-0" aria-hidden="true" />
                  <span>Password</span>
                </button>
              </HighlightItem>

              <HighlightItem value="magic_link" asChild>
                <button
                  type="button"
                  role="tab"
                  id="tab-magic-link"
                  aria-selected={mode === "magic_link"}
                  aria-controls="panel-magic-link"
                  onClick={() => setMode("magic_link")}
                  className={[
                    "relative z-1 inline-flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm",
                    mode === "magic_link"
                      ? "text-white"
                      : "text-[#385147] hover:text-[#1C4425]",
                  ].join(" ")}
                >
                  <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                  <span>Magic Link</span>
                </button>
              </HighlightItem>
            </Highlight>
          </div>
        </div>

        <div className="space-y-5 pt-5">
          {initialError && !activeState.error && (
            <ToastBanner variant="error" message={initialError} />
          )}
          {initialMessage &&
            !activeState.error &&
            !activeState.successMessage && (
              <ToastBanner variant="info" message={initialMessage} />
            )}
          {activeState.error && (
            <ToastBanner variant="error" message={activeState.error} />
          )}
          {activeState.successMessage && (
            <ToastBanner variant="success" message={activeState.successMessage} />
          )}

          <AutoHeight deps={[mode, activeState.error, activeState.successMessage]}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mode}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={
                  reduce
                    ? { duration: 0.12 }
                    : { duration: 0.2, ease: motionTokens.ease.out }
                }
              >
                {mode === "password" && (
          <div
            id="panel-password"
            role="tabpanel"
            aria-labelledby="tab-password"
            className="space-y-4"
          >
            <form action={pwAction} className="space-y-4">
              <input type="hidden" name="next" value={initialNext} />

              <FormField
                id="login-identifier"
                label="Phone Number, Username, or Email"
                required
                error={pwState.fieldErrors?.identifier ?? pwState.fieldErrors?.email}
              >
                <Input
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="e.g. 0803 123 4567 or @chidi.okafor"
                  enterKeyHint="next"
                  required
                  hasError={Boolean(
                    pwState.fieldErrors?.identifier ??
                      pwState.fieldErrors?.email,
                  )}
                />
              </FormField>

              <FormField
                id="login-password"
                label="Password"
                required
                error={pwState.fieldErrors?.password}
              >
                <PasswordInput
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  enterKeyHint="done"
                  required
                  hasError={Boolean(pwState.fieldErrors?.password)}
                />
              </FormField>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setMode("reset_password")}
                  className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-[#1C4425] underline-offset-4 hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <Button
                type="submit"
                variant="orange"
                size="lg"
                fullWidth
                loading={pwPending}
                className="!bg-[#D64215] !text-white hover:!bg-[#BC370E] active:!bg-[#A62F0B] focus-visible:!outline-[#D64215]"
              >
                <LogIn className="size-4" aria-hidden="true" />
                <span>Sign In</span>
              </Button>
            </form>
          </div>
        )}

        {mode === "magic_link" && (
          <div
            id="panel-magic-link"
            role="tabpanel"
            aria-labelledby="tab-magic-link"
            className="space-y-4"
          >
            <p className="text-sm leading-relaxed text-[#4A6158]">
              Available for accounts with an email address saved on file —
              otherwise sign in with your phone number or username and password.
            </p>
            <form action={magicAction} className="space-y-4">
              <input type="hidden" name="next" value={initialNext} />

              <FormField
                id="magic-email"
                label="Email"
                required
                error={magicState.fieldErrors?.email}
              >
                <Input
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="you@example.com"
                  enterKeyHint="done"
                  required
                  hasError={Boolean(magicState.fieldErrors?.email)}
                />
              </FormField>

              <Button
                type="submit"
                variant="orange"
                size="lg"
                fullWidth
                loading={magicPending}
                className="!bg-[#D64215] !text-white hover:!bg-[#BC370E] active:!bg-[#A62F0B] focus-visible:!outline-[#D64215]"
              >
                <Mail className="size-4" aria-hidden="true" />
                <span>Send Magic Link</span>
              </Button>
            </form>
          </div>
        )}

        {mode === "reset_password" && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-[#4A6158]">
              Enter the email linked to your account to receive a reset link. If
              you registered without an email, reach out via{" "}
              <Link
                href="/contact?category=membership"
                className="font-semibold text-[#D64215] underline"
              >
                Membership Support
              </Link>
              .
            </p>
            <form action={resetAction} className="space-y-4">
              <FormField
                id="reset-email"
                label="Email"
                required
                error={resetState.fieldErrors?.email}
              >
                <Input
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="you@example.com"
                  enterKeyHint="done"
                  required
                  hasError={Boolean(resetState.fieldErrors?.email)}
                />
              </FormField>

              <Button
                type="submit"
                variant="orange"
                size="lg"
                fullWidth
                loading={resetPending}
                className="!bg-[#D64215] !text-white hover:!bg-[#BC370E] active:!bg-[#A62F0B] focus-visible:!outline-[#D64215]"
              >
                <Mail className="size-4" aria-hidden="true" />
                <span>Send Reset Link</span>
              </Button>

              <button
                type="button"
                onClick={() => setMode("password")}
                className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl text-sm font-semibold text-[#1C4425] transition-colors hover:bg-[#F1F8E7]"
              >
                Back to password sign in
              </button>
            </form>
          </div>
        )}
              </motion.div>
            </AnimatePresence>
          </AutoHeight>

        <p className="border-t border-[#E2E8E1] pt-4 text-center text-sm text-[#4A6158]">
          New to Trademore Estate?{" "}
          <Link
            href="/join"
            className="inline-flex min-h-11 items-center font-semibold text-[#D64215] underline-offset-4 hover:underline"
          >
            Join TPYA
          </Link>
        </p>
      </div>
      </div>
    </Reveal>
  );
}

"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isSyntheticPhoneEmail } from "@/lib/format";
import { callAuthPhoneOnboarding } from "@/lib/supabase/edge-auth";
import { createClient } from "@/lib/supabase/server";
import { loginIdentifierSchema, magicLinkSchema } from "@/lib/validators";

export interface LoginActionState {
  error?: string;
  successMessage?: string;
  fieldErrors?: {
    identifier?: string;
    email?: string;
    password?: string;
  };
}

function sanitizeNextPath(
  raw: string | null | undefined,
  fallback = "/member/dashboard",
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return fallback;
  }
  return trimmed;
}

async function resolveSiteUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  if (host) {
    return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

export async function signInWithPasswordAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const identifier = String(
    formData.get("identifier") ?? formData.get("email") ?? "",
  );
  const password = String(formData.get("password") ?? "");
  const nextPath = sanitizeNextPath(String(formData.get("next") ?? ""));

  const parsed = loginIdentifierSchema.safeParse({ identifier, password });
  if (!parsed.success) {
    const fieldErrors: LoginActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "identifier" && !fieldErrors.identifier) {
        fieldErrors.identifier = issue.message;
      } else if (key === "password" && !fieldErrors.password) {
        fieldErrors.password = issue.message;
      }
    }
    return {
      error: parsed.error.issues[0]?.message ?? "Check your sign-in details.",
      fieldErrors,
    };
  }

  const edgeRes = await callAuthPhoneOnboarding<{
    access_token?: string;
    refresh_token?: string;
  }>({
    action: "signin",
    identifier: parsed.data.identifier,
    password: parsed.data.password,
  });

  if (
    !edgeRes.ok ||
    !edgeRes.data.access_token ||
    !edgeRes.data.refresh_token
  ) {
    return {
      error:
        edgeRes.data.error ??
        "Invalid phone number, username, email, or password.",
    };
  }

  const supabase = await createClient();
  const { error: sessionError } = await supabase.auth.setSession({
    access_token: edgeRes.data.access_token,
    refresh_token: edgeRes.data.refresh_token,
  });

  if (sessionError) {
    return {
      error: "Unable to start your session. Please try signing in again.",
    };
  }

  redirect(nextPath);
}

export async function sendMagicLinkAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "");
  const nextPath = sanitizeNextPath(String(formData.get("next") ?? ""));

  const parsed = magicLinkSchema.safeParse({ email });
  if (!parsed.success) {
    const msg =
      parsed.error.issues[0]?.message ?? "Enter a valid email address.";
    return {
      error: msg,
      fieldErrors: { email: msg },
    };
  }
  if (isSyntheticPhoneEmail(parsed.data.email)) {
    const msg = "Enter a valid personal email address.";
    return {
      error: msg,
      fieldErrors: { email: msg },
    };
  }

  const [supabase, siteUrl] = await Promise.all([
    createClient(),
    resolveSiteUrl(),
  ]);

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${siteUrl}/auth/confirm?next=${encodeURIComponent(nextPath)}`,
    },
  });

  if (error) {
    return {
      error:
        "We could not send a magic link to that address. Ensure an email is linked to your account or sign in with your phone number and password.",
    };
  }

  return {
    successMessage:
      "Check your email inbox for your one-click sign-in link. It expires shortly for your security.",
  };
}

export async function resetPasswordAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "");

  const parsed = magicLinkSchema.safeParse({ email });
  if (!parsed.success) {
    const msg =
      parsed.error.issues[0]?.message ?? "Enter a valid email address.";
    return {
      error: msg,
      fieldErrors: { email: msg },
    };
  }
  if (isSyntheticPhoneEmail(parsed.data.email)) {
    const msg = "Enter a valid personal email address.";
    return {
      error: msg,
      fieldErrors: { email: msg },
    };
  }

  const [supabase, siteUrl] = await Promise.all([
    createClient(),
    resolveSiteUrl(),
  ]);

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo: `${siteUrl}/auth/confirm?next=${encodeURIComponent("/member/settings")}`,
    },
  );

  if (error) {
    return {
      error:
        "Unable to send password reset instructions right now. Please try again shortly.",
    };
  }

  return {
    successMessage:
      "If an account with that email address exists, a password reset link has been sent.",
  };
}

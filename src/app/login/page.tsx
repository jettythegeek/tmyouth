import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PublicShell } from "@/components/layout/PublicShell";
import { SparkAccent, StickerBadge } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getPublicShellData } from "@/lib/public-shell-props";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to your Trademore Progressive Youth Association (TPYA) account in Trademore Estate, Ubani, Umuahia.",
};

function sanitizeNextPath(
  raw: string | undefined,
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

const ERROR_MESSAGES: Record<string, string> = {
  auth_callback_failed:
    "Your sign-in link expired or could not be verified. Please sign in again or request a fresh link.",
};

const INFO_MESSAGES: Record<string, string> = {
  signed_out: "You have been signed out safely.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string; message?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [{ next, error, message }, user, shellData] = await Promise.all([
    searchParams,
    getCurrentUser(),
    getPublicShellData(),
  ]);

  const safeNext = sanitizeNextPath(next);

  if (user) {
    redirect(safeNext);
  }

  return (
    <PublicShell {...shellData}>
      <section className="relative overflow-hidden bg-[#F1F8E7] py-10 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#93D35C]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-8 h-64 w-64 rounded-full bg-[#FEB835]/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-md px-4 sm:px-6">
          <div className="mb-3 flex items-center justify-between px-1">
            <StickerBadge variant="yellow" tilt="left">
              Ubani · Umuahia
            </StickerBadge>
            <SparkAccent color="orange" className="size-6" />
          </div>

          <LoginForm
            initialNext={safeNext}
            initialError={error ? ERROR_MESSAGES[error] : undefined}
            initialMessage={message ? INFO_MESSAGES[message] : undefined}
          />
        </div>
      </section>
    </PublicShell>
  );
}

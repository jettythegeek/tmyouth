import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Home, Mail, Megaphone } from "@/components/icons";
import { PublicShell } from "@/components/layout/PublicShell";
import { Reveal } from "@/components/animate-ui";
import { Badge, Card, CardContent, buttonStyles } from "@/components/ui";
import { getPublicShellData } from "@/lib/public-shell-props";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The requested TPYA portal page could not be found.",
};

export default async function NotFound() {
  const shellData = await getPublicShellData();

  return (
    <PublicShell {...shellData}>
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <Reveal inView={false} offset={14} zoom>
          <Card>
          <CardContent className="space-y-6 p-6 text-center sm:p-10">
            <Badge variant="gold">404 · Not Found</Badge>

            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                We could not find that page
              </h1>
              <p className="text-sm leading-relaxed text-muted sm:text-base">
                The page or notice you are looking for may have been moved,
                archived, or does not exist.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center">
              <Link href="/" className={buttonStyles({ variant: "primary" })}>
                <Home className="size-4" aria-hidden="true" />
                <span>Return Home</span>
              </Link>
              <Link
                href="/announcements"
                className={buttonStyles({ variant: "outline" })}
              >
                <Megaphone className="size-4" aria-hidden="true" />
                <span>Announcements</span>
              </Link>
              <Link
                href="/about"
                className={buttonStyles({ variant: "outline" })}
              >
                <Compass className="size-4" aria-hidden="true" />
                <span>About TPYA</span>
              </Link>
              <Link
                href="/contact"
                className={buttonStyles({ variant: "ghost" })}
              >
                <Mail className="size-4" aria-hidden="true" />
                <span>Contact Us</span>
              </Link>
            </div>
          </CardContent>
          </Card>
        </Reveal>
      </div>
    </PublicShell>
  );
}

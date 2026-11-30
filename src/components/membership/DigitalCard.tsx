"use client";

import * as React from "react";
import QRCode from "qrcode";
import { Download, Printer, ShieldCheck, User } from "@/components/icons";
import { CardTilt } from "../animate-ui";
import { Button } from "../ui/Button";
import { StatusBadge } from "../ui/StatusBadge";

export interface DigitalCardProps {
  fullName: string;
  membershipNumber: string;
  status: string;
  issuedAt?: string | null;
  verificationUrl: string;
  avatarUrl?: string | null;
  className?: string;
}

function formatIssuedDate(issuedAt?: string | null): string {
  if (!issuedAt) return "Pending Issuance";
  const parsed = new Date(issuedAt);
  if (Number.isNaN(parsed.getTime())) return issuedAt;
  return new Intl.DateTimeFormat("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(parsed);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function DigitalCard({
  fullName,
  membershipNumber,
  status,
  issuedAt,
  verificationUrl,
  avatarUrl,
  className = "",
}: DigitalCardProps) {
  const [qrState, setQrState] = React.useState<{
    url: string;
    dataUrl: string;
    error: string | null;
  }>({ url: "", dataUrl: "", error: null });
  const [failedAvatarUrl, setFailedAvatarUrl] = React.useState<string | null>(null);
  const [downloading, setDownloading] = React.useState(false);

  const qrDataUrl =
    verificationUrl && qrState.url === verificationUrl ? qrState.dataUrl : "";
  const qrError =
    verificationUrl && qrState.url === verificationUrl ? qrState.error : null;
  const avatarFailed = Boolean(avatarUrl && failedAvatarUrl === avatarUrl);

  React.useEffect(() => {
    if (!verificationUrl) return;
    let cancelled = false;

    QRCode.toDataURL(verificationUrl, {
      margin: 1,
      width: 220,
      errorCorrectionLevel: "M",
      color: {
        dark: "#173D32",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrState({ url: verificationUrl, dataUrl: url, error: null });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrState({
            url: verificationUrl,
            dataUrl: "",
            error: "Unable to generate QR code.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [verificationUrl]);

  const handleDownloadCard = React.useCallback(async () => {
    if (!qrDataUrl) return;
    setDownloading(true);
    try {
      const width = 920;
      const height = 560;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Emerald card background
      drawRoundedRect(ctx, 0, 0, width, height, 32);
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, "#102B23");
      grad.addColorStop(0.55, "#173D32");
      grad.addColorStop(1, "#1F4F41");
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle gold accent strip
      ctx.fillStyle = "#C59B43";
      ctx.fillRect(0, 0, width, 10);

      // Header text
      ctx.fillStyle = "#EDF3EB";
      ctx.font = "700 26px system-ui, -apple-system, sans-serif";
      ctx.fillText("TRADEMORE PROGRESSIVE YOUTH ASSOCIATION", 48, 72);

      ctx.fillStyle = "#E6CB88";
      ctx.font = "600 18px system-ui, -apple-system, sans-serif";
      ctx.fillText("OFFICIAL DIGITAL MEMBERSHIP CARD", 48, 104);

      // Divider
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(48, 132);
      ctx.lineTo(width - 48, 132);
      ctx.stroke();

      // Member details
      ctx.fillStyle = "rgba(237, 243, 235, 0.72)";
      ctx.font = "600 16px system-ui, -apple-system, sans-serif";
      ctx.fillText("MEMBER NAME", 48, 186);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 34px system-ui, -apple-system, sans-serif";
      ctx.fillText(fullName.slice(0, 34), 48, 228);

      ctx.fillStyle = "rgba(237, 243, 235, 0.72)";
      ctx.font = "600 16px system-ui, -apple-system, sans-serif";
      ctx.fillText("MEMBERSHIP ID", 48, 294);

      ctx.fillStyle = "#E6CB88";
      ctx.font = "700 28px monospace";
      ctx.fillText(membershipNumber, 48, 332);

      ctx.fillStyle = "rgba(237, 243, 235, 0.72)";
      ctx.font = "600 16px system-ui, -apple-system, sans-serif";
      ctx.fillText("STATUS", 48, 396);
      ctx.fillText("ISSUED", 300, 396);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 22px system-ui, -apple-system, sans-serif";
      ctx.fillText(status.replaceAll("_", " ").toUpperCase(), 48, 430);
      ctx.fillText(formatIssuedDate(issuedAt), 300, 430);

      // Cream QR card box
      drawRoundedRect(ctx, width - 296, 168, 248, 280, 22);
      ctx.fillStyle = "#F5F7F2";
      ctx.fill();

      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error("QR load failed"));
        qrImg.src = qrDataUrl;
      });
      ctx.drawImage(qrImg, width - 274, 186, 204, 204);

      ctx.fillStyle = "#173D32";
      ctx.font = "600 14px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SCAN TO VERIFY", width - 172, 424);
      ctx.textAlign = "left";

      // Footer
      ctx.fillStyle = "rgba(237, 243, 235, 0.75)";
      ctx.font = "500 14px system-ui, -apple-system, sans-serif";
      ctx.fillText(`Verify online: ${verificationUrl}`, 48, 514);

      const pngUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = pngUrl;
      link.download = `tpya-card-${membershipNumber.replace(/[^a-zA-Z0-9_-]/g, "")}.png`;
      link.click();
    } finally {
      setDownloading(false);
    }
  }, [fullName, issuedAt, membershipNumber, qrDataUrl, status, verificationUrl]);

  const handlePrint = React.useCallback(() => {
    window.print();
  }, []);

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className={["space-y-4", className].filter(Boolean).join(" ")}>
      <CardTilt maxTilt={5} shineColor="#e6cb88" shineOpacity={0.22}>
        <article
          aria-label="TPYA Digital Membership Card"
          className="tpya-print-card relative overflow-hidden rounded-3xl border border-forest-dark/30 bg-gradient-to-br from-forest-dark via-forest to-[#205143] text-white shadow-lg"
        >
        {/* Top gold trim */}
        <div className="h-2 w-full bg-gold" aria-hidden="true" />

        <div className="space-y-5 p-5 sm:p-7">
          {/* Card Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/15 pb-4">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#e6cb88]">
                Trademore Progressive Youth Association
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
                Official Membership Pass
              </h2>
            </div>
            <div className="shrink-0">
              <StatusBadge status={status} />
            </div>
          </div>

          {/* Card Body */}
          <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="space-y-4 min-w-0">
              <div className="flex items-center gap-3.5">
                <div className="flex size-14 sm:size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gold/50 bg-forest-dark/60 text-lg font-bold text-[#e6cb88]">
                  {avatarUrl && !avatarFailed ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={`${fullName} portrait`}
                      className="size-full object-cover"
                      onError={() => setFailedAvatarUrl(avatarUrl ?? null)}
                    />
                  ) : initials ? (
                    <span aria-hidden="true">{initials}</span>
                  ) : (
                    <User className="size-6" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-soft/75">
                    Member Name
                  </p>
                  <p className="font-display text-lg sm:text-xl font-bold text-white break-words">
                    {fullName}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-white/15 bg-black/15 p-3.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-soft/75">
                    Membership ID
                  </p>
                  <p className="font-mono text-base font-bold tracking-wide text-[#e6cb88] break-all">
                    {membershipNumber}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-soft/75">
                    Issued Date
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {formatIssuedDate(issuedAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* QR Block */}
            <div className="mx-auto flex w-full max-w-48 flex-col items-center rounded-2xl bg-canvas p-3 text-center text-forest-dark shadow-sm sm:mx-0">
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt={`QR verification code for ${fullName} (${membershipNumber})`}
                  width={168}
                  height={168}
                  className="size-36 sm:size-40 rounded-lg bg-white p-1"
                />
              ) : (
                <div className="flex size-36 sm:size-40 items-center justify-center rounded-lg bg-white p-3 text-xs font-medium text-muted">
                  {qrError ?? "Generating QR…"}
                </div>
              )}
              <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-forest-dark">
                <ShieldCheck className="size-3.5 text-forest" aria-hidden="true" />
                <span>Scan to Verify</span>
              </span>
            </div>
          </div>

          {/* Card Footer */}
          <div className="flex flex-col gap-1 border-t border-white/15 pt-3 text-xs text-soft/80 sm:flex-row sm:items-center sm:justify-between">
            <span>Trademore Estate, Ubani, Umuahia</span>
            <span className="font-mono text-[11px] text-soft/75 break-all">
              {verificationUrl}
            </span>
          </div>
        </div>
        </article>
      </CardTilt>

      {/* Actions */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap print:hidden">
        <Button
          type="button"
          variant="primary"
          onClick={handleDownloadCard}
          loading={downloading}
          disabled={!qrDataUrl}
        >
          <Download className="size-4" aria-hidden="true" />
          <span>Download Card PNG</span>
        </Button>
        <Button type="button" variant="outline" onClick={handlePrint}>
          <Printer className="size-4" aria-hidden="true" />
          <span>Print Membership Card</span>
        </Button>
      </div>
    </div>
  );
}

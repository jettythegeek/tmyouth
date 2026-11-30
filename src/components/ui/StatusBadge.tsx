import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileEdit,
  HelpCircle,
  Lock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "@/components/icons";
import { Badge, type BadgeVariant } from "./Badge";

export interface StatusBadgeProps {
  status: string;
  labelOverride?: string;
  className?: string;
}

interface StatusConfig {
  label: string;
  variant: BadgeVariant;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  draft: { label: "Draft", variant: "neutral", Icon: FileEdit },
  pending_review: { label: "Pending Review", variant: "warning", Icon: Clock },
  pending: { label: "Pending", variant: "warning", Icon: Clock },
  under_review: { label: "Under Review", variant: "info", Icon: Clock },
  published: { label: "Published", variant: "success", Icon: CheckCircle2 },
  approved: { label: "Approved", variant: "success", Icon: CheckCircle2 },
  verified: { label: "Verified Member", variant: "success", Icon: ShieldCheck },
  active: { label: "Active", variant: "success", Icon: CheckCircle2 },
  inactive: { label: "Inactive", variant: "neutral", Icon: Lock },
  suspended: { label: "Suspended", variant: "danger", Icon: ShieldAlert },
  clarification_requested: {
    label: "Clarification Requested",
    variant: "gold",
    Icon: HelpCircle,
  },
  rejected: { label: "Rejected", variant: "danger", Icon: XCircle },
  cancelled: { label: "Cancelled", variant: "danger", Icon: XCircle },
  flagged: { label: "Flagged", variant: "danger", Icon: AlertCircle },
  open: { label: "Open", variant: "info", Icon: AlertCircle },
  in_progress: { label: "In Progress", variant: "warning", Icon: Clock },
  resolved: { label: "Resolved", variant: "success", Icon: CheckCircle2 },
  closed: { label: "Closed", variant: "neutral", Icon: Lock },
  archived: { label: "Archived", variant: "neutral", Icon: Lock },
};

function formatFallbackStatus(status: string): string {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function StatusBadge({
  status,
  labelOverride,
  className = "",
}: StatusBadgeProps) {
  const normalized = status.trim().toLowerCase();
  const config = STATUS_MAP[normalized] ?? {
    label: formatFallbackStatus(status),
    variant: "neutral" as BadgeVariant,
    Icon: AlertCircle,
  };
  const Icon = config.Icon;

  return (
    <Badge variant={config.variant} className={className}>
      <Icon className="size-3.5 shrink-0" aria-hidden={true} />
      <span>{labelOverride ?? config.label}</span>
    </Badge>
  );
}

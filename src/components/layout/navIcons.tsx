import * as React from "react";
import {
  Award,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckSquare,
  CircleDot,
  ClipboardList,
  CreditCard,
  FileText,
  FolderKanban,
  HeartHandshake,
  Home,
  LayoutDashboard,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  MessageSquareWarning,
  Settings,
  Shield,
  ShieldCheck,
  Store,
  User,
  Users,
  Wallet,
} from "@/components/icons";

const ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
> = {
  home: Home,
  dashboard: LayoutDashboard,
  "layout-dashboard": LayoutDashboard,
  user: User,
  users: Users,
  card: CreditCard,
  "credit-card": CreditCard,
  briefcase: Briefcase,
  opportunities: Briefcase,
  store: Store,
  marketplace: Store,
  calendar: Calendar,
  events: Calendar,
  megaphone: Megaphone,
  announcements: Megaphone,
  message: MessageSquare,
  "message-square": MessageSquare,
  complaint: MessageSquareWarning,
  complaints: MessageSquareWarning,
  "message-square-warning": MessageSquareWarning,
  shield: Shield,
  "shield-check": ShieldCheck,
  settings: Settings,
  file: FileText,
  "file-text": FileText,
  clipboard: ClipboardList,
  "clipboard-list": ClipboardList,
  "check-square": CheckSquare,
  approvals: CheckSquare,
  bell: Bell,
  award: Award,
  building: Building2,
  projects: FolderKanban,
  wallet: Wallet,
  dues: Wallet,
  mail: Mail,
  "map-pin": MapPin,
  community: HeartHandshake,
};

export function NavIcon({
  name,
  className = "size-4.5 shrink-0",
}: {
  name: string;
  className?: string;
}) {
  const key = name.trim().toLowerCase();
  const Icon = ICON_MAP[key] ?? CircleDot;
  return <Icon className={className} aria-hidden={true} />;
}

import type { PermissionCode } from "@/lib/auth";
import type { FeatureFlagKey } from "@/lib/feature-flags";
import type { PortalNavItem } from "@/components/layout/PortalShell";

export interface AdminNavEntry extends PortalNavItem {
  permission?: PermissionCode;
  anyPermission?: PermissionCode[];
  featureFlag?: FeatureFlagKey;
}

export interface MemberNavEntry extends PortalNavItem {
  featureFlag?: FeatureFlagKey;
}

export const MEMBER_NAV_ITEMS: MemberNavEntry[] = [
  { href: "/member/dashboard", label: "Dashboard", iconName: "dashboard" },
  { href: "/member/membership", label: "Membership & Card", iconName: "card" },
  { href: "/member/profile", label: "My Profile", iconName: "user" },
  { href: "/member/announcements", label: "Announcements", iconName: "megaphone" },
  { href: "/member/opportunities", label: "Opportunities", iconName: "briefcase" },
  { href: "/member/saved-opportunities", label: "Saved Opps", iconName: "award" },
  { href: "/member/businesses", label: "My Business", iconName: "store" },
  { href: "/member/listings", label: "Business Listings", iconName: "clipboard" },
  { href: "/member/messages", label: "Marketplace Messages", iconName: "message" },
  { href: "/member/events", label: "Events & RSVPs", iconName: "calendar" },
  { href: "/member/directory", label: "Directory", iconName: "users", featureFlag: "committees" },
  { href: "/member/committees", label: "Committees", iconName: "building", featureFlag: "committees" },
  { href: "/member/documents", label: "Documents", iconName: "file", featureFlag: "documents" },
  { href: "/member/payments", label: "Dues & Receipts", iconName: "wallet", featureFlag: "dues_and_finance" },
  { href: "/member/welfare", label: "Welfare Support", iconName: "community", featureFlag: "welfare_cases" },
  { href: "/member/polls", label: "Community Polls", iconName: "check-square", featureFlag: "polls" },
  { href: "/member/feedback", label: "Feedback & Support", iconName: "message" },
  { href: "/member/notifications", label: "Notifications", iconName: "bell" },
  { href: "/member/settings", label: "Privacy & Settings", iconName: "settings" },
];

export const MEMBER_BOTTOM_TABS: PortalNavItem[] = [
  { href: "/member/dashboard", label: "Home", iconName: "dashboard" },
  { href: "/member/membership", label: "ID Card", iconName: "card" },
  { href: "/member/opportunities", label: "Opps", iconName: "briefcase" },
  { href: "/member/events", label: "Events", iconName: "calendar" },
  { href: "/member/notifications", label: "Alerts", iconName: "bell" },
];

export const ADMIN_NAV_ITEMS: AdminNavEntry[] = [
  { href: "/admin/overview", label: "Overview", iconName: "dashboard" },
  { href: "/admin/applications", label: "Applications", iconName: "check-square", permission: "applications.review" },
  { href: "/admin/members", label: "Members", iconName: "users", permission: "members.read" },
  { href: "/admin/officers", label: "Officers", iconName: "award", anyPermission: ["cms.manage", "roles.manage"] },
  { href: "/admin/roles", label: "Roles & RBAC", iconName: "shield-check", permission: "roles.manage" },
  { href: "/admin/content", label: "CMS Pages", iconName: "file", permission: "cms.manage" },
  { href: "/admin/constitution", label: "Constitution", iconName: "shield", anyPermission: ["constitution.edit", "constitution.approve"] },
  { href: "/admin/announcements", label: "Announcements", iconName: "megaphone", anyPermission: ["announcements.create", "announcements.publish"] },
  { href: "/admin/opportunities", label: "Opportunities", iconName: "briefcase", permission: "opportunities.moderate" },
  { href: "/admin/businesses", label: "Businesses", iconName: "store", permission: "marketplace.moderate" },
  { href: "/admin/listings", label: "Listings & Reports", iconName: "clipboard", permission: "marketplace.moderate" },
  { href: "/admin/reviews", label: "Reviews", iconName: "message", permission: "marketplace.moderate" },
  { href: "/admin/events", label: "Events", iconName: "calendar", permission: "events.manage" },
  { href: "/admin/attendance", label: "Attendance", iconName: "user", anyPermission: ["events.checkin", "events.manage"] },
  { href: "/admin/contacts", label: "Enquiries", iconName: "mail", anyPermission: ["enquiries.manage", "enquiries.manage_sensitive"] },
  { href: "/admin/welfare", label: "Welfare Cases", iconName: "community", permission: "welfare.manage", featureFlag: "welfare_cases" },
  { href: "/admin/finance", label: "Finance & Ledger", iconName: "wallet", anyPermission: ["finance.manage", "finance.view_reports"], featureFlag: "dues_and_finance" },
  { href: "/admin/documents", label: "Documents", iconName: "file", anyPermission: ["documents.manage", "documents.approve"], featureFlag: "documents" },
  { href: "/admin/committees", label: "Committees", iconName: "building", permission: "committees.manage", featureFlag: "committees" },
  { href: "/admin/projects", label: "Projects", iconName: "projects", permission: "projects.manage", featureFlag: "projects" },
  { href: "/admin/polls", label: "Polls", iconName: "check-square", permission: "polls.manage", featureFlag: "polls" },
  { href: "/admin/analytics", label: "Analytics", iconName: "award", anyPermission: ["members.read", "audit.view"] },
  { href: "/admin/notifications", label: "Broadcasts", iconName: "bell", permission: "notifications.send" },
  { href: "/admin/audit-logs", label: "Audit Logs", iconName: "shield", permission: "audit.view" },
  { href: "/admin/settings", label: "Settings", iconName: "settings", permission: "settings.manage" },
];

export const ADMIN_BOTTOM_TABS: PortalNavItem[] = [
  { href: "/admin/overview", label: "Overview", iconName: "dashboard" },
  { href: "/admin/applications", label: "Apps", iconName: "check-square" },
  { href: "/admin/members", label: "Members", iconName: "users" },
  { href: "/admin/contacts", label: "Inbox", iconName: "mail" },
  { href: "/admin/settings", label: "Settings", iconName: "settings" },
];

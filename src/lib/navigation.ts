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
  // Core
  { href: "/member/dashboard", label: "Dashboard", iconName: "dashboard", section: "Core" },
  { href: "/member/membership", label: "Membership & Card", iconName: "card", section: "Core" },
  { href: "/member/notifications", label: "Notifications", iconName: "bell", section: "Core" },
  { href: "/member/announcements", label: "Announcements", iconName: "megaphone", section: "Core" },

  // Community
  { href: "/member/opportunities", label: "Opportunities", iconName: "briefcase", section: "Community" },
  { href: "/member/saved-opportunities", label: "Saved Opps", iconName: "award", section: "Community" },
  { href: "/member/events", label: "Events & RSVPs", iconName: "calendar", section: "Community" },
  { href: "/member/directory", label: "Directory", iconName: "users", featureFlag: "committees", section: "Community" },
  { href: "/member/committees", label: "Committees", iconName: "building", featureFlag: "committees", section: "Community" },
  { href: "/member/projects", label: "Community Projects", iconName: "projects", featureFlag: "projects", section: "Community" },
  { href: "/member/polls", label: "Community Polls", iconName: "check-square", featureFlag: "polls", section: "Community" },

  // Marketplace
  { href: "/member/businesses", label: "My Business", iconName: "store", section: "Marketplace" },
  { href: "/member/listings", label: "Business Listings", iconName: "clipboard", section: "Marketplace" },
  { href: "/member/messages", label: "Marketplace Messages", iconName: "message", section: "Marketplace" },

  // Account & Governance
  { href: "/member/profile", label: "My Profile", iconName: "user", section: "Account & Governance" },
  { href: "/member/documents", label: "Documents", iconName: "file", featureFlag: "documents", section: "Account & Governance" },
  { href: "/member/payments", label: "Dues & Receipts", iconName: "wallet", featureFlag: "dues_and_finance", section: "Account & Governance" },
  { href: "/member/welfare", label: "Welfare Support", iconName: "community", featureFlag: "welfare_cases", section: "Account & Governance" },
  { href: "/member/feedback", label: "Feedback & Support", iconName: "message", section: "Account & Governance" },
  { href: "/member/settings", label: "Privacy & Settings", iconName: "settings", section: "Account & Governance" },
];

export const MEMBER_BOTTOM_TABS: PortalNavItem[] = [
  { href: "/member/dashboard", label: "Home", iconName: "dashboard" },
  { href: "/member/membership", label: "ID Card", iconName: "card" },
  { href: "/member/opportunities", label: "Opps", iconName: "briefcase" },
  { href: "/member/events", label: "Events", iconName: "calendar" },
  { href: "/member/notifications", label: "Alerts", iconName: "bell" },
];

export const ADMIN_NAV_ITEMS: AdminNavEntry[] = [
  // Core Operations
  { href: "/admin/overview", label: "Overview", iconName: "dashboard", section: "Core Operations" },
  { href: "/admin/members", label: "Members", iconName: "users", permission: "members.read", section: "Core Operations" },
  {
    href: "/admin/streets",
    label: "Estate Streets",
    iconName: "map-pin",
    anyPermission: ["settings.manage", "members.manage_status", "directory.manage"],
    section: "Core Operations",
  },
  { href: "/admin/applications", label: "Registrations Log", iconName: "check-square", permission: "applications.review", section: "Core Operations" },
  { href: "/admin/officers", label: "Officers", iconName: "award", anyPermission: ["cms.manage", "roles.manage"], section: "Core Operations" },
  { href: "/admin/roles", label: "Roles & RBAC", iconName: "shield-check", permission: "roles.manage", section: "Core Operations" },

  // Community & Marketplace
  { href: "/admin/announcements", label: "Announcements", iconName: "megaphone", anyPermission: ["announcements.create", "announcements.publish"], section: "Community & Marketplace" },
  { href: "/admin/opportunities", label: "Opportunities", iconName: "briefcase", permission: "opportunities.moderate", section: "Community & Marketplace" },
  { href: "/admin/businesses", label: "Businesses", iconName: "store", permission: "marketplace.moderate", section: "Community & Marketplace" },
  { href: "/admin/listings", label: "Listings & Chats", iconName: "clipboard", permission: "marketplace.moderate", section: "Community & Marketplace" },
  { href: "/admin/reviews", label: "Reviews", iconName: "message", permission: "marketplace.moderate", section: "Community & Marketplace" },
  { href: "/admin/events", label: "Events", iconName: "calendar", permission: "events.manage", section: "Community & Marketplace" },
  { href: "/admin/attendance", label: "Attendance", iconName: "user", anyPermission: ["events.checkin", "events.manage"], section: "Community & Marketplace" },
  { href: "/admin/contacts", label: "Enquiries", iconName: "mail", anyPermission: ["enquiries.manage", "enquiries.manage_sensitive"], section: "Community & Marketplace" },

  // Governance & Content
  { href: "/admin/content", label: "CMS Pages", iconName: "file", permission: "cms.manage", section: "Governance & Content" },
  { href: "/admin/constitution", label: "Constitution", iconName: "shield", anyPermission: ["constitution.edit", "constitution.approve"], section: "Governance & Content" },

  // Phase 2/3 Modules
  { href: "/admin/welfare", label: "Welfare Cases", iconName: "community", permission: "welfare.manage", featureFlag: "welfare_cases", section: "Extended Modules" },
  { href: "/admin/finance", label: "Finance & Ledger", iconName: "wallet", anyPermission: ["finance.manage", "finance.view_reports"], featureFlag: "dues_and_finance", section: "Extended Modules" },
  { href: "/admin/documents", label: "Documents", iconName: "file", anyPermission: ["documents.manage", "documents.approve"], featureFlag: "documents", section: "Extended Modules" },
  { href: "/admin/committees", label: "Committees", iconName: "building", permission: "committees.manage", featureFlag: "committees", section: "Extended Modules" },
  { href: "/admin/projects", label: "Projects", iconName: "projects", permission: "projects.manage", featureFlag: "projects", section: "Extended Modules" },
  { href: "/admin/polls", label: "Polls", iconName: "check-square", permission: "polls.manage", featureFlag: "polls", section: "Extended Modules" },

  // Insights & System
  { href: "/admin/analytics", label: "Analytics", iconName: "award", anyPermission: ["members.read", "audit.view"], section: "Insights & System" },
  { href: "/admin/notifications", label: "Broadcasts & Push", iconName: "bell", permission: "notifications.send", section: "Insights & System" },
  { href: "/admin/audit-logs", label: "Audit Logs", iconName: "shield", permission: "audit.view", section: "Insights & System" },
  { href: "/admin/settings", label: "Settings", iconName: "settings", permission: "settings.manage", section: "Insights & System" },
];

export const ADMIN_BOTTOM_TABS: PortalNavItem[] = [
  { href: "/admin/overview", label: "Overview", iconName: "dashboard" },
  { href: "/admin/members", label: "Members", iconName: "users" },
  { href: "/admin/events", label: "Events", iconName: "calendar" },
  { href: "/admin/contacts", label: "Inbox", iconName: "mail" },
  { href: "/admin/settings", label: "Settings", iconName: "settings" },
];

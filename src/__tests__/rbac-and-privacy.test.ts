import { describe, expect, it } from "vitest";
import {
  hasAnyPermission,
  hasPermission,
  type PermissionCode,
} from "@/lib/auth";
import { ADMIN_NAV_ITEMS, type AdminNavEntry } from "@/lib/navigation";
import {
  MIN_ANALYTICS_COHORT_SIZE,
  aggregateWithSmallGroupSuppression,
  maskEmail,
  stripPrivateProfileFields,
} from "@/lib/privacy";

function canAccessAdminNavItem(
  item: AdminNavEntry,
  permissions: readonly PermissionCode[],
): boolean {
  if (item.permission) {
    return hasPermission(permissions, item.permission);
  }
  if (item.anyPermission && item.anyPermission.length > 0) {
    return hasAnyPermission(permissions, item.anyPermission);
  }
  return true;
}

// Mirrors supabase/migrations/0009_seed_roles_permissions_and_demo.sql
const SUPER_ADMIN_PERMISSIONS: PermissionCode[] = [
  "roles.manage",
  "settings.manage",
  "audit.view",
  "members.read",
  "members.view_private",
  "members.manage_status",
  "applications.review",
  "directory.manage",
  "cms.manage",
  "media.manage",
  "announcements.create",
  "announcements.publish",
  "constitution.edit",
  "constitution.approve",
  "opportunities.moderate",
  "marketplace.moderate",
  "events.manage",
  "events.checkin",
  "enquiries.manage",
  "committees.manage",
  "projects.manage",
  "documents.manage",
  "documents.approve",
  "finance.view_reports",
  "polls.manage",
  "notifications.send",
];

const WELFARE_OFFICER_PERMISSIONS: PermissionCode[] = [
  "members.read",
  "welfare.manage",
  "enquiries.manage",
  "enquiries.manage_sensitive",
  "notifications.send",
];

describe("RBAC permission helpers", () => {
  it("checks single permissions accurately via hasPermission", () => {
    expect(hasPermission(SUPER_ADMIN_PERMISSIONS, "roles.manage")).toBe(true);
    expect(hasPermission(SUPER_ADMIN_PERMISSIONS, "welfare.manage")).toBe(
      false,
    );
    expect(
      hasPermission(SUPER_ADMIN_PERMISSIONS, "enquiries.manage_sensitive"),
    ).toBe(false);
  });

  it("checks multi-permission arrays via hasAnyPermission", () => {
    expect(
      hasAnyPermission(WELFARE_OFFICER_PERMISSIONS, [
        "roles.manage",
        "enquiries.manage_sensitive",
      ]),
    ).toBe(true);
    expect(
      hasAnyPermission(WELFARE_OFFICER_PERMISSIONS, [
        "roles.manage",
        "settings.manage",
      ]),
    ).toBe(false);
    expect(hasAnyPermission(WELFARE_OFFICER_PERMISSIONS, [])).toBe(false);
  });
});

describe("ADMIN_NAV_ITEMS privacy & role gating", () => {
  const welfareNavItem = ADMIN_NAV_ITEMS.find(
    (item) => item.href === "/admin/welfare",
  );
  const rolesNavItem = ADMIN_NAV_ITEMS.find(
    (item) => item.href === "/admin/roles",
  );
  const contactsNavItem = ADMIN_NAV_ITEMS.find(
    (item) => item.href === "/admin/contacts",
  );

  it("excludes /admin/welfare from super_admin permissions", () => {
    expect(welfareNavItem).toBeDefined();
    expect(
      canAccessAdminNavItem(welfareNavItem!, SUPER_ADMIN_PERMISSIONS),
    ).toBe(false);
  });

  it("unlocks /admin/welfare and /admin/contacts for welfare_officer permissions", () => {
    expect(welfareNavItem).toBeDefined();
    expect(contactsNavItem).toBeDefined();
    expect(rolesNavItem).toBeDefined();

    expect(
      canAccessAdminNavItem(welfareNavItem!, WELFARE_OFFICER_PERMISSIONS),
    ).toBe(true);
    expect(
      canAccessAdminNavItem(contactsNavItem!, WELFARE_OFFICER_PERMISSIONS),
    ).toBe(true);
    expect(
      canAccessAdminNavItem(rolesNavItem!, WELFARE_OFFICER_PERMISSIONS),
    ).toBe(false);
  });
});

describe("stripPrivateProfileFields", () => {
  it("strips NDPA private fields while preserving safe public/directory fields", () => {
    const rawRecord = {
      id: "user-123",
      full_name: "Tunde Adeyemi",
      occupation: "Software Engineer",
      industry: "Technology",
      membership_status: "verified",
      date_of_birth: "1999-05-14",
      dob: "1999-05-14",
      street_name: "Phase 3, Hibiscus Close",
      house_number: "House 22",
      residency_status: "resident_homeowner_family",
      ndpa_consent_at: "2026-10-01T09:00:00Z",
      ndpa_consent_version: "v1.0",
      ip_hash: "deadbeef1234",
      data_request_note: "Requested correction",
      phone_normalized: "+2348031234567",
      whatsapp_number: "+2348031234567",
      estate_zone: "Phase 1",
      emergency_contact_name: "Ngozi Adeyemi",
      emergency_contact_phone: "+2348091234567",
    };

    const sanitized = stripPrivateProfileFields(rawRecord);

    expect(sanitized).toEqual({
      id: "user-123",
      full_name: "Tunde Adeyemi",
      occupation: "Software Engineer",
      industry: "Technology",
      membership_status: "verified",
    });

    expect("date_of_birth" in sanitized).toBe(false);
    expect("dob" in sanitized).toBe(false);
    expect("street_name" in sanitized).toBe(false);
    expect("house_number" in sanitized).toBe(false);
    expect("residency_status" in sanitized).toBe(false);
    expect("ndpa_consent_at" in sanitized).toBe(false);
    expect("ndpa_consent_version" in sanitized).toBe(false);
    expect("ip_hash" in sanitized).toBe(false);
    expect("data_request_note" in sanitized).toBe(false);
    expect("phone_normalized" in sanitized).toBe(false);
    expect("whatsapp_number" in sanitized).toBe(false);
    expect("estate_zone" in sanitized).toBe(false);
    expect("emergency_contact_name" in sanitized).toBe(false);
    expect("emergency_contact_phone" in sanitized).toBe(false);

    // Does not mutate input
    expect(rawRecord.street_name).toBe("Phase 3, Hibiscus Close");
  });
});

describe("aggregateWithSmallGroupSuppression", () => {
  it("suppresses non-zero cohorts below 5 and preserves cohorts >= 5", () => {
    expect(MIN_ANALYTICS_COHORT_SIZE).toBe(5);

    const values = [
      "Technology",
      "Technology",
      "Technology",
      "Technology",
      "Technology",
      "Finance",
      "Finance",
      "Finance",
      "Finance",
      "Healthcare",
      null,
      "   ",
    ];

    const buckets = aggregateWithSmallGroupSuppression(values);

    expect(buckets).toEqual([
      {
        label: "Technology",
        count: 5,
        suppressed: false,
        displayCount: "5",
      },
      {
        label: "Finance",
        count: 0,
        suppressed: true,
        displayCount: "< 5 (suppressed)",
      },
      {
        label: "Unspecified",
        count: 0,
        suppressed: true,
        displayCount: "< 5 (suppressed)",
      },
      {
        label: "Healthcare",
        count: 0,
        suppressed: true,
        displayCount: "< 5 (suppressed)",
      },
    ]);
  });

  it("returns an empty array for empty input", () => {
    expect(aggregateWithSmallGroupSuppression([])).toEqual([]);
  });
});

describe("maskEmail", () => {
  it("masks local-part characters while keeping the domain", () => {
    expect(maskEmail("amaka.okafor@example.com")).toBe("am***@example.com");
    expect(maskEmail("a@tpya.org")).toBe("a***@tpya.org");
  });

  it("returns empty string for null, undefined, or malformed emails", () => {
    expect(maskEmail(null)).toBe("");
    expect(maskEmail(undefined)).toBe("");
    expect(maskEmail("")).toBe("");
    expect(maskEmail("not-an-email")).toBe("");
    expect(maskEmail("@example.com")).toBe("");
  });
});

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_FEATURE_FLAGS,
  type FeatureFlags,
  parseFeatureFlags,
} from "@/lib/feature-flags";

export interface OfficialContactsSetting {
  email: string | null;
  phone: string | null;
  office_address: string | null;
  confirmed: boolean;
}

export interface GovernanceRulesSetting {
  min_age: number;
  max_age: number;
  residency_required: boolean;
  annual_dues_ngn: number | null;
  confirmed: boolean;
}

export interface SiteSettingsData {
  feature_flags: FeatureFlags;
  show_verified_impact_stats: boolean;
  official_contacts: OfficialContactsSetting;
  governance_rules: GovernanceRulesSetting;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  feature_flags: { ...DEFAULT_FEATURE_FLAGS },
  show_verified_impact_stats: false,
  official_contacts: {
    email: null,
    phone: null,
    office_address: "Trademore Estate, Ubani, Umuahia, Abia State",
    confirmed: false,
  },
  governance_rules: {
    min_age: 18,
    max_age: 35,
    residency_required: true,
    annual_dues_ngn: null,
    confirmed: false,
  },
};

function sanitizeOfficeAddress(value: string): string {
  const cleaned = value
    .replace(/\s*\(Official secretariat details pending leadership confirmation\)/gi, "")
    .trim();
  return cleaned || DEFAULT_SITE_SETTINGS.official_contacts.office_address!;
}

export const getSiteSettings = cache(async (): Promise<SiteSettingsData> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("key, value")
      .in("key", [
        "feature_flags",
        "show_verified_impact_stats",
        "official_contacts",
        "governance_rules",
      ]);

    if (error || !data) {
      return DEFAULT_SITE_SETTINGS;
    }

    const map = new Map<string, unknown>();
    for (const row of data) {
      map.set(row.key, row.value);
    }

    const rawContacts = map.get("official_contacts") as
      | Record<string, unknown>
      | undefined;
    const rawRules = map.get("governance_rules") as
      | Record<string, unknown>
      | undefined;

    return {
      feature_flags: parseFeatureFlags(map.get("feature_flags")),
      show_verified_impact_stats:
        map.get("show_verified_impact_stats") === true,
      official_contacts: {
        email:
          typeof rawContacts?.email === "string" && rawContacts.email.trim()
            ? rawContacts.email.trim()
            : null,
        phone:
          typeof rawContacts?.phone === "string" && rawContacts.phone.trim()
            ? rawContacts.phone.trim()
            : null,
        office_address:
          typeof rawContacts?.office_address === "string"
            ? sanitizeOfficeAddress(rawContacts.office_address)
            : DEFAULT_SITE_SETTINGS.official_contacts.office_address,
        confirmed: rawContacts?.confirmed === true,
      },
      governance_rules: {
        min_age:
          typeof rawRules?.min_age === "number"
            ? rawRules.min_age
            : DEFAULT_SITE_SETTINGS.governance_rules.min_age,
        max_age:
          typeof rawRules?.max_age === "number"
            ? rawRules.max_age
            : DEFAULT_SITE_SETTINGS.governance_rules.max_age,
        residency_required: rawRules?.residency_required !== false,
        annual_dues_ngn:
          typeof rawRules?.annual_dues_ngn === "number"
            ? rawRules.annual_dues_ngn
            : null,
        confirmed: rawRules?.confirmed === true,
      },
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
});

export const getFeatureFlags = cache(async (): Promise<FeatureFlags> => {
  const settings = await getSiteSettings();
  return settings.feature_flags;
});

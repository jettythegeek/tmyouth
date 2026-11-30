export const MIN_ANALYTICS_COHORT_SIZE = 5;

const PRIVATE_KEYS = new Set([
  "date_of_birth",
  "dob",
  "street_name",
  "house_number",
  "estate_zone",
  "residency_status",
  "phone_normalized",
  "whatsapp_number",
  "emergency_contact_name",
  "emergency_contact_phone",
  "ndpa_consent_at",
  "ndpa_consent_version",
  "ip_hash",
  "data_request_note",
]);

export function stripPrivateProfileFields<T extends Record<string, unknown>>(
  record: T,
): Omit<
  T,
  | "date_of_birth"
  | "dob"
  | "street_name"
  | "house_number"
  | "estate_zone"
  | "residency_status"
  | "phone_normalized"
  | "whatsapp_number"
  | "emergency_contact_name"
  | "emergency_contact_phone"
  | "ndpa_consent_at"
  | "ndpa_consent_version"
  | "ip_hash"
  | "data_request_note"
> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (!PRIVATE_KEYS.has(key)) {
      out[key] = value;
    }
  }
  return out as Omit<
    T,
    | "date_of_birth"
    | "dob"
    | "street_name"
    | "house_number"
    | "estate_zone"
    | "residency_status"
    | "phone_normalized"
    | "whatsapp_number"
    | "emergency_contact_name"
    | "emergency_contact_phone"
    | "ndpa_consent_at"
    | "ndpa_consent_version"
    | "ip_hash"
    | "data_request_note"
  >;
}

export interface CohortBucket {
  label: string;
  count: number;
  suppressed: boolean;
  displayCount: string;
}

/**
 * Aggregates values into cohort counts and suppresses any non-zero cohort
 * smaller than MIN_ANALYTICS_COHORT_SIZE (default 5) to protect member privacy.
 */
export function aggregateWithSmallGroupSuppression(
  values: (string | null | undefined)[],
  minThreshold = MIN_ANALYTICS_COHORT_SIZE,
): CohortBucket[] {
  const counts = new Map<string, number>();
  for (const raw of values) {
    const label = raw && raw.trim() ? raw.trim() : "Unspecified";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => {
      const suppressed = count > 0 && count < minThreshold;
      return {
        label,
        count: suppressed ? 0 : count,
        suppressed,
        displayCount: suppressed ? `< ${minThreshold} (suppressed)` : String(count),
      };
    });
}

export function maskEmail(email: string | null | undefined): string {
  if (!email || !email.includes("@")) return "";
  const [local, domain] = email.split("@");
  if (!local || !domain) return "";
  const head = local.slice(0, 2);
  return `${head}***@${domain}`;
}

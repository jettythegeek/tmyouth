export function formatDate(
  iso: string | Date | null | undefined,
  fallback = "To be confirmed",
): string {
  if (!iso) return fallback;
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return fallback;
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(
  iso: string | Date | null | undefined,
  options?: { timeTbd?: boolean },
): string {
  if (!iso) return "Date & time to be confirmed";
  const date = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return "Date & time to be confirmed";
  if (options?.timeTbd) {
    return `${formatDate(date)} · Time unconfirmed`;
  }
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatNgn(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === "") {
    return "Price on request";
  }
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(num)) return "Price on request";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(num);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function toWhatsAppUrl(
  rawPhone: string | null | undefined,
  prefillText?: string,
): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/[^\d+]/g, "");
  if (!digits) return null;
  if (digits.startsWith("+")) {
    digits = digits.slice(1);
  } else if (digits.startsWith("0") && digits.length === 11) {
    // Convert Nigerian local 080... format to 23480...
    digits = `234${digits.slice(1)}`;
  }
  if (digits.length < 10) return null;
  const query = prefillText ? `?text=${encodeURIComponent(prefillText)}` : "";
  return `https://wa.me/${digits}${query}`;
}

export function isDeadlinePassed(deadlineIso: string | null | undefined): boolean {
  if (!deadlineIso) return false;
  const time = new Date(deadlineIso).getTime();
  if (Number.isNaN(time)) return false;
  return time < Date.now();
}

export function generateEnquiryReference(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const year = new Date().getFullYear().toString().slice(-2);
  return `TPYA-ENQ-${year}${suffix}`;
}

export function generateWelfareReference(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TPYA-WLF-${suffix}`;
}

export const OPPORTUNITY_CATEGORY_LABELS: Record<string, string> = {
  jobs_internships: "Jobs & Internships",
  scholarships: "Scholarships",
  grants_funding: "Grants & Funding",
  training_skills: "Training & Skills",
  entrepreneurship: "Entrepreneurship",
  volunteering: "Volunteering",
};

export const BUSINESS_CATEGORY_LABELS: Record<string, string> = {
  fashion: "Fashion & Tailoring",
  food_catering: "Food & Catering",
  technology: "Technology & Digital",
  professional_services: "Professional Services",
  artisans_home: "Artisans & Home Services",
  beauty: "Beauty & Wellness",
  retail: "Retail & Groceries",
  other: "Other Approved Services",
};

export const EVENT_CATEGORY_LABELS: Record<string, string> = {
  meeting: "Meetings & Assemblies",
  sports: "Sports Tournaments",
  social: "Social Gatherings",
  sanitation: "Estate Sanitation",
  empowerment: "Empowerment Programmes",
  workshop: "Workshops & Clinics",
  outreach: "Community Outreach",
};

export const ENQUIRY_CATEGORY_LABELS: Record<string, string> = {
  general: "General Enquiry",
  membership: "Membership Support",
  welfare: "Welfare Support (Confidential)",
  partnership: "Partnership & Sponsorship",
  complaint: "Complaint (Restricted)",
  suggestion: "Suggestion",
};

export const GENDER_LABELS: Record<string, string> = {
  male: "Male",
  female: "Female",
  prefer_not_to_say: "Prefer not to say",
};

export const ACADEMIC_LEVEL_LABELS: Record<string, string> = {
  secondary_ssce: "Secondary / SSCE",
  undergraduate: "Undergraduate",
  ond_nce: "OND / NCE",
  hnd: "HND",
  bachelors: "Bachelor's Degree (B.Sc. / B.A. / B.Eng.)",
  postgraduate: "Postgraduate (PGD / M.Sc. / PhD)",
  vocational_trade: "Vocational / Technical Trade",
  other: "Other",
};

export const SYNTHETIC_EMAIL_SUFFIX = "@users.tpya.internal";

export function isSyntheticPhoneEmail(
  email: string | null | undefined,
): boolean {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith(SYNTHETIC_EMAIL_SUFFIX);
}

export function getRealEmail(
  email: string | null | undefined,
): string | null {
  if (!email) return null;
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || isSyntheticPhoneEmail(trimmed)) return null;
  return trimmed;
}

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

export function isValidUsernameFormat(raw: string): boolean {
  const clean = normalizeUsername(raw);
  return (
    /^[a-z0-9._]{3,30}$/.test(clean) &&
    !clean.startsWith(".") &&
    !clean.endsWith(".") &&
    !clean.includes("..")
  );
}

/**
 * Normalizes Nigerian (0803... -> +234803...) and international phone numbers
 * to E.164 format (+digits) for deduplicated storage and lookup.
 */
export function normalizePhoneNumber(raw: string): string | null {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  if (trimmed.startsWith("+")) {
    return /^\+\d{8,15}$/.test(`+${digits}`) ? `+${digits}` : null;
  }
  if (/^0[789][01]\d{8}$/.test(digits)) {
    return `+234${digits.slice(1)}`;
  }
  if (/^234\d{10}$/.test(digits)) {
    return `+${digits}`;
  }
  if (digits.length >= 8 && digits.length <= 15) {
    return `+${digits}`;
  }
  return null;
}

export function getDisplayAccountLabel(params: {
  username?: string | null;
  email?: string | null;
  phone?: string | null;
  fullName?: string | null;
}): string {
  const cleanUsername = params.username?.trim();
  if (cleanUsername) {
    return cleanUsername.startsWith("@") ? cleanUsername : `@${cleanUsername}`;
  }
  const realEmail = getRealEmail(params.email);
  if (realEmail) return realEmail;
  if (params.phone?.trim()) return params.phone.trim();
  if (params.fullName?.trim()) return params.fullName.trim();
  return "TPYA Member";
}

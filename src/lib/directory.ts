import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { isValidUsernameFormat, normalizeUsername } from "@/lib/format";
import { stripPrivateProfileFields } from "@/lib/privacy";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Strictly directory-safe public columns granted to `anon` in migration 0016.
 * Never select `member_private_details`, `membership_number`, `gender`, or `state_of_origin`.
 */
export const DIRECTORY_PROFILE_SELECT =
  "id, full_name, username, academic_level, social_link, avatar_url, occupation, employment_status, industry, education_qualification, bio, interests, committee_interests, owns_business, directory_opt_in, show_email_in_directory, show_phone_in_directory, membership_status, created_at" as const;

export const EMPLOYMENT_STATUS_LABELS: Record<string, string> = {
  employed: "Employed",
  self_employed: "Self-employed / Business Owner",
  student: "Student",
  nysc_intern: "NYSC / Intern",
  seeking_opportunities: "Seeking Opportunities",
  other: "Other",
};

export interface DirectorySkill {
  id: string;
  name: string;
  category: string;
}

export interface DirectoryMemberSummary {
  id: string;
  full_name: string;
  username: string | null;
  academic_level: string | null;
  social_link: string | null;
  avatar_url: string | null;
  occupation: string | null;
  employment_status: string | null;
  industry: string | null;
  education_qualification: string | null;
  bio: string | null;
  interests: string[];
  committee_interests: string[];
  owns_business: boolean;
  directory_opt_in: boolean;
  show_email_in_directory: boolean;
  show_phone_in_directory: boolean;
  membership_status: string;
  created_at: string;
  skills: DirectorySkill[];
  businessCount: number;
  officerTitle: string | null;
}

export interface MemberProfileBusiness {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  logo_url: string | null;
  cover_url: string | null;
  service_area: string | null;
  opening_hours: string | null;
  public_phone: string | null;
  public_whatsapp: string | null;
  public_email: string | null;
  website_url: string | null;
  contact_consent_given: boolean;
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
  reviewCount: number;
  avgRating: string | null;
  listingCount: number;
}

export interface MemberProfileListing {
  id: string;
  business_id: string;
  businessName: string;
  businessSlug: string;
  listing_type: string;
  title: string;
  description: string | null;
  category: string | null;
  price_ngn: number | null;
  price_on_request: boolean;
  pricing_unit: string;
  availability: string;
  images: string[];
  fulfillment_options: string[];
  payment_methods: string[];
  delivery_note: string | null;
  item_condition: string | null;
  duration_estimate: string | null;
  service_location_mode: string | null;
  booking_required: boolean;
  service_schedule: string | null;
  additional_notes: string | null;
  created_at: string;
}

export interface MemberOfficerTerm {
  id: string;
  position_title: string;
  term_start: string | null;
  term_end: string | null;
  is_current: boolean;
  is_past: boolean;
  biography: string | null;
}

export interface MemberSharedOpportunity {
  id: string;
  title: string;
  slug: string;
  category: string;
  organisation: string;
  location: string | null;
  deadline: string | null;
  published_at: string | null;
}

export interface MemberProfileDetail {
  profile: Omit<DirectoryMemberSummary, "skills" | "businessCount" | "officerTitle">;
  skills: DirectorySkill[];
  businesses: MemberProfileBusiness[];
  listings: MemberProfileListing[];
  officerTerms: MemberOfficerTerm[];
  opportunities: MemberSharedOpportunity[];
  isOwnProfile: boolean;
}

export function getMemberProfileSegment(member: {
  id: string;
  username?: string | null;
}): string {
  const cleanUsername = member.username ? normalizeUsername(member.username) : "";
  if (cleanUsername && isValidUsernameFormat(cleanUsername)) {
    return cleanUsername;
  }
  return member.id;
}

export function getMemberInitials(fullName: string | null | undefined): string {
  const cleaned = (fullName ?? "").trim();
  if (!cleaned) return "TM";
  const initials = cleaned
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return initials || "TM";
}

export function toSafeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function toSafeTelHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^\d+]/g, "");
  return cleaned.length >= 7 ? `tel:${cleaned}` : null;
}

export function getSocialHostLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, "");
    return host || "Social Profile";
  } catch {
    return "Social Profile";
  }
}

export async function loadMemberDirectoryData(
  supabase: SupabaseClient<Database>,
  options: { isAuthenticated: boolean },
): Promise<{
  members: DirectoryMemberSummary[];
  allSkills: DirectorySkill[];
  industries: string[];
}> {
  const [
    { data: rawProfiles },
    { data: memberSkills },
    { data: allSkills },
    { data: publishedBusinesses },
    { data: currentOfficers },
    { data: superAdminAssignments },
  ] = await Promise.all([
    supabase
      .from("member_profiles")
      .select(DIRECTORY_PROFILE_SELECT)
      .eq("directory_opt_in", true)
      .eq("membership_status", "verified")
      .order("full_name", { ascending: true }),
    supabase
      .from("member_skills")
      .select("user_id, skill_id, skills (id, name, category)"),
    supabase
      .from("skills")
      .select("id, name, category")
      .order("name", { ascending: true }),
    supabase
      .from("businesses")
      .select("id, owner_id")
      .eq("status", "published"),
    supabase
      .from("officer_terms")
      .select("user_id, position_title")
      .eq("is_published", true)
      .eq("is_current", true),
    options.isAuthenticated
      ? supabase
          .from("role_assignments")
          .select("user_id, roles!inner(slug)")
          .eq("roles.slug", "super_admin")
          .is("revoked_at", null)
      : Promise.resolve({ data: [] }),
  ]);

  const superAdminIds = new Set(
    (superAdminAssignments ?? []).map((row) => row.user_id),
  );

  const skillsByUser = new Map<string, DirectorySkill[]>();
  for (const ms of memberSkills ?? []) {
    if (!ms.skills) continue;
    const list = skillsByUser.get(ms.user_id) ?? [];
    list.push({
      id: ms.skills.id,
      name: ms.skills.name,
      category: ms.skills.category,
    });
    skillsByUser.set(ms.user_id, list);
  }

  const businessCountByUser = new Map<string, number>();
  for (const biz of publishedBusinesses ?? []) {
    businessCountByUser.set(
      biz.owner_id,
      (businessCountByUser.get(biz.owner_id) ?? 0) + 1,
    );
  }

  const officerTitleByUser = new Map<string, string>();
  for (const officer of currentOfficers ?? []) {
    if (officer.user_id && !officerTitleByUser.has(officer.user_id)) {
      officerTitleByUser.set(officer.user_id, officer.position_title);
    }
  }

  const members: DirectoryMemberSummary[] = (rawProfiles ?? [])
    .filter((row) => !superAdminIds.has(row.id))
    .map((row) => {
      const safe = stripPrivateProfileFields(row);
      return {
        ...safe,
        interests: safe.interests ?? [],
        committee_interests: safe.committee_interests ?? [],
        skills: skillsByUser.get(safe.id) ?? [],
        businessCount: businessCountByUser.get(safe.id) ?? 0,
        officerTitle: officerTitleByUser.get(safe.id) ?? null,
      };
    });

  const industries = Array.from(
    new Set(
      members
        .map((p) => p.industry?.trim())
        .filter((v): v is string => Boolean(v)),
    ),
  ).sort((a, b) => a.localeCompare(b));

  return {
    members,
    allSkills: (allSkills ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
    })),
    industries,
  };
}

export async function loadMemberProfileDetail(
  supabase: SupabaseClient<Database>,
  rawSegment: string,
  options: { viewerUserId?: string | null },
): Promise<MemberProfileDetail | null> {
  let decoded = "";
  try {
    decoded = decodeURIComponent(rawSegment).trim();
  } catch {
    return null;
  }

  if (!decoded) return null;

  let profileQuery = supabase
    .from("member_profiles")
    .select(DIRECTORY_PROFILE_SELECT);

  if (UUID_REGEX.test(decoded)) {
    profileQuery = profileQuery.eq("id", decoded);
  } else {
    const normalized = normalizeUsername(decoded);
    if (!isValidUsernameFormat(normalized)) {
      return null;
    }
    profileQuery = profileQuery.eq("username", normalized);
  }

  const { data: rawProfile } = await profileQuery.maybeSingle();
  if (!rawProfile) return null;

  const isOwnProfile = Boolean(
    options.viewerUserId && options.viewerUserId === rawProfile.id,
  );

  // Enforce verified + directory opt-in for non-owners
  if (
    !isOwnProfile &&
    (rawProfile.membership_status !== "verified" || !rawProfile.directory_opt_in)
  ) {
    return null;
  }

  // Exclude super_admin accounts from directory viewing when authenticated
  if (options.viewerUserId && !isOwnProfile) {
    const { data: superAdminRows } = await supabase
      .from("role_assignments")
      .select("user_id, roles!inner(slug)")
      .eq("user_id", rawProfile.id)
      .eq("roles.slug", "super_admin")
      .is("revoked_at", null)
      .limit(1);

    if ((superAdminRows ?? []).length > 0) {
      return null;
    }
  }

  const safeProfile = stripPrivateProfileFields(rawProfile);

  const [
    { data: memberSkillsRows },
    { data: businessRows },
    { data: officerRows },
    { data: opportunityRows },
  ] = await Promise.all([
    supabase
      .from("member_skills")
      .select("skill_id, skills (id, name, category)")
      .eq("user_id", safeProfile.id),
    supabase
      .from("businesses")
      .select(
        "id, name, slug, category, description, logo_url, cover_url, service_area, opening_hours, public_phone, public_whatsapp, public_email, website_url, contact_consent_given, is_featured, published_at, created_at",
      )
      .eq("owner_id", safeProfile.id)
      .eq("status", "published")
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("officer_terms")
      .select(
        "id, position_title, term_start, term_end, is_current, is_past, biography",
      )
      .eq("user_id", safeProfile.id)
      .eq("is_published", true)
      .order("is_current", { ascending: false })
      .order("term_start", { ascending: false }),
    supabase
      .from("opportunities")
      .select(
        "id, title, slug, category, organisation, location, deadline, published_at",
      )
      .eq("submitted_by", safeProfile.id)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(6),
  ]);

  const rawBusinesses = businessRows ?? [];
  const businessIds = rawBusinesses.map((b) => b.id);

  let rawListings: Array<{
    id: string;
    business_id: string;
    listing_type: string;
    title: string;
    description: string | null;
    category: string | null;
    price_ngn: number | null;
    price_on_request: boolean;
    pricing_unit: string;
    availability: string;
    images: string[];
    fulfillment_options: string[];
    payment_methods: string[];
    delivery_note: string | null;
    item_condition: string | null;
    duration_estimate: string | null;
    service_location_mode: string | null;
    booking_required: boolean;
    service_schedule: string | null;
    additional_notes: string | null;
    created_at: string;
  }> = [];

  let rawReviews: Array<{
    id: string;
    business_id: string;
    rating: number;
  }> = [];

  if (businessIds.length > 0) {
    const [{ data: listingData }, { data: reviewData }] = await Promise.all([
      supabase
        .from("business_listings")
        .select(
          "id, business_id, listing_type, title, description, category, price_ngn, price_on_request, pricing_unit, availability, images, fulfillment_options, payment_methods, delivery_note, item_condition, duration_estimate, service_location_mode, booking_required, service_schedule, additional_notes, created_at",
        )
        .in("business_id", businessIds)
        .eq("status", "published")
        .order("created_at", { ascending: false }),
      supabase
        .from("business_reviews")
        .select("id, business_id, rating")
        .in("business_id", businessIds)
        .eq("status", "published"),
    ]);

    rawListings = listingData ?? [];
    rawReviews = reviewData ?? [];
  }

  const businessLookup = new Map(
    rawBusinesses.map((b) => [b.id, { name: b.name, slug: b.slug }]),
  );

  const reviewStatsByBusiness = new Map<string, { sum: number; count: number }>();
  for (const rev of rawReviews) {
    const entry = reviewStatsByBusiness.get(rev.business_id) ?? {
      sum: 0,
      count: 0,
    };
    entry.sum += rev.rating;
    entry.count += 1;
    reviewStatsByBusiness.set(rev.business_id, entry);
  }

  const listingCountByBusiness = new Map<string, number>();
  for (const item of rawListings) {
    listingCountByBusiness.set(
      item.business_id,
      (listingCountByBusiness.get(item.business_id) ?? 0) + 1,
    );
  }

  const businesses: MemberProfileBusiness[] = rawBusinesses.map((b) => {
    const stats = reviewStatsByBusiness.get(b.id);
    return {
      ...b,
      reviewCount: stats?.count ?? 0,
      avgRating:
        stats && stats.count > 0 ? (stats.sum / stats.count).toFixed(1) : null,
      listingCount: listingCountByBusiness.get(b.id) ?? 0,
    };
  });

  const listings: MemberProfileListing[] = rawListings.map((item) => {
    const parent = businessLookup.get(item.business_id);
    return {
      ...item,
      images: item.images ?? [],
      fulfillment_options: item.fulfillment_options ?? [],
      payment_methods: item.payment_methods ?? [],
      businessName: parent?.name ?? "Member Business",
      businessSlug: parent?.slug ?? "",
    };
  });

  const skills: DirectorySkill[] = (memberSkillsRows ?? [])
    .filter(
      (
        row,
      ): row is {
        skill_id: string;
        skills: { id: string; name: string; category: string };
      } => Boolean(row.skills),
    )
    .map((row) => ({
      id: row.skills.id,
      name: row.skills.name,
      category: row.skills.category,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    profile: {
      ...safeProfile,
      interests: safeProfile.interests ?? [],
      committee_interests: safeProfile.committee_interests ?? [],
    },
    skills,
    businesses,
    listings,
    officerTerms: (officerRows ?? []).map((o) => ({ ...o })),
    opportunities: (opportunityRows ?? []).map((opp) => ({ ...opp })),
    isOwnProfile,
  };
}

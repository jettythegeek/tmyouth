import { NextRequest, NextResponse } from "next/server";
import { getCurrentMemberContext, hasPermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { getRealEmail } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { buildCsvDocument } from "@/components/admin/admin-utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const ctx = await getCurrentMemberContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(ctx.permissions, "members.read")) {
    return NextResponse.json(
      { error: "Forbidden: missing members.read permission" },
      { status: 403 },
    );
  }

  const includePrivate = hasPermission(ctx.permissions, "members.view_private");
  const { searchParams } = request.nextUrl;
  const searchQuery = (searchParams.get("q") ?? "").trim();
  const statusFilter = (searchParams.get("status") ?? "all").trim();

  const supabase = await createClient();

  let profileQuery = supabase
    .from("member_profiles")
    .select(
      "id, full_name, username, membership_number, membership_status, gender, academic_level, state_of_origin, occupation, employment_status, industry, education_qualification, owns_business, directory_opt_in, created_at",
    )
    .order("created_at", { ascending: false });

  if (statusFilter && statusFilter !== "all") {
    profileQuery = profileQuery.eq("membership_status", statusFilter);
  }
  if (searchQuery) {
    const safeQ = searchQuery.replaceAll(",", " ").replace(/^@+/, "");
    profileQuery = profileQuery.or(
      `full_name.ilike.%${safeQ}%,username.ilike.%${safeQ}%,membership_number.ilike.%${safeQ}%,occupation.ilike.%${safeQ}%`,
    );
  }

  const { data: profiles, error } = await profileQuery;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const memberIds = (profiles ?? []).map((p) => p.id);
  const { data: privateDetails } =
    includePrivate && memberIds.length > 0
      ? await supabase
          .from("member_private_details")
          .select(
            "user_id, email, phone, whatsapp_number, date_of_birth, street_name, house_number, estate_zone, residency_status, emergency_contact_name, emergency_contact_phone",
          )
          .in("user_id", memberIds)
      : { data: [] };

  const privateMap = new Map(
    (privateDetails ?? []).map((p) => [p.user_id, p]),
  );

  const headers = [
    "Membership Number",
    "Full Name",
    "Username",
    "Membership Status",
    "Gender",
    "Academic Level",
    "State of Origin",
    "Occupation",
    "Employment Status",
    "Industry",
    "Education",
    "Owns Business",
    "Directory Opt-In",
    "Joined At",
    ...(includePrivate
      ? [
          "Email",
          "Phone",
          "WhatsApp",
          "Date of Birth",
          "Estate Zone",
          "Street Name",
          "House Number",
          "Residency Status",
          "Emergency Contact Name",
          "Emergency Contact Phone",
        ]
      : []),
  ];

  const rows = (profiles ?? []).map((m) => {
    const base = [
      m.membership_number ?? "",
      m.full_name ?? "",
      m.username ? `@${m.username}` : "",
      m.membership_status,
      m.gender ?? "",
      m.academic_level ?? "",
      m.state_of_origin ?? "",
      m.occupation ?? "",
      m.employment_status ?? "",
      m.industry ?? "",
      m.education_qualification ?? "",
      m.owns_business ? "Yes" : "No",
      m.directory_opt_in ? "Yes" : "No",
      m.created_at,
    ];
    if (!includePrivate) return base;
    const priv = privateMap.get(m.id);
    return [
      ...base,
      getRealEmail(priv?.email) ?? "",
      priv?.phone ?? "",
      priv?.whatsapp_number ?? "",
      priv?.date_of_birth ?? "",
      priv?.estate_zone ?? "",
      priv?.street_name ?? "",
      priv?.house_number ?? "",
      priv?.residency_status ?? "",
      priv?.emergency_contact_name ?? "",
      priv?.emergency_contact_phone ?? "",
    ];
  });

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "members.csv_exported",
    entityType: "member_profile",
    summary: `Exported ${rows.length} member records to CSV (private_fields=${includePrivate}, status=${statusFilter})`,
    metadata: {
      row_count: rows.length,
      include_private: includePrivate,
      status_filter: statusFilter,
      search_query: searchQuery || null,
    },
  });

  const csv = buildCsvDocument(headers, rows);
  const filename = `tpya-members-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

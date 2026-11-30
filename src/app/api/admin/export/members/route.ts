import { NextResponse } from "next/server";
import { getCurrentMemberContext, hasPermission } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { buildCsvDocument } from "@/components/admin/admin-utils";

export const dynamic = "force-dynamic";

export async function GET() {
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
  const supabase = await createClient();

  const [{ data: profiles, error }, { data: privateDetails }] =
    await Promise.all([
      supabase
        .from("member_profiles")
        .select(
          "id, full_name, membership_number, membership_status, occupation, employment_status, industry, education_qualification, owns_business, directory_opt_in, created_at",
        )
        .order("created_at", { ascending: false }),
      includePrivate
        ? supabase
            .from("member_private_details")
            .select(
              "user_id, email, phone, date_of_birth, street_name, house_number, residency_status",
            )
        : Promise.resolve({ data: [] }),
    ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const privateMap = new Map(
    (privateDetails ?? []).map((p) => [p.user_id, p]),
  );

  const headers = [
    "Membership Number",
    "Full Name",
    "Membership Status",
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
          "Date of Birth",
          "Street Name",
          "House Number",
          "Residency Status",
        ]
      : []),
  ];

  const rows = (profiles ?? []).map((m) => {
    const base = [
      m.membership_number ?? "",
      m.full_name ?? "",
      m.membership_status,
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
      priv?.email ?? "",
      priv?.phone ?? "",
      priv?.date_of_birth ?? "",
      priv?.street_name ?? "",
      priv?.house_number ?? "",
      priv?.residency_status ?? "",
    ];
  });

  await recordAuditLog({
    actorId: ctx.user.id,
    action: "members.csv_exported",
    entityType: "member_profile",
    summary: `Exported ${rows.length} member records to CSV (private_fields=${includePrivate})`,
    metadata: { row_count: rows.length, include_private: includePrivate },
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

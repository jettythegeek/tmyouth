import { NextRequest, NextResponse } from "next/server";
import { getCurrentMemberContext, hasPermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { buildCsvDocument } from "@/components/admin/admin-utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const ctx = await getCurrentMemberContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(ctx.permissions, "audit.view")) {
    return NextResponse.json(
      { error: "Forbidden: missing audit.view permission" },
      { status: 403 },
    );
  }

  const { searchParams } = request.nextUrl;
  const entityFilter = (searchParams.get("entity") ?? "").trim();
  const actionFilter = (searchParams.get("action") ?? "").trim();
  const q = (searchParams.get("q") ?? "").trim();
  const fromDate = (searchParams.get("from") ?? "").trim();
  const toDate = (searchParams.get("to") ?? "").trim();

  const supabase = await createClient();
  let query = supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(2000);

  if (entityFilter) query = query.ilike("entity_type", `%${entityFilter}%`);
  if (actionFilter) query = query.ilike("action", `%${actionFilter}%`);
  if (q) query = query.ilike("summary", `%${q}%`);
  if (fromDate) query = query.gte("created_at", `${fromDate}T00:00:00.000Z`);
  if (toDate) query = query.lte("created_at", `${toDate}T23:59:59.999Z`);

  const { data: logs, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const headers = [
    "Timestamp",
    "Action",
    "Entity Type",
    "Entity ID",
    "Actor ID",
    "Summary",
    "Metadata",
  ];
  const rows = (logs ?? []).map((l) => [
    l.created_at,
    l.action,
    l.entity_type,
    l.entity_id ?? "",
    l.actor_id ?? "",
    l.summary,
    l.metadata ? JSON.stringify(l.metadata) : "",
  ]);

  const csv = buildCsvDocument(headers, rows);
  const filename = `tpya-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

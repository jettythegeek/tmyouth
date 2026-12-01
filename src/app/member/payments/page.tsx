import Link from "next/link";
import { FileText, Receipt, Wallet } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime, formatNgn } from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { SubmitPaymentForm } from "@/components/member/SubmitPaymentForm";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  ResponsiveTable,
  StatusBadge,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";

export default async function MemberPaymentsPage() {
  const ctx = await requireAuth("/member/payments");

  if (!isFeatureEnabled(ctx.featureFlags, "dues_and_finance")) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <MemberPageHeader
          title="Dues & Receipts"
          description="View member dues obligations, submit payment proofs, and access official receipts."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Dues & Receipts" },
          ]}
        />
        <FeatureGateNotice
          title="Dues & Finance Module Is Currently Paused"
          description="TPYA leadership has temporarily paused the Dues & Finance module in Governance Settings."
          phaseLabel="Governance Module"
          statusLabel="Paused by Admin"
          action={
            <Link
              href="/member/dashboard"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              Return to Dashboard
            </Link>
          }
        />
      </div>
    );
  }

  const supabase = await createClient();
  const [
    { data: activeSchedules },
    { data: obligations },
    { data: transactions },
    { data: receipts },
    { data: publishedReports },
  ] = await Promise.all([
    supabase
      .from("dues_schedules")
      .select("id, title, kind, amount_ngn, due_date, currency")
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("payment_obligations")
      .select(
        "id, amount_ngn, due_date, status, created_at, dues_schedules (id, title, kind, currency)",
      )
      .eq("user_id", ctx.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", ctx.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("receipts")
      .select("*")
      .eq("user_id", ctx.user.id)
      .order("issued_at", { ascending: false }),
    supabase
      .from("financial_reports")
      .select("*")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(12),
  ]);

  const unpaidObligationOptions = (obligations ?? [])
    .filter((o) => o.status !== "paid" && o.status !== "waived")
    .map((o) => ({
      id: o.id,
      label: `${o.dues_schedules?.title || "Association Due"} — ${formatNgn(o.amount_ngn)}`,
      amountNgn: Number(o.amount_ngn),
    }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <MemberPageHeader
        title="Dues & Receipts"
        description="View active association dues, submit bank transfer payment references for Treasurer verification, and download official receipts."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Dues & Receipts" },
        ]}
      />

      <ToastBanner
        variant="info"
        title="Manual Transfer & Secretariat Verification Active"
        message="After making your bank transfer or secretariat payment, submit your payment reference below. The Treasurer will verify it and issue your official TPYA receipt automatically."
      />

      {/* Submit Payment Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="size-5 shrink-0 text-forest" aria-hidden="true" />
            <span>Submit Payment Proof / Transfer Reference</span>
          </CardTitle>
          <CardDescription>
            Log a completed transfer or secretariat cash payment so TPYA Finance
            can verify and issue your official receipt.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SubmitPaymentForm obligations={unpaidObligationOptions} />
        </CardContent>
      </Card>

      {/* Active Association Dues Schedules */}
      {activeSchedules && activeSchedules.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Active Association Dues &amp; Levy Schedules
            </CardTitle>
            <CardDescription>
              Currently active financial schedules adopted by TPYA leadership.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {activeSchedules.map((sch) => (
              <div
                key={sch.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#DCE7D8] bg-[#F1F8E7]/65 p-4"
              >
                <div className="space-y-1">
                  <Badge variant="forest">
                    {sch.kind.replaceAll("_", " ")}
                  </Badge>
                  <p className="font-display font-bold text-[#1C4425]">
                    {sch.title}
                  </p>
                  <p className="text-xs text-muted">
                    {sch.due_date
                      ? `Due by ${formatDate(sch.due_date)}`
                      : "Rolling / open schedule"}
                  </p>
                </div>
                <p className="shrink-0 font-display text-lg font-extrabold text-[#1C4425]">
                  {formatNgn(sch.amount_ngn)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Payment Obligations */}
      <Card>
        <CardHeader>
          <CardTitle>My Payment Obligations</CardTitle>
          <CardDescription>
            Assigned dues and levy schedules linked to your membership record.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="Member payment obligations"
            srOnlyCaption
            data={obligations ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                title="No payment obligations assigned"
                description="When TPYA Finance assigns a dues schedule to your account, it will appear here."
              />
            }
            columns={[
              {
                key: "schedule",
                header: "Schedule",
                render: (row) => row.dues_schedules?.title || "Association Due",
              },
              {
                key: "kind",
                header: "Type",
                render: (row) =>
                  row.dues_schedules?.kind?.replaceAll("_", " ") || "Dues",
              },
              {
                key: "amount",
                header: "Amount",
                render: (row) => formatNgn(row.amount_ngn),
              },
              {
                key: "due",
                header: "Due Date",
                render: (row) =>
                  row.due_date ? formatDate(row.due_date) : "Not set",
              },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.status} />,
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>
            Pending and verified payment records associated with your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="Member payment transactions"
            srOnlyCaption
            data={transactions ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                title="No transactions recorded"
                description="Payment references you submit above or transactions verified by Finance will appear here."
              />
            }
            columns={[
              {
                key: "ref",
                header: "Reference",
                render: (row) => (
                  <span className="break-all font-mono text-xs">
                    {row.provider_reference || row.id.slice(0, 8)}
                  </span>
                ),
              },
              {
                key: "provider",
                header: "Channel",
                render: (row) => row.provider.replaceAll("_", " "),
              },
              {
                key: "amount",
                header: "Amount",
                render: (row) => formatNgn(row.amount_ngn),
              },
              {
                key: "date",
                header: "Date",
                render: (row) => formatDateTime(row.paid_at ?? row.created_at),
              },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.status} />,
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Receipts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="size-5 shrink-0 text-forest" aria-hidden="true" />
            <span>Official Receipts</span>
          </CardTitle>
          <CardDescription>
            Official receipts issued automatically once your payments are
            verified.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="Official payment receipts"
            srOnlyCaption
            data={receipts ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                title="No receipts issued yet"
                description="Official payment receipts will appear here once transactions are verified."
              />
            }
            columns={[
              {
                key: "number",
                header: "Receipt No.",
                render: (row) => (
                  <span className="break-all font-mono font-semibold text-[#1C4425]">
                    {row.receipt_number}
                  </span>
                ),
              },
              {
                key: "amount",
                header: "Amount",
                render: (row) => formatNgn(row.amount_ngn),
              },
              {
                key: "issued",
                header: "Issued At",
                render: (row) => formatDateTime(row.issued_at),
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Published Financial Reports */}
      {publishedReports && publishedReports.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText
                className="size-5 shrink-0 text-forest"
                aria-hidden="true"
              />
              <span>Published Association Financial Summaries</span>
            </CardTitle>
            <CardDescription>
              Aggregate financial accountability reports published by the TPYA
              Treasurer.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveTable
              caption="Published financial summaries"
              srOnlyCaption
              data={publishedReports}
              getRowKey={(row) => row.id}
              columns={[
                {
                  key: "title",
                  header: "Report",
                  render: (row) => (
                    <div>
                      <p className="font-semibold text-ink">{row.title}</p>
                      <p className="text-xs text-muted">{row.period_label}</p>
                    </div>
                  ),
                },
                {
                  key: "income",
                  header: "Total Income",
                  render: (row) => formatNgn(row.total_income_ngn),
                },
                {
                  key: "exp",
                  header: "Total Expenditure",
                  render: (row) => formatNgn(row.total_expenditure_ngn),
                },
                {
                  key: "published",
                  header: "Published",
                  render: (row) =>
                    formatDate(row.published_at ?? row.created_at),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

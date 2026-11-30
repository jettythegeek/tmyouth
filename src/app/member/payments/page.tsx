import Link from "next/link";
import { Receipt, Wallet } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime, formatNgn } from "@/lib/format";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import {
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
          description="View member dues obligations, transaction records, and official payment receipts."
          breadcrumbs={[
            { label: "Dashboard", href: "/member/dashboard" },
            { label: "Dues & Receipts" },
          ]}
        />
        <FeatureGateNotice
          title="Dues & Finance Module Is Pending Phase 2 Activation"
          description="Live dues schedules, payment obligations, and official receipts are disabled until association fee structures and payment provider integrations are formally confirmed."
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
  const [{ data: obligations }, { data: transactions }, { data: receipts }] =
    await Promise.all([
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
    ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <MemberPageHeader
        title="Dues & Receipts"
        description="Track your member payment obligations, recorded transactions, and issued receipts."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Dues & Receipts" },
        ]}
      />

      <ToastBanner
        variant="warning"
        title="Online Payment Collection Disabled"
        message="Live online payment collection is disabled until TPYA confirms official association dues schedules and completes payment provider setup. Please use official secretariat channels when instructed."
      />

      {/* Payment Obligations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="size-5 shrink-0 text-forest" aria-hidden="true" />
            <span>My Payment Obligations</span>
          </CardTitle>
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
                title="No payment obligations recorded"
                description="You have no assigned dues or levy obligations at this time."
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
            Verified and pending payment records associated with your account.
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
                description="Transactions logged by TPYA finance officers or approved channels will appear here."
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
                render: (row) => row.provider,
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
            Receipts issued for confirmed association payments.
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
                description="Official payment receipts will appear here once transactions are confirmed."
              />
            }
            columns={[
              {
                key: "number",
                header: "Receipt No.",
                render: (row) => (
                  <span className="break-all font-mono font-semibold">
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
    </div>
  );
}

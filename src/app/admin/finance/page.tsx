import { ShieldAlert, Wallet } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, hasPermission, requireAnyOfficer } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { formatDate, formatDateTime, formatNgn } from "@/lib/format";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FeatureGateNotice,
  FormField,
  Input,
  ResponsiveTable,
  Select,
  StatusBadge,
  ToastBanner,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import { AnimatedNumber, RevealGroup } from "@/components/animate-ui";
import {
  assignPaymentObligationsAction,
  createDuesScheduleAction,
  createFinancialReportAction,
  publishFinancialReportAction,
  recordLedgerEntryAction,
  reverseLedgerEntryAction,
  toggleDuesScheduleAction,
  verifyManualTransactionAction,
} from "./actions";

export default async function AdminFinancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (
    !hasAnyPermission(ctx.permissions, [
      "finance.manage",
      "finance.view_reports",
    ])
  ) {
    return (
      <AccessDeniedPanel
        requiredPermission="finance.manage or finance.view_reports"
        description="Viewing financial reports or managing the append-only ledger requires finance permissions."
      />
    );
  }

  const canManage = hasPermission(ctx.permissions, "finance.manage");
  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  if (!isFeatureEnabled(ctx.featureFlags, "dues_and_finance")) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Finance, Dues & Append-Only Ledger"
          description="Manage approved dues schedules, manual payment verification, reversal-only ledger entries, and aggregate financial reports."
          breadcrumbs={[
            { label: "Admin", href: "/admin/overview" },
            { label: "Finance & Ledger" },
          ]}
          badges={<Badge variant="warning">Payment Provider Unconfigured</Badge>}
        />

        <ToastBanner
          variant="info"
          title="Online Payment Gateway Not Configured"
          message="Automated payment webhooks (Paystack/Flutterwave) are not configured. When dues_and_finance is enabled, manual receipt verification and append-only ledger accounting operate without live card processing."
        />

        <FeatureGateNotice
          title="Dues & Finance Module is Disabled"
          description="Dues collection and ledger operations remain gated off (dues_and_finance = false) until TPYA leadership adopts official financial rules and enables the module in Settings."
          phaseLabel="Phase 3 Finance Module"
          statusLabel="Flag Disabled (dues_and_finance = false)"
        />
      </div>
    );
  }

  const supabase = await createClient();
  const [
    { data: schedules },
    { data: ledger },
    { data: allLedgerSummary },
    { data: transactions },
    { data: reports },
  ] = await Promise.all([
    supabase
      .from("dues_schedules")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("ledger_entries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("ledger_entries")
      .select("id, entry_type, amount_ngn, reverses_entry_id"),
    canManage
      ? supabase
          .from("transactions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(30)
      : Promise.resolve({ data: [] }),
    supabase
      .from("financial_reports")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const txUserIds = Array.from(
    new Set(
      (transactions ?? [])
        .map((t) => t.user_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const { data: txMembers } =
    txUserIds.length > 0
      ? await supabase
          .from("member_profiles")
          .select("id, full_name, membership_number")
          .in("id", txUserIds)
      : { data: [] };
  const txMemberMap = new Map((txMembers ?? []).map((m) => [m.id, m]));

  const entryTypeById = new Map(
    (allLedgerSummary ?? []).map((e) => [e.id, e.entry_type]),
  );

  let totalIncome = 0;
  let totalExpenditure = 0;
  for (const row of allLedgerSummary ?? []) {
    const amt = Number(row.amount_ngn) || 0;
    if (row.entry_type === "income") {
      totalIncome += amt;
    } else if (row.entry_type === "expenditure") {
      totalExpenditure += amt;
    } else if (row.entry_type === "reversal") {
      const reversedType = row.reverses_entry_id
        ? entryTypeById.get(row.reverses_entry_id)
        : undefined;
      if (reversedType === "expenditure") {
        totalExpenditure += amt;
      } else {
        totalIncome += amt;
      }
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Finance, Dues & Append-Only Ledger"
        description="Manage dues schedules, manual transaction verification, immutable ledger entries with reversals, and aggregate financial reports."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Finance & Ledger" },
        ]}
        badges={
          <>
            <Badge variant="warning">Manual Verification Mode (No Live Gateway)</Badge>
            <Badge variant="forest">Net Balance: {formatNgn(totalIncome - totalExpenditure)}</Badge>
          </>
        }
        successMessage={successMessage}
        errorMessage={errorMessage}
      />

      <ToastBanner
        variant="info"
        title="Append-Only Accounting Safeguard"
        message="Database triggers block UPDATE and DELETE on ledger_entries. Mistakes must be corrected strictly by recording a Reversal Entry."
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <RevealGroup inView={false} holdDelay={60}>
          <Card interactive>
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Ledger Income (Net of Reversals)
              </p>
              <p className="mt-1 break-words font-display text-xl sm:text-2xl font-bold tabular-nums text-ink">
                <AnimatedNumber value={Math.round(totalIncome)} prefix="₦" />
              </p>
            </CardContent>
          </Card>
          <Card interactive>
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Ledger Expenditure
              </p>
              <p className="mt-1 break-words font-display text-xl sm:text-2xl font-bold tabular-nums text-ink">
                <AnimatedNumber value={Math.round(totalExpenditure)} prefix="₦" />
              </p>
            </CardContent>
          </Card>
          <Card interactive>
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Net Association Balance
              </p>
              <p className="mt-1 break-words font-display text-xl sm:text-2xl font-bold tabular-nums text-forest-dark">
                <AnimatedNumber
                  value={Math.round(totalIncome - totalExpenditure)}
                  prefix="₦"
                />
              </p>
            </CardContent>
          </Card>
        </RevealGroup>
      </section>

      {canManage && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Record Append-Only Ledger Entry</CardTitle>
              <CardDescription>
                Log verified association income or approved expenditure.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={recordLedgerEntryAction} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="led-type" label="Entry Type" required>
                    <Select
                      name="entry_type"
                      defaultValue="income"
                      options={[
                        { value: "income", label: "Income" },
                        { value: "expenditure", label: "Expenditure" },
                      ]}
                    />
                  </FormField>
                  <FormField id="led-amount" label="Amount (NGN)" required>
                    <Input
                      name="amount_ngn"
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      placeholder="5000"
                    />
                  </FormField>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="led-cat" label="Category" required>
                    <Input name="category" required placeholder="e.g. Annual Dues" />
                  </FormField>
                  <FormField id="led-date" label="Occurred Date">
                    <Input name="occurred_at" type="date" />
                  </FormField>
                </div>
                <FormField id="led-ref" label="Reference Code">
                  <Input name="reference_code" placeholder="e.g. TPYA-FIN-001" />
                </FormField>
                <FormField id="led-desc" label="Description" required>
                  <Input
                    name="description"
                    required
                    placeholder="Clear accounting narration..."
                  />
                </FormField>
                <ActionSubmitButton pendingLabel="Recording...">
                  Append Ledger Entry
                </ActionSubmitButton>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Create Dues / Levy Schedule</CardTitle>
              <CardDescription>
                Define approved membership dues, levies, or campaigns.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={createDuesScheduleAction} className="space-y-3">
                <FormField id="sched-title" label="Schedule Title" required>
                  <Input
                    name="title"
                    required
                    placeholder="e.g. 2026 Annual Youth Membership Dues"
                  />
                </FormField>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="sched-kind" label="Kind" required>
                    <Select
                      name="kind"
                      defaultValue="dues"
                      options={[
                        { value: "dues", label: "Annual Dues" },
                        { value: "levy", label: "Special Levy" },
                        { value: "donation_campaign", label: "Donation Campaign" },
                      ]}
                    />
                  </FormField>
                  <FormField id="sched-amt" label="Amount (NGN)" required>
                    <Input
                      name="amount_ngn"
                      type="number"
                      min="0"
                      step="1"
                      required
                      placeholder="2000"
                    />
                  </FormField>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="sched-due" label="Due Date">
                    <Input name="due_date" type="date" />
                  </FormField>
                  <FormField id="sched-ref" label="Resolution Reference">
                    <Input
                      name="approval_reference"
                      placeholder="e.g. EXCO-MIN-2026-04"
                    />
                  </FormField>
                </div>
                <label className="inline-flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="is_active"
                    className="size-4 accent-forest"
                  />
                  <span>Activate immediately for members</span>
                </label>
                <div>
                  <ActionSubmitButton variant="secondary" pendingLabel="Saving...">
                    Create Dues Schedule
                  </ActionSubmitButton>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Dues Schedules */}
      <Card>
        <CardHeader>
          <CardTitle>Dues Schedules</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="Dues and levy schedules"
            srOnlyCaption
            data={schedules ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                icon={<Wallet className="size-6" />}
                title="No dues schedules defined"
                description="Create a dues schedule above when approved by the association."
              />
            }
            columns={[
              {
                key: "title",
                header: "Schedule",
                render: (row) => (
                  <div>
                    <p className="font-semibold text-ink">{row.title}</p>
                    <p className="text-xs text-muted">
                      {row.kind.replaceAll("_", " ")} · Due{" "}
                      {formatDate(row.due_date, "Open")}
                    </p>
                  </div>
                ),
              },
              {
                key: "amount",
                header: "Amount",
                render: (row) => (
                  <span className="font-semibold">{formatNgn(row.amount_ngn)}</span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (row) => (
                  <StatusBadge status={row.is_active ? "active" : "inactive"} />
                ),
              },
              ...(canManage
                ? [
                    {
                      key: "toggle",
                      header: "Action",
                      render: (row: NonNullable<typeof schedules>[number]) => (
                        <div className="flex flex-wrap gap-2">
                          <form action={toggleDuesScheduleAction}>
                            <input type="hidden" name="id" value={row.id} />
                            <input
                              type="hidden"
                              name="next_active"
                              value={row.is_active ? "false" : "true"}
                            />
                            <ActionSubmitButton variant="outline" size="sm">
                              {row.is_active ? "Pause" : "Activate"}
                            </ActionSubmitButton>
                          </form>
                          {row.is_active && (
                            <form action={assignPaymentObligationsAction}>
                              <input
                                type="hidden"
                                name="schedule_id"
                                value={row.id}
                              />
                              <ActionSubmitButton
                                variant="secondary"
                                size="sm"
                                confirmMessage={`Assign "${row.title}" (${formatNgn(row.amount_ngn)}) as an obligation to all active TPYA members who don't already have it?`}
                              >
                                Assign to Active Members
                              </ActionSubmitButton>
                            </form>
                          )}
                        </div>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </CardContent>
      </Card>

      {/* Manual Transactions */}
      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Manual Transaction Verification</CardTitle>
            <CardDescription>
              Verify bank transfers or manual receipts before issuing official TPYA receipts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveTable
              caption="Transactions awaiting manual verification"
              srOnlyCaption
              data={transactions ?? []}
              getRowKey={(row) => row.id}
              emptyState={
                <EmptyState
                  title="No transactions recorded"
                  description="Member payment submissions will appear here for manual verification."
                />
              }
              columns={[
                {
                  key: "ref",
                  header: "Member & Reference",
                  render: (row) => {
                    const payer = row.user_id
                      ? txMemberMap.get(row.user_id)
                      : null;
                    return (
                      <div>
                        <p className="font-semibold text-ink">
                          {payer
                            ? `${payer.full_name}${payer.membership_number ? ` (${payer.membership_number})` : ""}`
                            : "Association Payment"}
                        </p>
                        <p className="font-mono text-xs text-ink">
                          {row.provider_reference || row.id.slice(0, 8)}
                        </p>
                        <p className="text-xs text-muted">
                          {row.provider.replaceAll("_", " ")} ·{" "}
                          {formatDateTime(row.created_at)}
                        </p>
                      </div>
                    );
                  },
                },
                {
                  key: "amount",
                  header: "Amount",
                  render: (row) => formatNgn(row.amount_ngn),
                },
                {
                  key: "status",
                  header: "Status",
                  render: (row) => <StatusBadge status={row.status} />,
                },
                {
                  key: "verify",
                  header: "Verify",
                  render: (row) =>
                    row.status === "pending" ? (
                      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        <form action={verifyManualTransactionAction}>
                          <input type="hidden" name="transaction_id" value={row.id} />
                          <input type="hidden" name="next_status" value="succeeded" />
                          <ActionSubmitButton
                            variant="primary"
                            size="sm"
                            className="w-full sm:w-auto"
                          >
                            Verify &amp; Issue Receipt
                          </ActionSubmitButton>
                        </form>
                        <form action={verifyManualTransactionAction}>
                          <input type="hidden" name="transaction_id" value={row.id} />
                          <input type="hidden" name="next_status" value="failed" />
                          <ActionSubmitButton
                            variant="danger"
                            size="sm"
                            className="w-full sm:w-auto"
                          >
                            Reject
                          </ActionSubmitButton>
                        </form>
                      </div>
                    ) : (
                      <span className="text-xs text-muted">Processed</span>
                    ),
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      {/* Append-Only Ledger Table with Reversals */}
      <Card>
        <CardHeader>
          <CardTitle>Immutable General Ledger</CardTitle>
          <CardDescription>
            Records cannot be edited or deleted. Post a reversal entry to correct any mistake.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveTable
            caption="Append-only ledger entries"
            srOnlyCaption
            data={ledger ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                title="No ledger entries yet"
                description="Income, expenditure, and reversal entries will appear here."
              />
            }
            columns={[
              {
                key: "entry",
                header: "Entry",
                render: (row) => (
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          row.entry_type === "income"
                            ? "success"
                            : row.entry_type === "reversal"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {row.entry_type}
                      </Badge>
                      <span className="font-semibold text-ink">{row.category}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">{row.description}</p>
                  </div>
                ),
              },
              {
                key: "amount",
                header: "Amount",
                render: (row) => (
                  <span className="font-semibold">
                    {formatNgn(row.amount_ngn)}
                  </span>
                ),
              },
              {
                key: "date",
                header: "Occurred",
                render: (row) => formatDate(row.occurred_at),
              },
              ...(canManage
                ? [
                    {
                      key: "reverse",
                      header: "Reversal",
                      render: (row: NonNullable<typeof ledger>[number]) =>
                        row.entry_type !== "reversal" ? (
                          <form
                            action={reverseLedgerEntryAction}
                            className="flex w-full flex-col gap-2 sm:min-w-[210px] sm:flex-row sm:items-center"
                          >
                            <input type="hidden" name="entry_id" value={row.id} />
                            <Input
                              name="reason"
                              required
                              aria-label="Reversal reason"
                              placeholder="Reversal reason..."
                            />
                            <ActionSubmitButton
                              variant="outline"
                              size="sm"
                              className="w-full sm:w-auto sm:shrink-0"
                            >
                              Reverse
                            </ActionSubmitButton>
                          </form>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-muted">
                            <ShieldAlert className="size-3.5" aria-hidden="true" />
                            <span>Reversal</span>
                          </span>
                        ),
                    },
                  ]
                : []),
            ]}
          />
        </CardContent>
      </Card>

      {/* Aggregate Financial Reports */}
      <Card>
        <CardHeader>
          <CardTitle>Aggregate Financial Reports</CardTitle>
          <CardDescription>
            Periodic financial summaries compiled from the ledger.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canManage && (
            <form
              action={createFinancialReportAction}
              className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas p-4 md:grid-cols-3 md:items-end"
            >
              <FormField id="rep-title" label="Report Title" required>
                <Input name="title" required placeholder="e.g. Q4 2026 Financial Summary" />
              </FormField>
              <FormField id="rep-period" label="Period Label" required>
                <Input name="period_label" required placeholder="e.g. Oct–Dec 2026" />
              </FormField>
              <div className="flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    name="publish_now"
                    className="size-4 shrink-0 accent-forest"
                  />
                  <span>Publish report</span>
                </label>
                <ActionSubmitButton
                  variant="secondary"
                  size="sm"
                  className="w-full md:w-auto"
                >
                  Generate Report Snapshot
                </ActionSubmitButton>
              </div>
            </form>
          )}

          <ResponsiveTable
            caption="Financial reports"
            srOnlyCaption
            data={reports ?? []}
            getRowKey={(row) => row.id}
            emptyState={
              <EmptyState
                title="No financial reports generated"
                description="Generate a summary report snapshot above."
              />
            }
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
                key: "totals",
                header: "Income / Expenditure",
                render: (row) => (
                  <div className="text-xs">
                    <p>In: {formatNgn(row.total_income_ngn)}</p>
                    <p>Out: {formatNgn(row.total_expenditure_ngn)}</p>
                  </div>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.status} />,
              },
              ...(canManage
                ? [
                    {
                      key: "actions",
                      header: "Action",
                      render: (row: NonNullable<typeof reports>[number]) =>
                        row.status !== "published" ? (
                          <form action={publishFinancialReportAction}>
                            <input
                              type="hidden"
                              name="report_id"
                              value={row.id}
                            />
                            <ActionSubmitButton variant="primary" size="sm">
                              Publish Report
                            </ActionSubmitButton>
                          </form>
                        ) : (
                          <span className="text-xs text-muted">Published</span>
                        ),
                    },
                  ]
                : []),
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}

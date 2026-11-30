import { Award } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission, requireAnyOfficer } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  Select,
  Textarea,
  ToastBanner,
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  createOfficerTermAction,
  deleteOfficerTermAction,
  markOfficerPastAction,
  restoreOfficerCurrentAction,
  togglePublishOfficerTermAction,
  updateOfficerTermAction,
} from "./actions";

export default async function AdminOfficersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  if (!hasAnyPermission(ctx.permissions, ["cms.manage", "roles.manage"])) {
    return (
      <AccessDeniedPanel
        requiredPermission="cms.manage or roles.manage"
        description="Managing published officer terms and executive handover notes requires cms.manage or roles.manage."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;

  const supabase = await createClient();
  const [{ data: terms, error }, { data: roles }] = await Promise.all([
    supabase
      .from("officer_terms")
      .select("*")
      .order("is_current", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("roles")
      .select("id, name, slug")
      .neq("slug", "member")
      .order("name"),
  ]);

  const roleOptions = [
    { value: "", label: "No linked system role" },
    ...(roles ?? []).map((r) => ({ value: r.id, label: r.name })),
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Executive Officers & Handover Terms"
        description="Publish confirmed executive officer terms, record handover notes, and archive past executives."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Officers" },
        ]}
        badges={<Badge variant="neutral">{terms?.length ?? 0} officer terms</Badge>}
        successMessage={successMessage}
        errorMessage={errorMessage || error?.message}
      />

      <ToastBanner
        variant="info"
        title="Leadership Verification Policy"
        message="Only publish officer profiles confirmed by TPYA leadership."
      />

      <Card>
        <CardHeader>
          <CardTitle>Add New Officer Term</CardTitle>
          <CardDescription>
            Create a draft or published leadership record for the public Leadership page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={createOfficerTermAction}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField id="new-pos" label="Position Title" required>
              <Input name="position_title" required placeholder="e.g. President" />
            </FormField>
            <FormField id="new-name" label="Full Name" required>
              <Input name="full_name" required placeholder="e.g. Confirmed Officer Name" />
            </FormField>
            <FormField id="new-role" label="Linked Role Template">
              <Select name="role_id" options={roleOptions} />
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField id="new-start" label="Term Start">
                <Input name="term_start" type="date" />
              </FormField>
              <FormField id="new-end" label="Term End">
                <Input name="term_end" type="date" />
              </FormField>
            </div>
            <FormField id="new-bio" label="Biography" className="sm:col-span-2">
              <Textarea
                name="biography"
                rows={3}
                placeholder="Brief public profile and mandate..."
              />
            </FormField>
            <FormField id="new-handover" label="Handover Notes" className="sm:col-span-2">
              <Textarea
                name="handover_notes"
                rows={2}
                placeholder="Internal or transition notes..."
              />
            </FormField>
            <div className="flex flex-wrap gap-6 sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  name="is_published"
                  className="size-4 shrink-0 accent-forest"
                />
                <span>Publish immediately to public directory</span>
              </label>
            </div>
            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Saving officer term..."
                className="w-full sm:w-auto"
              >
                Create Officer Term
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {!terms || terms.length === 0 ? (
        <EmptyState
          icon={<Award className="size-6" />}
          title="No officer terms recorded yet"
          description="Add and publish confirmed officer terms here to display them in the public Leadership directory."
        />
      ) : (
        <div className="space-y-4">
          {terms.map((term) => (
            <Card key={term.id}>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="break-words">{term.position_title}</CardTitle>
                    <Badge variant={term.is_published ? "success" : "neutral"}>
                      {term.is_published ? "Published" : "Draft"}
                    </Badge>
                    <Badge variant={term.is_past ? "neutral" : "forest"}>
                      {term.is_past ? "Past Term" : "Current Term"}
                    </Badge>
                  </div>
                  <CardDescription>
                    {term.full_name} · Start: {formatDate(term.term_start, "Unspecified")}
                    {term.term_end ? ` · End: ${formatDate(term.term_end)}` : ""}
                  </CardDescription>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <form action={togglePublishOfficerTermAction}>
                    <input type="hidden" name="id" value={term.id} />
                    <input
                      type="hidden"
                      name="next_published"
                      value={term.is_published ? "false" : "true"}
                    />
                    <ActionSubmitButton
                      variant="outline"
                      size="sm"
                      pendingLabel="Updating..."
                    >
                      {term.is_published ? "Unpublish" : "Publish"}
                    </ActionSubmitButton>
                  </form>

                  {term.is_past && (
                    <form action={restoreOfficerCurrentAction}>
                      <input type="hidden" name="id" value={term.id} />
                      <ActionSubmitButton
                        variant="secondary"
                        size="sm"
                        pendingLabel="Restoring..."
                      >
                        Restore to Current
                      </ActionSubmitButton>
                    </form>
                  )}

                  {!term.is_published && (
                    <form action={deleteOfficerTermAction}>
                      <input type="hidden" name="id" value={term.id} />
                      <ActionSubmitButton
                        variant="danger"
                        size="sm"
                        pendingLabel="Deleting..."
                        confirmMessage={`Delete draft officer term "${term.position_title}" (${term.full_name})?`}
                      >
                        Delete
                      </ActionSubmitButton>
                    </form>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <form
                  action={updateOfficerTermAction}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-canvas p-4 sm:grid-cols-2"
                >
                  <input type="hidden" name="id" value={term.id} />
                  <FormField id={`pos-${term.id}`} label="Position Title" required>
                    <Input
                      name="position_title"
                      defaultValue={term.position_title}
                      required
                    />
                  </FormField>
                  <FormField id={`name-${term.id}`} label="Full Name" required>
                    <Input name="full_name" defaultValue={term.full_name} required />
                  </FormField>
                  <FormField id={`role-${term.id}`} label="Linked Role">
                    <Select
                      name="role_id"
                      defaultValue={term.role_id ?? ""}
                      options={roleOptions}
                    />
                  </FormField>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField id={`start-${term.id}`} label="Term Start">
                      <Input
                        name="term_start"
                        type="date"
                        defaultValue={term.term_start ?? ""}
                      />
                    </FormField>
                    <FormField id={`end-${term.id}`} label="Term End">
                      <Input
                        name="term_end"
                        type="date"
                        defaultValue={term.term_end ?? ""}
                      />
                    </FormField>
                  </div>
                  <FormField
                    id={`bio-${term.id}`}
                    label="Biography"
                    className="sm:col-span-2"
                  >
                    <Textarea
                      name="biography"
                      rows={2}
                      defaultValue={term.biography ?? ""}
                    />
                  </FormField>
                  <FormField
                    id={`handover-${term.id}`}
                    label="Handover Notes"
                    className="sm:col-span-2"
                  >
                    <Textarea
                      name="handover_notes"
                      rows={2}
                      defaultValue={term.handover_notes ?? ""}
                    />
                  </FormField>
                  <div className="flex flex-wrap gap-6 sm:col-span-2">
                    <label className="inline-flex items-center gap-2 text-sm text-ink">
                      <input
                        type="checkbox"
                        name="is_published"
                        defaultChecked={term.is_published}
                        className="size-4 accent-forest"
                      />
                      <span>Published</span>
                    </label>
                  </div>
                  <div className="sm:col-span-2">
                    <ActionSubmitButton
                      variant="secondary"
                      size="sm"
                      pendingLabel="Saving..."
                    >
                      Save Changes
                    </ActionSubmitButton>
                  </div>
                </form>

                {!term.is_past && (
                  <form
                    action={markOfficerPastAction}
                    className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-end"
                  >
                    <input type="hidden" name="id" value={term.id} />
                    <FormField
                      id={`past-note-${term.id}`}
                      label="Handover & Transition Note"
                      className="flex-1"
                    >
                      <Input
                        name="handover_notes"
                        defaultValue={term.handover_notes ?? ""}
                        placeholder="Record transition/handover note before marking past..."
                      />
                    </FormField>
                    <ActionSubmitButton
                      variant="outline"
                      size="sm"
                      pendingLabel="Archiving..."
                      className="w-full sm:w-auto sm:shrink-0"
                    >
                      Mark as Past Officer
                    </ActionSubmitButton>
                  </form>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

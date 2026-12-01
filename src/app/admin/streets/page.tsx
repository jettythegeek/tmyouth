import { MapPin, Plus, Trash2 } from "@/components/icons";
import { hasAnyPermission, hasPermission, requireAnyOfficer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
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
} from "@/components/ui";
import {
  AccessDeniedPanel,
  ActionSubmitButton,
  AdminPageHeader,
  getSearchParamValue,
} from "@/components/admin";
import {
  createStreetAction,
  deleteStreetAction,
  updateStreetAction,
} from "./actions";

export default async function AdminStreetsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, sp] = await Promise.all([requireAnyOfficer(), searchParams]);

  const canManageStreets = hasAnyPermission(ctx.permissions, [
    "settings.manage",
    "members.manage_status",
    "directory.manage",
  ]);

  if (!canManageStreets) {
    return (
      <AccessDeniedPanel
        requiredPermission="settings.manage, members.manage_status, or directory.manage"
        description="Adding, editing, or removing Trademore Estate streets requires settings or membership management permissions."
      />
    );
  }

  const successMessage = getSearchParamValue(sp.success) || undefined;
  const errorMessage = getSearchParamValue(sp.error) || undefined;
  const canViewPrivate = hasPermission(ctx.permissions, "members.view_private");

  const supabase = await createClient();
  const [{ data: streets }, { data: privateStreets }] = await Promise.all([
    supabase
      .from("estate_streets")
      .select("id, name, sort_order, is_active, created_at, updated_at")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    canViewPrivate
      ? supabase
          .from("member_private_details")
          .select("street_name")
          .not("street_name", "is", null)
      : Promise.resolve({ data: null }),
  ]);

  const streetList = streets ?? [];
  const activeCount = streetList.filter((s) => s.is_active).length;
  const nextSortOrder =
    streetList.reduce((max, s) => Math.max(max, s.sort_order), 0) + 1;

  const memberCountByStreet = new Map<string, number>();
  for (const row of privateStreets ?? []) {
    const key = row.street_name?.trim().toLowerCase();
    if (!key) continue;
    memberCountByStreet.set(key, (memberCountByStreet.get(key) ?? 0) + 1);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Estate Streets Directory"
        description="Manage the Trademore Estate, Ubani street dropdown options shown during member registration, profile updates, and residency checks."
        breadcrumbs={[
          { label: "Admin", href: "/admin/overview" },
          { label: "Estate Streets" },
        ]}
        badges={
          <>
            <Badge variant="success">{activeCount} Active</Badge>
            <Badge variant="neutral">{streetList.length} Total</Badge>
          </>
        }
        successMessage={successMessage}
        errorMessage={errorMessage}
      />

      {/* Add New Street */}
      <Card>
        <CardHeader>
          <CardTitle
            id="add-street-heading"
            className="flex items-center gap-2"
          >
            <Plus className="size-5 shrink-0 text-forest" aria-hidden="true" />
            <span>Add New Street</span>
          </CardTitle>
          <CardDescription>
            Newly added active streets appear immediately in the registration
            and profile street dropdown menus.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={createStreetAction}
            aria-labelledby="add-street-heading"
            className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-6">
              <FormField id="new-street-name" label="Street Name" required>
                <Input
                  name="name"
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder="e.g. Ndubuisi Kanu"
                />
              </FormField>
            </div>

            <div className="sm:col-span-2">
              <FormField id="new-street-order" label="Sort Order">
                <Input
                  name="sort_order"
                  type="number"
                  min={0}
                  max={9999}
                  defaultValue={nextSortOrder}
                />
              </FormField>
            </div>

            <div className="sm:col-span-2">
              <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-canvas px-3 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  name="is_active"
                  defaultChecked
                  className="size-4 shrink-0 accent-forest"
                />
                <span>Active</span>
              </label>
            </div>

            <div className="sm:col-span-2">
              <ActionSubmitButton
                pendingLabel="Adding..."
                className="w-full"
              >
                Add Street
              </ActionSubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Manage Existing Streets */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="size-5 shrink-0 text-forest" aria-hidden="true" />
            <span>Configured Estate Streets ({streetList.length})</span>
          </CardTitle>
          <CardDescription>
            Edit street names, change dropdown ordering, hide streets from new
            selections, or permanently remove them. Existing member records
            preserve their saved street name even if a street is removed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {streetList.length === 0 ? (
            <EmptyState
              icon={<MapPin className="size-6" />}
              title="No streets configured yet"
              description="Add Trademore Estate streets above so members can pick their street from a dropdown."
            />
          ) : (
            <ul className="space-y-3">
              {streetList.map((street) => {
                const residentCount = memberCountByStreet.get(
                  street.name.trim().toLowerCase(),
                );
                const nameInputId = `street-name-${street.id}`;
                const orderInputId = `street-order-${street.id}`;
                const activeInputId = `street-active-${street.id}`;

                return (
                  <li
                    key={street.id}
                    className="rounded-2xl border border-border bg-canvas p-4"
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                      <form
                        action={updateStreetAction}
                        aria-label={`Edit street ${street.name}`}
                        className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
                      >
                        <input type="hidden" name="id" value={street.id} />

                        <div className="sm:col-span-5">
                          <FormField id={nameInputId} label="Street Name" required>
                            <Input
                              name="name"
                              required
                              minLength={2}
                              maxLength={120}
                              defaultValue={street.name}
                            />
                          </FormField>
                        </div>

                        <div className="sm:col-span-2">
                          <FormField id={orderInputId} label="Order">
                            <Input
                              name="sort_order"
                              type="number"
                              min={0}
                              max={9999}
                              defaultValue={street.sort_order}
                            />
                          </FormField>
                        </div>

                        <div className="sm:col-span-3">
                          <label
                            htmlFor={activeInputId}
                            className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-ink"
                          >
                            <span className="inline-flex items-center gap-2">
                              <input
                                id={activeInputId}
                                type="checkbox"
                                name="is_active"
                                defaultChecked={street.is_active}
                                className="size-4 shrink-0 accent-forest"
                              />
                              <span>Active</span>
                            </span>
                            {canViewPrivate && residentCount !== undefined && (
                              <Badge variant="neutral" className="text-[11px]">
                                {residentCount}{" "}
                                {residentCount === 1 ? "member" : "members"}
                              </Badge>
                            )}
                          </label>
                        </div>

                        <div className="sm:col-span-2">
                          <ActionSubmitButton
                            variant="secondary"
                            size="sm"
                            pendingLabel="Saving..."
                            className="min-h-11 w-full"
                          >
                            Save
                          </ActionSubmitButton>
                        </div>
                      </form>

                      <form
                        action={deleteStreetAction}
                        aria-label={`Remove street ${street.name}`}
                        className="shrink-0"
                      >
                        <input type="hidden" name="id" value={street.id} />
                        <ActionSubmitButton
                          variant="danger"
                          size="sm"
                          pendingLabel="Removing..."
                          confirmMessage={`Remove "${street.name}" from the estate streets dropdown? Existing member records will keep their saved street name.`}
                          className="min-h-11 w-full lg:w-auto"
                        >
                          <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                          <span>Remove</span>
                        </ActionSubmitButton>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

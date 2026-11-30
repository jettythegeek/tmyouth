import { cache } from "react";
import { getCurrentMemberContext } from "@/lib/auth";
import { getDisplayAccountLabel } from "@/lib/format";
import { getSiteSettings } from "@/lib/settings";
import type { PublicShellUser } from "@/components/layout/PublicShell";

export interface PublicShellData {
  user: PublicShellUser | null;
  officialEmail: string | null;
  officialPhone: string | null;
  officeAddress: string | null;
}

export const getPublicShellData = cache(async (): Promise<PublicShellData> => {
  const [ctx, settings] = await Promise.all([
    getCurrentMemberContext(),
    getSiteSettings(),
  ]);

  return {
    user: ctx
      ? {
          id: ctx.user.id,
          fullName: getDisplayAccountLabel({
            fullName: ctx.profile?.full_name,
            username: ctx.profile?.username,
            email: ctx.user.email,
          }),
          isOfficer: ctx.isOfficer,
        }
      : null,
    officialEmail: settings.official_contacts.email,
    officialPhone: settings.official_contacts.phone,
    officeAddress: settings.official_contacts.office_address,
  };
});

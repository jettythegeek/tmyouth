import { requireAuth } from "@/lib/auth";
import { getRealEmail } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { AvatarUpload } from "@/components/member/AvatarUpload";
import { ProfileEditForm } from "@/components/member/ProfileEditForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";

export default async function MemberProfilePage() {
  const ctx = await requireAuth("/member/profile");
  const supabase = await createClient();

  const [
    { data: privateDetails },
    { data: allSkills },
    { data: mySkills },
    { data: activeStreets },
  ] = await Promise.all([
    supabase
      .from("member_private_details")
      .select(
        "email, phone, whatsapp_number, date_of_birth, street_name, house_number, estate_zone, residency_status, emergency_contact_name, emergency_contact_phone",
      )
      .eq("user_id", ctx.user.id)
      .maybeSingle(),
    supabase
      .from("skills")
      .select("id, name, category")
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("member_skills")
      .select("skill_id")
      .eq("user_id", ctx.user.id),
    supabase
      .from("estate_streets")
      .select("id, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  const profile = ctx.profile;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <MemberPageHeader
        title="My Profile"
        description="Manage your public youth profile, skills, and private Trademore Estate residency record."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "My Profile" },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Profile Photo</CardTitle>
          <CardDescription>
            Upload a clear headshot for your member profile and Digital Membership Card.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AvatarUpload
            userId={ctx.user.id}
            fullName={profile?.full_name || "TPYA Member"}
            initialAvatarUrl={profile?.avatar_url}
          />
        </CardContent>
      </Card>

      <ProfileEditForm
        profile={{
          full_name: profile?.full_name ?? "",
          username: profile?.username ?? null,
          gender: profile?.gender ?? null,
          academic_level: profile?.academic_level ?? null,
          state_of_origin: profile?.state_of_origin ?? null,
          social_link: profile?.social_link ?? null,
          occupation: profile?.occupation ?? null,
          employment_status: profile?.employment_status ?? null,
          industry: profile?.industry ?? null,
          education_qualification: profile?.education_qualification ?? null,
          bio: profile?.bio ?? null,
          interests: profile?.interests ?? [],
          committee_interests: profile?.committee_interests ?? [],
          owns_business: profile?.owns_business ?? false,
        }}
        privateDetails={
          privateDetails
            ? {
                ...privateDetails,
                email:
                  privateDetails.email ?? getRealEmail(ctx.user.email) ?? null,
              }
            : {
                email: getRealEmail(ctx.user.email),
                phone: null,
                whatsapp_number: null,
                date_of_birth: null,
                street_name: null,
                house_number: null,
                estate_zone: null,
                residency_status: null,
                emergency_contact_name: null,
                emergency_contact_phone: null,
              }
        }
        skills={allSkills ?? []}
        streets={activeStreets ?? []}
        selectedSkillIds={(mySkills ?? []).map((item) => item.skill_id)}
      />
    </div>
  );
}

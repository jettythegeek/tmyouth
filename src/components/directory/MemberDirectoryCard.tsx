import Link from "next/link";
import {
  Award,
  Briefcase,
  ChevronRight,
  ShieldCheck,
  Store,
} from "@/components/icons";
import { Badge } from "@/components/ui";
import {
  getMemberInitials,
  getMemberProfileSegment,
  type DirectoryMemberSummary,
} from "@/lib/directory";

export interface MemberDirectoryCardProps {
  member: DirectoryMemberSummary;
  basePath: "/directory" | "/member/directory";
}

export function MemberDirectoryCard({
  member,
  basePath,
}: MemberDirectoryCardProps) {
  const profileHref = `${basePath}/${encodeURIComponent(getMemberProfileSegment(member))}`;
  const fullName = member.full_name?.trim() || "TPYA Member";
  const initials = getMemberInitials(fullName);
  const headline = [
    member.occupation?.trim() || "Verified TPYA Member",
    member.industry?.trim() || null,
  ]
    .filter(Boolean)
    .join(" · ");

  const hasPublishedBusiness = member.businessCount > 0;
  const businessLabel = hasPublishedBusiness
    ? `${member.businessCount} ${member.businessCount === 1 ? "Business" : "Businesses"}`
    : member.owns_business
      ? "Business Owner"
      : null;

  return (
    <article className="tpya-member-card group flex h-full items-center gap-3 rounded-2xl border border-[#1C4425]/12 bg-surface p-3.5 shadow-[0_2px_14px_-4px_rgba(28,68,37,0.08)] sm:p-4">
      <div className="relative shrink-0">
        <div className="flex size-12 items-center justify-center overflow-hidden rounded-2xl border border-[#DCE8CB] bg-[#F1F8E7] font-display text-sm font-bold text-[#1C4425] sm:size-14 sm:text-base">
          {member.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={member.avatar_url}
              alt={fullName}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            initials
          )}
        </div>
        <span
          title="Verified TPYA member"
          className="absolute -right-1 -bottom-1 flex size-4.5 items-center justify-center rounded-full border-2 border-surface bg-[#1C4425] text-white sm:size-5"
        >
          <ShieldCheck className="size-2.5 sm:size-3" aria-hidden="true" />
          <span className="sr-only">Verified TPYA member</span>
        </span>
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="font-display text-sm font-bold leading-snug tracking-tight text-[#1C4425] sm:text-base">
          <Link
            href={profileHref}
            className="card-link block truncate text-[#1C4425] transition-colors group-hover:text-[#13311A]"
          >
            {fullName}
          </Link>
        </h3>
        <p className="line-clamp-1 text-xs leading-relaxed text-ink/80">
          {headline}
        </p>

        {(member.officerTitle || businessLabel) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {member.officerTitle && (
              <Badge variant="gold" className="max-w-full truncate">
                <Award className="size-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{member.officerTitle}</span>
              </Badge>
            )}
            {businessLabel && (
              <Badge variant="success">
                {hasPublishedBusiness ? (
                  <Store className="size-3 shrink-0" aria-hidden="true" />
                ) : (
                  <Briefcase className="size-3 shrink-0" aria-hidden="true" />
                )}
                <span>{businessLabel}</span>
              </Badge>
            )}
          </div>
        )}
      </div>

      <ChevronRight
        aria-hidden="true"
        className="size-4.5 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#1C4425]"
      />
    </article>
  );
}

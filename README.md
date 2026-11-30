# Trademore Progressive Youth Association (TPYA) — Digital Portal

Official community platform for **Trademore Progressive Youth Association (TPYA)** (Trademore Estate, Ubani, Umuahia, Abia State). Built for mobile-first community engagement, verified youth membership with QR-verifiable digital ID cards, opportunities, a moderated youth enterprise marketplace, community events, and role-based association governance.

---

## 1. Overview & Architecture

- **Framework**: Next.js 16 (`App Router`, TypeScript, React 19)
- **Styling & UI**: Tailwind CSS v4 with custom design tokens, mobile-first layout (`99.9%` mobile traffic target), `44px–48px` touch targets, `16px+` input typography (preventing iOS zoom), safe-area inset handling, dynamic viewport sizing (`dvh`/`svh`), zero horizontal overflow down to `320px`, and **WCAG 2.2 AA** accessibility (skip-to-content link, semantic landmarks, accessible focus rings, and contrast compliance).
- **Backend & Data**: Supabase (PostgreSQL 17, Supabase Auth, Row-Level Security, Storage, and `SECURITY DEFINER` RPCs).
- **Validation & Testing**: Zod v4 schemas (`src/lib/validators.ts`), Vitest unit test suite (`src/__tests__/`).
- **Privacy & NDPA Safeguards**:
  - Residential address, date of birth, phone, and NDPA consent timestamps are isolated in `member_private_details` and gated behind `members.view_private`.
  - `stripPrivateProfileFields()` (`src/lib/privacy.ts`) ensures private attributes are excluded from public/directory payloads.
  - `aggregateWithSmallGroupSuppression()` suppresses any non-zero analytics cohort smaller than `5` (`< 5 (suppressed)`) to prevent re-identification.
  - Public Digital ID Card verification (`/verify/[token]`) uses an opaque 48-character hex token (`gen_random_bytes(24)`) and returns only minimal status, membership number, name, optional avatar, and issue date.

---

## 2. Implemented Experiences

### Public Website (`16+` routes)
- **Landing & Info**: `/` (home), `/about`, `/privacy`, `/terms`
- **Governance & Updates**: `/constitution` (only publishes adopted immutable versions; honest unavailable notice while draft), `/announcements`, `/announcements/[slug]`
- **Youth Programmes & Commerce**: `/opportunities`, `/opportunities/[slug]`, `/marketplace`, `/marketplace/[slug]`, `/events`, `/events/[slug]` (with guest & member RSVPs)
- **Onboarding & Verification**: `/join` (account creation & residency application wizard), `/login` (password & magic link), `/contact` (categorized enquiries with honeypot spam guard and `TPYA-ENQ-...` reference tracking), `/verify/[token]` (public QR membership verification)

### Member Portal (`/member/*` — `18` navigation routes)
- `/member/dashboard` — Member home & status overview
- `/member/membership` — Application status tracker, clarification responses, and **QR Digital Membership Card** (`DigitalCard` with client-side QR rendering, PNG export, and print layout)
- `/member/profile` — Profile, skills, and avatar management
- `/member/announcements` — Member & officer notices
- `/member/opportunities` & `/member/saved-opportunities` — Browse, save, and submit opportunities for moderation
- `/member/businesses` & `/member/listings` — Manage approved youth businesses and product/service listings
- `/member/events` — View upcoming events and manage personal RSVPs
- `/member/feedback`, `/member/notifications`, `/member/settings` — Enquiries, in-app notifications, and NDPA privacy controls
- **Feature-Flagged Member Modules** (disabled by default until Phase 2/3 activation): `/member/directory` (`committees`), `/member/committees` (`committees`), `/member/documents` (`documents`), `/member/payments` (`dues_and_finance`), `/member/welfare` (`welfare_cases`), `/member/polls` (`polls`)

### Role-Based Admin Portal (`/admin/*` — `25` navigation routes + CSV exports)
- **Core Operations**: `/admin/overview`, `/admin/applications`, `/admin/members`, `/admin/officers`, `/admin/roles`
- **Content & Community**: `/admin/content`, `/admin/constitution`, `/admin/announcements`, `/admin/opportunities`, `/admin/businesses`, `/admin/listings`, `/admin/reviews`, `/admin/events`, `/admin/attendance`, `/admin/contacts`
- **Oversight & System**: `/admin/analytics`, `/admin/notifications`, `/admin/audit-logs`, `/admin/settings`
- **Feature-Flagged Admin Modules**: `/admin/welfare` (`welfare_cases`), `/admin/finance` (`dues_and_finance`), `/admin/documents` (`documents`), `/admin/committees` (`committees`), `/admin/projects` (`projects`), `/admin/polls` (`polls`)
- **Authorized CSV Exports**:
  - `GET /api/admin/export/members` (requires `members.read`; private columns gated by `members.view_private`)
  - `GET /api/admin/export/attendance` (requires `events.checkin` or `events.manage`)

### Feature-Flagged Phase 2/3 Modules
All 6 Phase 2/3 modules (`committees`, `projects`, `documents`, `welfare_cases`, `dues_and_finance`, `polls`) default to `false` in both `DEFAULT_FEATURE_FLAGS` (`src/lib/feature-flags.ts`) and `site_settings` (`supabase/migrations/0009_seed_roles_permissions_and_demo.sql`). Leadership can toggle them progressively in `/admin/settings` once governance workflows are approved.

---

## 3. Local Setup

### Prerequisites
- **Node.js** `20+`
- **pnpm** `9+` (repo specifies `pnpm@9.15.4`)
- A **Supabase** project (hosted Supabase or local Supabase CLI)

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and populate your Supabase project values:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Optional Phase 2/3 Payment & Notification Providers (keep unset until approved)
PAYMENT_PROVIDER=
PAYSTACK_SECRET_KEY=
NOTIFICATION_EMAIL_PROVIDER=
RESEND_API_KEY=
```

### 3. Apply Database Migrations
Run the SQL migrations in `supabase/migrations/` **in exact order** against your Supabase PostgreSQL 17 database (via Supabase SQL Editor or `supabase db push`):

1. `0001_core_rbac_and_settings.sql`
2. `0002_membership_lifecycle.sql`
3. `0003_cms_and_constitution.sql`
4. `0004_opportunities_and_marketplace.sql`
5. `0005_events_and_enquiries.sql`
6. `0006_phase2_phase3_tables.sql`
7. `0007_rls_and_storage.sql`
8. `0008_rpc_functions_and_triggers.sql`
9. `0009_seed_roles_permissions_and_demo.sql`
10. `0010_advisor_fixes.sql`

> **Note on Demo Seed Data**: `0009_seed_roles_permissions_and_demo.sql` seeds the 11 provisional RBAC roles, 29 granular permissions, 16 estate-relevant skills, unconfirmed `site_settings` defaults, and clearly labeled sample content (`is_demo = true`). No fake executive officers or fabricated impact statistics are seeded.

### 4. First Super Administrator Onboarding
**No hardcoded admin credentials exist in this codebase.** To bootstrap your first Super Administrator:

1. Sign up normally through the app (`/join` or `/login`) or create the user in the Supabase Auth dashboard.
2. Open the Supabase SQL Editor and run the bootstrap SQL from `supabase/seed.sql` (replacing `'user@example.com'` with your registered email):

```sql
insert into public.role_assignments (user_id, role_id, scope_type)
select u.id, r.id, 'global'
from auth.users u
cross join public.roles r
where lower(u.email) = lower('user@example.com')
  and r.slug = 'super_admin'
  and not exists (
    select 1
    from public.role_assignments ra
    where ra.user_id = u.id
      and ra.role_id = r.id
      and ra.revoked_at is null
  );

-- Optional: mark the bootstrap account as a verified member with a TPYA membership number
update public.member_profiles
set membership_status = 'verified',
    membership_number = coalesce(
      membership_number,
      'TPYA-' || lpad(nextval('public.tpya_member_number_seq')::text, 6, '0')
    )
where id = (select id from auth.users where lower(email) = lower('user@example.com'));
```

> **Privacy Separation of Duties**: By design (`0009_seed_roles_permissions_and_demo.sql`), `super_admin` is **intentionally excluded** from `welfare.manage`, `enquiries.manage_sensitive`, and `finance.manage`. Assign the `welfare_officer` role to designated welfare officers for `/admin/welfare` and sensitive enquiry handling, and `treasurer_financial_secretary` for financial ledger operations.

### 5. Run Locally & Verify
```bash
pnpm dev        # Start Next.js development server at http://localhost:3000
pnpm test       # Run Vitest unit test suite (vitest run)
pnpm typecheck  # Run TypeScript compiler check (tsc --noEmit)
pnpm lint       # Run ESLint
pnpm build      # Production Next.js build
```

---

## 4. Deployment, Backups & Operations

- **Hosting & Runtime**: Deploy the Next.js App Router app to **Vercel** (or compatible Node.js 20+ host) connected to your production **Supabase** project.
- **Environment Variable Hygiene**:
  - Only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` should be exposed to the browser.
  - Keep `PAYSTACK_SECRET_KEY`, `RESEND_API_KEY`, and any future service-role/webhook secrets strictly in server-side environment variables and never commit `.env.local`.
  - Ensure `NEXT_PUBLIC_SITE_URL` matches your canonical production domain (`https://...`) so QR Digital Card verification URLs resolve accurately.
- **Database Backups & Restore Testing**:
  - Enable **Supabase Point-in-Time Recovery (PITR)** (recommended for production) or verify **automated daily backups** on your Supabase plan.
  - Maintain a periodic restore drill (at least quarterly) into a staging Supabase project to verify schema migrations, RLS policies, and `audit_logs` / `ledger_entries` integrity.
- **Admin Security & MFA**:
  - Require **Multi-Factor Authentication (MFA / TOTP)** on all officer and `super_admin` accounts before granting production administrative roles.
  - Regularly review `/admin/audit-logs` and `/admin/roles` to confirm active officer terms and revoke expired assignments.

---

## 5. Governance Decision Log & Outstanding Launch Inputs (Spec §15)

The platform intentionally avoids fabricating unconfirmed association data. Before official public launch, TPYA leadership should confirm and update the following provisional items:

| # | Item | Current Provisional / Default State | Required Launch Input & Action |
|---|------|-------------------------------------|--------------------------------|
| 1 | **Logo, Palette & Tagline** | Provisional emerald (`#173D32`) & gold (`#C59B43`) design tokens and SVG mark (`TpyaBrandMark`) | Confirm final TPYA crest/logo, brand colours, and official association motto/tagline |
| 2 | **Official Constitution & Eligibility Rules** | Draft placeholder `v0.1-draft` (`is_demo = true`); public `/constitution` shows unavailable notice | Upload/publish ratified constitution articles & PDF via `/admin/constitution` (becomes immutable on publish) |
| 3 | **Officer Names & Constitutional Powers** | 11 provisional RBAC roles seeded; **zero** fake officer names seeded | Confirm executive offices, constitutional powers, and publish real officer terms via `/admin/officers` |
| 4 | **Residency Verification Evidence** | Application captures street/phase, house/plot number, and residency status text | Define acceptable residency proof (e.g., estate gate pass, utility bill, landlord/family attestation) and review SOP |
| 5 | **Age Limits & Minor Safeguards** | Provisional `min_age: 18`, `max_age: 35` (`confirmed: false`) in `site_settings` | Ratify official youth age bracket; if minors (`< 18`) are admitted, adopt guardian consent & child safeguarding controls |
| 6 | **Membership Fees & Dues** | `annual_dues_ngn: null` (`confirmed: false`); `dues_and_finance` flag set to `false` | Confirm whether registration/annual dues apply, fee amounts, waivers, and enable `dues_and_finance` when ready |
| 7 | **Payment Provider** | `PAYMENT_PROVIDER` and `PAYSTACK_SECRET_KEY` unset | Select payment gateway (e.g., Paystack), complete association bank/KYC onboarding, and configure webhook verification |
| 8 | **Official Contacts & Office Address** | Email/phone `null`; address marked pending confirmation (`confirmed: false`) | Set official secretariat email, phone/WhatsApp line, and Trademore Estate office address in `site_settings` |
| 9 | **Estate Photographs & Media** | Clean typographic/vector UI with zero fabricated stock photography | Provide authentic Trademore Estate & TPYA event photographs with media consent for `/about` and CMS pages |
| 10 | **Verified Impact Statistics** | `show_verified_impact_stats: false` in `site_settings` | Keep `false` until real membership, programme, and outreach metrics are audited and verified |
| 11 | **Notification Providers** | In-app notifications active; `NOTIFICATION_EMAIL_PROVIDER` / `RESEND_API_KEY` unset | Configure transactional email (e.g., Resend) and optional SMS/WhatsApp templates for application & event alerts |
| 12 | **NDPA Data Retention Schedule** | NDPA consent capture, private table isolation, and user correction/deletion request notes implemented | Adopt formal retention periods for inactive accounts, rejected applications, welfare cases, and audit logs |

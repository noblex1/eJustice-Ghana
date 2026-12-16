# eJustice Ghana

**A connected justice system — digital justice & court-management platform (MVP).**

eJustice Ghana is a web platform for the Ghanaian justice sector: a public
portal with official information (court directory, announcements, legal
resources, public hearings) and a secure internal portal where case parties,
lawyers, judges, registrars and administrators run civil filings end to end.

> **Status — demonstration build.** The app currently runs in **demo mode**:
> all data is clearly labelled mock data stored on disk, and authentication is
> a mock login backed by demo accounts. No confidential or official legal data
> should be processed until the production backend (Supabase) is connected.
> Once Supabase credentials are configured, the demo store can be swapped out
> without changing the UI or business logic (see *"Upgrading to Supabase"*).

---

## 1. Feature scope (MVP)

### Public site (`/`)
- **Court directory** — filterable list of courts across all 16 regions
  (region, type, search), with official registry emails; **regional court
  codes** at `/courts/codes`.
- **Announcements** — published notices with detail pages.
- **Legal resources** — official reference hub at `/resources` with the
  searchable **C.I. 86 court fee schedule and writ-fee calculator**
  (`/resources/fees`), **Judicial Service e-forms** (`/resources/e-forms`),
  external verification sources (GBA Lawyer Locator, GhaLII judges, Judicial
  Service judges & magistrates) and approved community resources.
- **Public hearings** — upcoming public hearings, hearing schedules and
  court sitting notices, with public-access guidance.
- **Directories** — lawyers, judges and law firms, each linking to the
  authoritative source for verifying standing.
- Framing pages: home, about-the-demo labels, accessibility
  (skip link, focus outlines, reduced-motion support).

### Secure portal (`/portal`, demo login)
- **Role-aware access** — `admin`, `registrar`, `judge`, `lawyer`, `party`
  with server-side permission checks (see `src/lib/permissions.ts`).
- **Party / lawyer**: guided **filing wizard** for civil debt-recovery claims
  (parties → claim → documents → review → receipt with `EJ-YYYY-NNNNNN`
  reference), case workspace with document upload (validated type/size),
  activity timeline, corrections, notes.
- **Registrar**: filing queue scoped to the registrar's own court; accept,
  reject with reason, or request corrections; corrections resubmission flow;
  hearing scheduling with state rules.
- **Judge / lawyer**: read-only view of cases in their court, hearings.
- **Administrator**: operational overview & reports, users & roles,
  invitations (official role accounts are created by invitation only — never
  self-registered), court-directory management, public-content management,
  audit log.
- **Notifications** for case events; **profile & demo sign out**.

### Services platform (v2 MVP) — filing assistance, payments & discovery
- **Online case filing (`/case-filing` + `/portal/apply`)** — clients choose a
  case type, complete the application (dynamic per-case-type questions), upload
  the required documents and submit **online**; eJustice Ghana staff then
  handle the actual court filing. No office visit required.
- **Application lifecycle (staff-processed, distinct from a court case)** —
  `Submitted → Under review → Awaiting additional information → Processing →
  Submitted to court → Completed`, with staff rejection (reason mandatory) at
  any point. The client tracking page (`/portal/applications`) clearly states
  whether an application is still "with eJustice Ghana" or has been
  **officially filed at court** (court name + court file reference).
- **Staff dashboard (`/portal/staff`)** — application queue with stage /
  payment filters; per-application workspace: client information, uploaded
  documents (download), required-documents checklist, status updates,
  information requests, rejection, court-filing recorder (court + file
  reference), staff-only notes, receipts/acknowledgement uploads and
  **delivery tracking** (pickup/courier/post/electronic with status).
- **Payments — PayBay only (`/portal/payments`)** — every service payment
  (case filing fees, featured lawyer listings, legal assistance charges) is
  collected through **PayBay** (the organisation's own payment app;
  `src/lib/paybay.ts`). Payers see the **statutory fee vs. service charge
  breakdown** before paying; the system generates numbered receipts, links
  transactions to applications and lets staff verify payments. Until
  `PAYBAY_API_URL`/`PAYBAY_API_KEY` are set, checkout runs in a
  clearly-labelled **sandbox** (no real charges).
- **Case types & fees (admin: `/portal/admin/case-types`)** — configurable
  case category, description, applicable court, statutory filing fee, service
  charge, required documents and application questions. Seeded statutory fees
  are **placeholders pending the official fee schedule**.
- **In-app messaging (`/portal/messages`)** — conversations between clients
  and eJustice staff (application / assistance / general contexts) and
  between clients and lawyers, with unread counts, read receipts, close and
  notification integration.
- **Hearing schedules (staff: `/portal/staff/hearings`, public: `/hearings`)**
  — staff publish upcoming hearings obtained from court registries (single
  entry or **bulk CSV import**), with court, location, date/time, case
  reference where authorised, status and — shown publicly — the **source and
  last-updated date**.
- **Court-not-sitting notices & automatic hearing reminders (Circular
  JS/2026/012)** — registrars declare that a court cannot sit
  (`/portal/registrar/notices`); every counsel and litigant on record is
  emailed immediately and alerted in the portal, affected hearings are
  vacated and registry entries cancelled, and the public `/hearings` page
  carries the notice with its next sitting date. A per-recipient delivery
  log (sent / failed / no email) provides the accountability the circular
  demands. Separately, the platform **automatically nudges** everyone on
  record — one email per person listing all their matters — the day before
  a sitting (from 09:00) and again on the morning of the sitting (from
  07:00, Ghana time). Reminders fire from the in-process scheduler started
  by `instrumentation.ts` (long-running servers) or the protected
  `/api/cron/reminders` route authenticated with `CRON_SECRET` — on Vercel
  the scheduler is skipped automatically and `vercel.json` wires a daily
  09:00 UTC (= 09:00 Accra) cron instead (Pro projects can add a second
  `0 7 * * *` entry for earlier morning nudges; both triggers are
  idempotent, so overlapping is harmless), are idempotent per
  (sitting, recipient, kind), retry automatically on delivery failure, are
  suppressed for sittings covered by a no-sitting notice, and are visible
  to the registry in a delivery log (`/portal/registrar/reminders`).
- **Lawyers** — free registration; professional profiles
  (`/portal/lawyer/profile`: biography, practice areas, qualifications,
  experience, contact) verified by administrators before public display;
  **featured listings** (`/portal/lawyer/featured`) paid via PayBay with an
  admin-managed promotion window (`/portal/admin/featured`).
- **Find a lawyer & legal assistance** — public directory with filters and a
  featured section; clients can message lawyers and submit **legal assistance
  requests** (`/portal/assistance`) which staff review, match with a verified
  lawyer and coordinate; the facilitation **service charge is
  admin-configurable** and collected via PayBay.
- **AI legal assistant** — floating assistant on public pages answering
  questions about services, filing procedures, court processes, finding
  lawyers and Ghanaian law generally, and producing clearly-labelled **draft**
  documents (Statements of Claim/Defence, legal letters). It never presents
  itself as a lawyer or issues decisions. Replies **stream token by token**
  through `POST /api/assistant` (Server-Sent Events), so answers appear as
  they are generated, with a stop control, copy, regenerate and follow-up
  prompts. Provider order: **DeepSeek** (`DEEPSEEK_API_KEY`, OpenAI/Anthropic
  keys remain as alternates), else a local knowledge-base engine answers from
  the live service configuration. When `LAWSAFRICA_API_TOKEN` is set, answers
  are grounded in Ghanaian legislation and judgments retrieved through the
  **Laws.Africa Knowledge Bases API — the sanctioned machine access to GhaLII
  content** — and every grounded reply cites its sources with public GhaLII
  links.
- **Administration (§12)** — staff accounts via invitations/role management,
  case types & statutory fees, service charges, payments & receipts, featured
  listings, assistance requests, hearing schedules, messaging oversight.

### Business rules (enforced server-side)
- Filing lifecycle: `submitted → accepted | rejected | correction_requested`,
  corrections can be re-submitted, open cases can be closed.
- Registrar can only review filings for **their own court**; judges/lawyers
  only see cases for their court. These rules mirror the RLS policies written
  for production (`supabase/migrations/0002_rls.sql`).
- Uploads: PDF, JPG, PNG, DOC/DOCX up to 10 MB; documents are served through
  an authorized download route (`src/app/api/documents/[id]/route.ts`), never
  from a public folder.
- One MVP case type: **civil claim — debt recovery**. Additional case types
  are deliberately Out-of-Scope pending stakeholder approval.

---

## 2. Tech stack

| Layer      | Choice |
| ---------- | ------ |
| Framework  | Next.js (App Router, server components, server actions, Turbopack) |
| Language   | TypeScript (strict) |
| Styling    | Tailwind CSS v4 with custom design tokens (`src/app/globals.css`) |
| Fonts      | Segoe UI (system), Newsreader, Libre Baskerville, Montserrat (via `next/font`) |
| Forms      | React `useActionState` + zod validation |
| Demo store | JSON file store in `.data/demo-db.json` (git-ignored) |
| Production data | Supabase (Postgres + Auth + Storage + RLS) — migrations prepared |
| Tests      | Vitest (unit) + Playwright (E2E) |

## 3. Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

The first request seeds the demo store (`.data/demo-db.json`) automatically.

### Demo accounts (password for all: `demo1234`)

| Email | Role |
| ----- | ---- |
| `admin@ejustice.demo` | Administrator (everything) |
| `staff.amankwah@ejustice.demo` | eJustice staff — case application processing |
| `staff.owusu@ejustice.demo` | eJustice staff — case application processing |
| `registrar.accra@ejustice.demo` | Registrar — High Court, Accra |
| `registrar.kumasi@ejustice.demo` | Registrar — High Court, Kumasi |
| `judge.tetteh@ejustice.demo` | Judge — High Court, Accra |
| `counsel.abafo@ejustice.demo` | Lawyer — featured listing, profile & messaging |
| `party.kwame@ejustice.demo` | Case party — sample applications + assistance request |
| `party.efua@ejustice.demo` | Case party — sample application + conversation |

Demo mode is for local testing only; public visitors can also self-register
and receive a "case party" role.

## 4. Environment variables

Copy `.env.example` to `.env.local`. Demo mode needs no variables; the
production values become required when Supabase is connected:

| Variable | Purpose |
| -------- | ------- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `DEMO_SESSION_SECRET` | HMAC secret for the demo session cookie (set it for anything non-local) |
| `PAYBAY_API_URL` / `PAYBAY_API_KEY` | PayBay merchant API — the exclusive payment gateway. Unset = labelled sandbox checkout. |
| `CRON_SECRET` / `HEARING_REMINDER_*` | Automatic hearing-reminder scheduling and the protected `/api/cron/reminders` route (see `.env.example`) |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | AI legal assistant (optional; local knowledge-base fallback otherwise) |

## 5. Testing

```bash
npm run test        # vitest unit tests (permissions, formatting)
npm run test:e2e    # Playwright end-to-end (public pages + filing → registrar flow)
npm run lint        # eslint
npx tsc --noEmit    # type check
npm run build       # production build
```

E2E uses the demo store; run `npm run dev` first, then `npm run test:e2e`
(Playwright will manage its own browser install on first run).

The Supabase data branches of the sitting-notice and reminder features are
exercised without a live project by `src/lib/supabase-branch.test.ts`, an
in-memory PostgREST fake implementing the exact filter/upsert semantics the
data layers rely on — including the `(hearing, recipient, kind)` dedupe upsert
and failed-row retry. The SQL migrations themselves still need one run against
a real project (`supabase db push`) before cutover.

## 6. Upgrading to Supabase

The demo layer is isolated behind two modules:

- `src/lib/demo/store.ts` — the JSON file store,
- `src/lib/demo/seed.ts` — clearly-labelled seed data.

The intent for production:

1. Create a Supabase project and apply `supabase/migrations/0001_schema.sql`
   (tables) and `0002_rls.sql` (row-level security mirroring the app's
   permission rules), optionally `supabase/seed_demo.sql` for demo rows.
   The services platform (case applications, payments, messaging, hearing
   schedules, assistance requests, case-type/fee config, `staff` role and
   lawyer profile extensions) is covered by
   `supabase/migrations/0010_services.sql`.
2. Wire `@supabase/ssr` browser/server clients (package already installed).
3. Replace the read layer (`src/lib/queries.ts`) and the write functions in
   `src/app/actions/*` with Supabase client calls; keep the same ActionState
   contract so pages/components don't change.
4. Move auth to Supabase Auth (`src/lib/auth.ts` becomes the adapter);
   invitations flow already matches the "admin creates official accounts"
   rule.
5. Move document storage to Supabase Storage with a signed-URL download
   route (the current authorized-download route validates access first and
   can be pointed at Storage).

## 7. Court directory data source

The public [court directory](http://localhost:3000/courts) is **not** mock
data: it is compiled from the Judicial Service of Ghana's official
publication *Dedicated Email Addresses for the Courts*
([judicial.gov.gh](https://judicial.gov.gh/index.php/explore/court-emails),
PDF captured **2024-12-12** via the Internet Archive), covering all 16
regions — 326 registry entries across Supreme Court, Court of Appeal
(including Civil/Criminal registries), High Court divisions (General
Jurisdiction, Criminal, Land, Commercial, Financial & Economic Crime, Probate
& Letters of Administration, Human Rights, Divorce & Matrimonial, Industrial
& Labour), Circuit Courts (incl. Gender & DV), District Courts and the Family
& Juvenile Court, each with its official `@jsg.gov.gh` registry email.

- Parsed by `scripts/parse-courts.mjs` from `scripts/courtemails.txt`
  (extracted PDF text) into `src/data/ghana-courts-directory.json`.
- Read layer: `src/lib/directory/courts.ts`; unit tests in
  `src/lib/directory/courts.test.ts`.
- **No records were invented** — every value comes from the publication; two
  rows whose text was split by a page break in the source PDF were restored
  from the same publication's cells (logged in the parser output).
- The dataset is separate from the workflow demo courts used by the filing
  wizard and registrar scoping.
- Registry details can change; the page shows the capture date and tells
  users to verify with the registry.

### Additional official reference datasets

- **Regional court codes** (`/courts/codes`) — `src/data/court-codes.json`,
  parsed from the Judicial Service of Ghana's *Regional Court Codes* page
  (captured 2026-12-16). 170 codes across the six regions published there
  (Central, Western, Western North, Brong Ahafo, Greater Accra, Ashanti).
  Court names are lightly normalised (spelling/abbreviations only) and the
  original wording is preserved as `publishedName` when changed. Source
  quirks are surfaced in the UI instead of corrected: repeated codes `7019`,
  `7024`, `7027`, `7028` and a duplicate entry (`Western: District Court,
  Ekma`). Read layer: `src/lib/reference/court-codes.ts`.
- **Judicial Service e-forms** (`/resources/e-forms`) —
  `src/data/judicial-eforms.json`, all 37 forms linked from the Judicial
  Service *E-Forms* page (7 Domestic Violence L.I. 2237 forms + 30 High Court
  forms), with direct PDF links to `judicial.gov.gh` and derived topic/court
  tags. Read layer: `src/lib/reference/eforms.ts`.
- **Court fees (C.I. 86)** (`/resources/fees`) — `src/data/ci86-fees.json`,
  transcribed from the *Civil Proceedings (Fees and Allowances) (Amendment)
  Rules, 2014 (C.I. 86)* (made 4 December 2014, in force 26 February 2015),
  which replaces the Schedule to C.I. 55 (2007). Six schedules (District,
  Circuit & High Court, Commercial Division, Court of Appeal, Supreme Court,
  Witness Allowance) with 223 flat items and writ-fee bands. Published
  irregularities are flagged (`quirk`/`note`), e.g. the overlapping
  Commercial Division bands and the District probate threshold printed as
  `GH¢510000.00`; the calculator follows the printed order and warns.
  Read layer: `src/lib/reference/fees.ts`; calculator:
  `src/components/reference/writ-fee-calculator.tsx`.
- **Cause list format** — `/portal/cause-list` follows the Ghanaian registry
  layout (`NO. / SUIT NO. / PLAINTIFF / DEFENDANT / STAGE / TIME`), grouped
  under `BEFORE <presiding judge>`, with a published no-sitting notice banner
  and print button. Modelled on the scanned Accra High Court cause list
  supplied with the source materials (format only; the scan's OCR was too
  poor to transcribe reliably).
- **External verification sources** — the `/resources`, `/lawyers`,
  `/law-firms`, `/judges` and `/hearings` pages link to the Ghana Bar
  Association Lawyer Locator (`locator.ghanabar.org/lawyers` and `/chambers`,
  10,671 lawyers listed at capture), GhaLII's Judges index
  (`ghalii.org/judges/`, 756 judges at capture) and the Judicial Service's
  official Judges and Magistrates list. Listings on this platform are not
  proof of standing. Public hearing guidance follows HMCTS-style public-access
  practice (free to check, published by the court, displayed at court
  buildings, check latest list, contact the registry).
- Reference tests: `src/lib/reference/*.test.ts`.

## 8. Known gaps / awaiting official decisions

- **Mock data in workflow areas** — no official case, hearing, announcement,
  lawyer, judge or judgment data is loaded; those artefacts are labelled
  demo/prototype. The court directory is an exception: it is compiled from
  the official JSG publication (see *Court directory data source*).
- **Statutory fees are placeholders** — the seeded filing fees and service
  charges are for exercising the platform; the official court fee schedule
  is now available as a reference transcription at `/resources/fees`
  (C.I. 86), but the platform's case-type fees and final case categories must
  still be configured by administrators before any real filing
  (`/portal/admin/case-types`).
- **PayBay runs in sandbox** until the merchant API credentials are set;
  sandbox transactions are marked `PBY-SBX-…` and never charge anyone.
- **Case types** are administrator-configurable (five seeded); filing
  assistance currently covers civil service requests.
- **No e-signing**, no SMS/WhatsApp notifications, no
  document OCR/scan pipeline.
- **No official identity verification** — account creation is not proof of
  identity; the invitations flow for official roles is the bridge until an
  official identity/registries integration exists.
- **No scheduling conflicts checking** for hearings (courtroom/judge calendar
  deconfliction is a post-MVP feature).
- Demo store is in-memory-per-process with file persistence; it is **not**
  multi-instance safe and is not intended for production load. On
  serverless (Vercel) it writes to the lambda's `/tmp` and degrades to a
  purely in-memory store if the filesystem is read-only — demo writes
  (sign-ins, filings) then reset on cold starts. Connect Supabase before
  treating any submitted data as real.
- Accessibility is addressed (skip links, focus states, reduced motion,
  semantic landmarks) and should be re-audited before a real launch.
- The public hearings list only shows hearings explicitly marked `isPublic`.
- Court-directory data reflects the JSG publication as captured 2024-12-12;
  it is not a live feed and requires periodic re-verification against the
  official source.

---

*This project is maintained with a coding agent — conventions live in
`AGENTS.md` at the repository root.*

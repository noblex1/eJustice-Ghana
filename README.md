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
- **Court directory** — filterable list of courts (region, type, search), with
  addresses and public information.
- **Announcements** — published notices with detail pages.
- **Legal resources** — external, approved links with descriptions.
- **Public hearings** — upcoming public hearings list (only "public" hearings).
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
| `registrar.accra@ejustice.demo` | Registrar — High Court, Accra |
| `registrar.kumasi@ejustice.demo` | Registrar — High Court, Kumasi |
| `judge.tetteh@ejustice.demo` | Judge — High Court, Accra |
| `counsel.abafo@ejustice.demo` | Lawyer — High Court, Accra |
| `party.kwame@ejustice.demo` | Case party |
| `party.efua@ejustice.demo` | Case party |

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

## 6. Upgrading to Supabase

The demo layer is isolated behind two modules:

- `src/lib/demo/store.ts` — the JSON file store,
- `src/lib/demo/seed.ts` — clearly-labelled seed data.

The intent for production:

1. Create a Supabase project and apply `supabase/migrations/0001_schema.sql`
   (tables) and `0002_rls.sql` (row-level security mirroring the app's
   permission rules), optionally `supabase/seed_demo.sql` for demo rows.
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

## 8. Known gaps / awaiting official decisions

- **Mock data in workflow areas** — no official case, hearing, announcement,
  lawyer, judge or judgment data is loaded; those artefacts are labelled
  demo/prototype. The court directory is an exception: it is compiled from
  the official JSG publication (see *Court directory data source*).
- **One case type** (civil debt recovery). Others need form schemas, fees and
  an approved workflow.
- **No fees/payments**, no e-signing, no SMS/WhatsApp notifications, no
  document OCR/scan pipeline.
- **No official identity verification** — account creation is not proof of
  identity; the invitations flow for official roles is the bridge until an
  official identity/registries integration exists.
- **No scheduling conflicts checking** for hearings (courtroom/judge calendar
  deconfliction is a post-MVP feature).
- Demo store is in-memory-per-process with file persistence; it is **not**
  multi-instance safe and is not intended for production load.
- Accessibility is addressed (skip links, focus states, reduced motion,
  semantic landmarks) and should be re-audited before a real launch.
- The public hearings list only shows hearings explicitly marked `isPublic`.
- Court-directory data reflects the JSG publication as captured 2024-12-12;
  it is not a live feed and requires periodic re-verification against the
  official source.

---

*This project is maintained with a coding agent — conventions live in
`AGENTS.md` at the repository root.*

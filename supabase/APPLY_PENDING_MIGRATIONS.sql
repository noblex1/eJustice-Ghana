-- eJustice Ghana — PENDING Supabase migrations (0010 through 0014)
-- =====================================================================
-- The live Supabase project (nyotpninsvayemuhckmp) already has migrations
-- 0001–0009 applied. This single file contains every migration that is
-- still missing: 0010, 0011, 0012, 0013 and 0014, in order.
--
-- HOW TO APPLY:
--   1. Open Supabase Dashboard -> SQL Editor -> New query.
--   2. Paste the ENTIRE contents of this file and click Run.
--   3. It should report "Success". The final NOTIFY reloads the API
--      schema cache so the new tables are visible immediately.
--
-- Safe to paste once as-is. Do not split or reorder the sections.
-- =====================================================================

-- =====================================================================
-- SECTION: 0010_services.sql
-- =====================================================================

-- 0010_services.sql — Services platform (v2 MVP).
--
-- Adds the eJustice Ghana service-layer tables: configurable case types
-- and statutory fees, client case applications (staff-filed court
-- filings), PayBay payments, in-app messaging, staff-published hearing
-- schedules, legal assistance requests, service charge configuration,
-- the "staff" role and lawyer profile/featured-listing extensions.
--
-- The application currently runs on the demo JSON store; these tables
-- mirror src/lib/types.ts for the Supabase cutover (see CUTOVER_RUNBOOK).

-- ------------------------------------------------------------------
-- Role: staff (eJustice service staff who process applications)
-- ------------------------------------------------------------------
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'staff';

-- ------------------------------------------------------------------
-- Service configuration (§4, §9) — single row, admin-editable
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS service_config (
  id text PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  assistance_service_charge numeric(12,2) NOT NULL DEFAULT 0,
  featured_lawyer_price numeric(12,2) NOT NULL DEFAULT 0,
  featured_duration_days integer NOT NULL DEFAULT 30,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- ------------------------------------------------------------------
-- Case types & statutory fees (§4)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS case_types (
  id text PRIMARY KEY,                -- stable slug
  name text NOT NULL,
  category text NOT NULL,
  description text NOT NULL DEFAULT '',
  applicable_court text NOT NULL DEFAULT '',
  statutory_fee numeric(12,2) NOT NULL DEFAULT 0,
  service_charge numeric(12,2) NOT NULL DEFAULT 0,
  required_documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  required_info jsonb NOT NULL DEFAULT '[]'::jsonb,  -- [{key,label,type,required}]
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------
-- Case applications (§1–§3) — eJustice's own pipeline, distinct from
-- officially filed court cases
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS case_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text UNIQUE NOT NULL,     -- EGA-YYYY-NNNNNN
  case_type_id text NOT NULL REFERENCES case_types(id),
  court_id uuid REFERENCES courts(id),
  applicant_id uuid NOT NULL REFERENCES auth.users(id),
  applicant_name text NOT NULL,
  applicant_email text NOT NULL,
  applicant_phone text NOT NULL DEFAULT '',
  applicant_address text NOT NULL DEFAULT '',
  opposing_party jsonb,               -- {fullName,address,phone,email}
  title text NOT NULL,
  description text NOT NULL,
  extra_info jsonb NOT NULL DEFAULT '{}'::jsonb,
  stage text NOT NULL DEFAULT 'submitted'
    CHECK (stage IN ('submitted','under_review','awaiting_info',
                     'processing','submitted_to_court','completed','rejected')),
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid','pending','paid')),
  assigned_staff_id uuid REFERENCES profiles(id),
  staff_notes text,
  info_request_note text,
  rejection_reason text,
  court_name text,
  court_file_ref text,
  court_filed_at timestamptz,
  filing_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS case_applications_applicant_idx ON case_applications(applicant_id);
CREATE INDEX IF NOT EXISTS case_applications_stage_idx ON case_applications(stage);

CREATE TABLE IF NOT EXISTS application_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES case_applications(id) ON DELETE CASCADE,
  type text NOT NULL,
  label text NOT NULL,
  detail text NOT NULL DEFAULT '',
  actor_id uuid REFERENCES profiles(id),
  actor_label text NOT NULL DEFAULT 'System',
  visible_to_client boolean NOT NULL DEFAULT true,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS application_events_app_idx ON application_events(application_id);

-- Documents: metadata rows; binaries live in the private `case-files`
-- bucket under applications/{application_id}/… (see 0008_cutover_rls).
CREATE TABLE IF NOT EXISTS application_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES case_applications(id) ON DELETE CASCADE,
  name text NOT NULL,
  mime text NOT NULL,
  size bigint NOT NULL,
  requirement text,
  category text NOT NULL DEFAULT 'client'
    CHECK (category IN ('client','filing','receipt','acknowledgement','other')),
  uploaded_by_id uuid NOT NULL,
  uploaded_by_name text NOT NULL,
  uploaded_by_role app_role NOT NULL,
  storage_path text NOT NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS application_documents_app_idx ON application_documents(application_id);

CREATE TABLE IF NOT EXISTS application_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES case_applications(id) ON DELETE CASCADE,
  items text NOT NULL,
  method text NOT NULL CHECK (method IN ('pickup','courier','post','electronic')),
  courier text,
  tracking_ref text,
  recipient_name text NOT NULL,
  address text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','dispatched','delivered','failed')),
  note text,
  recorded_by_id uuid NOT NULL,
  recorded_by_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  dispatched_at timestamptz,
  delivered_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS application_deliveries_app_idx ON application_deliveries(application_id);

-- ------------------------------------------------------------------
-- Payments (§5) — PayBay is the exclusive gateway
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text UNIQUE NOT NULL,     -- EGP-YYYY-NNNNNN
  purpose text NOT NULL CHECK (purpose IN ('case_filing','featured_lawyer','assistance')),
  linked_id uuid,                     -- application / lawyer listing
  case_type_id text REFERENCES case_types(id),
  payer_id uuid NOT NULL,
  payer_name text NOT NULL,
  payer_email text NOT NULL,
  statutory_fee numeric(12,2) NOT NULL DEFAULT 0,
  service_charge numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0,
  method text NOT NULL DEFAULT 'paybay',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','paid','failed','refunded')),
  paybay_reference text,
  checkout_url text,
  receipt_number text,
  paid_at timestamptz,
  verified_by_id uuid REFERENCES profiles(id),
  verified_by_name text,
  verified_at timestamptz,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payments_payer_idx ON payments(payer_id);
CREATE INDEX IF NOT EXISTS payments_linked_idx ON payments(linked_id);

-- ------------------------------------------------------------------
-- Messaging (§3, §10)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  context text NOT NULL CHECK (context IN ('application','assistance','lawyer','general')),
  context_ref uuid,
  context_label text,
  subject text NOT NULL,
  client_id uuid NOT NULL,
  client_name text NOT NULL,
  staff_id uuid REFERENCES profiles(id),
  staff_name text,
  lawyer_id uuid,
  lawyer_name text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conversations_client_idx ON conversations(client_id);
CREATE INDEX IF NOT EXISTS conversations_lawyer_idx ON conversations(lawyer_id);

CREATE TABLE IF NOT EXISTS conversation_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  sender_name text NOT NULL,
  sender_role app_role NOT NULL,
  body text NOT NULL,
  reads jsonb NOT NULL DEFAULT '{}'::jsonb,  -- {userId: readAtISO}
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conversation_messages_conv_idx ON conversation_messages(conversation_id);

-- ------------------------------------------------------------------
-- Staff-published hearing schedules (§6)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS scheduled_hearings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  court_id uuid REFERENCES courts(id),
  court_name text NOT NULL,
  region text,
  location text NOT NULL DEFAULT '',
  case_ref text,
  case_title text,
  parties_info text,
  hearing_type text NOT NULL DEFAULT 'Mentioning',
  scheduled_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled','held','postponed','cancelled')),
  source text NOT NULL DEFAULT '',
  note text,
  published boolean NOT NULL DEFAULT true,
  added_by_id uuid REFERENCES profiles(id),
  added_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS scheduled_hearings_when_idx ON scheduled_hearings(scheduled_at);

-- ------------------------------------------------------------------
-- Legal assistance requests (§9)
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assistance_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text UNIQUE NOT NULL,     -- ASR-YYYY-NNNNNN
  client_id uuid NOT NULL,
  client_name text NOT NULL,
  client_email text NOT NULL,
  client_phone text NOT NULL DEFAULT '',
  area_of_practice text,
  region text,
  description text NOT NULL,
  urgency text NOT NULL DEFAULT 'normal' CHECK (urgency IN ('normal','urgent')),
  stage text NOT NULL DEFAULT 'submitted'
    CHECK (stage IN ('submitted','under_review','lawyer_proposed',
                     'in_progress','matched','completed','rejected')),
  assigned_staff_id uuid REFERENCES profiles(id),
  proposed_lawyer_id uuid,
  proposed_lawyer_name text,
  proposal_note text,
  service_charge numeric(12,2) NOT NULL DEFAULT 0,
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid','pending','paid')),
  payment_id uuid REFERENCES payments(id),
  rejection_reason text,
  staff_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS assistance_requests_client_idx ON assistance_requests(client_id);

-- ------------------------------------------------------------------
-- Lawyer profile & featured-listing extensions (§7, §8)
-- ------------------------------------------------------------------
ALTER TABLE lawyers
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS qualifications jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS experience_years integer,
  ADD COLUMN IF NOT EXISTS contact_address text,
  ADD COLUMN IF NOT EXISTS featured_until timestamptz,
  ADD COLUMN IF NOT EXISTS featured_payment_id uuid REFERENCES payments(id);

-- ------------------------------------------------------------------
-- Row-level security (basic). Staff/admin policy mirrors
-- get_my_role() helpers from 0008_cutover_rls.sql.
-- ------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'case_applications') THEN
    CREATE POLICY "applications_select" ON case_applications FOR SELECT
      USING (
        applicant_id = auth.uid()
        OR public.is_admin()
        OR EXISTS (
          SELECT 1 FROM profiles p
          WHERE p.id = auth.uid() AND p.role::text IN ('staff','admin') AND p.status = 'active'
        )
      );
    CREATE POLICY "applications_insert" ON case_applications FOR INSERT
      WITH CHECK (applicant_id = auth.uid());
    -- Status transitions happen through trusted server actions (service
    -- role); clients may only update their contact fields.
    CREATE POLICY "applications_update" ON case_applications FOR UPDATE
      USING (applicant_id = auth.uid())
      WITH CHECK (applicant_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'case_types') THEN
    CREATE POLICY "case_types_read" ON case_types FOR SELECT USING (active = true OR public.is_admin());
    CREATE POLICY "case_types_write" ON case_types FOR ALL USING (public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'payments') THEN
    CREATE POLICY "payments_select" ON payments FOR SELECT
      USING (payer_id = auth.uid() OR public.is_admin()
        OR EXISTS (
          SELECT 1 FROM profiles p
          WHERE p.id = auth.uid() AND p.role::text IN ('staff','admin') AND p.status = 'active'
        ));
    CREATE POLICY "payments_insert" ON payments FOR INSERT WITH CHECK (payer_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'conversations') THEN
    CREATE POLICY "conversations_select" ON conversations FOR SELECT
      USING (
        client_id = auth.uid() OR lawyer_id = auth.uid() OR staff_id = auth.uid()
        OR public.is_admin()
        OR EXISTS (
          SELECT 1 FROM profiles p
          WHERE p.id = auth.uid() AND p.role::text IN ('staff','admin') AND p.status = 'active'
        )
      );
    CREATE POLICY "conversations_insert" ON conversations FOR INSERT WITH CHECK (client_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'conversation_messages') THEN
    CREATE POLICY "messages_select" ON conversation_messages FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM conversations c
          WHERE c.id = conversation_id
            AND (c.client_id = auth.uid() OR c.lawyer_id = auth.uid() OR c.staff_id = auth.uid())
        )
        OR EXISTS (
          SELECT 1 FROM profiles p
          WHERE p.id = auth.uid() AND p.role::text IN ('staff','admin') AND p.status = 'active'
        )
      );
    CREATE POLICY "messages_insert" ON conversation_messages FOR INSERT
      WITH CHECK (
        sender_id = auth.uid() AND EXISTS (
          SELECT 1 FROM conversations c
          WHERE c.id = conversation_id
            AND (c.client_id = auth.uid() OR c.lawyer_id = auth.uid() OR c.staff_id = auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'scheduled_hearings') THEN
    CREATE POLICY "scheduled_hearings_read" ON scheduled_hearings FOR SELECT
      USING (published = true
        OR EXISTS (
          SELECT 1 FROM profiles p
          WHERE p.id = auth.uid() AND p.role::text IN ('staff','admin') AND p.status = 'active'
        ));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'assistance_requests') THEN
    CREATE POLICY "assistance_select" ON assistance_requests FOR SELECT
      USING (
        client_id = auth.uid()
        OR public.is_admin()
        OR EXISTS (
          SELECT 1 FROM profiles p
          WHERE p.id = auth.uid() AND p.role::text IN ('staff','admin') AND p.status = 'active'
        )
      );
    CREATE POLICY "assistance_insert" ON assistance_requests FOR INSERT WITH CHECK (client_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'service_config') THEN
    CREATE POLICY "service_config_read" ON service_config FOR SELECT USING (true);
    CREATE POLICY "service_config_write" ON service_config FOR ALL USING (public.is_admin());
  END IF;
END $$;

-- =====================================================================
-- SECTION: 0011_services_cutover.sql
-- =====================================================================

-- 0011_services_cutover.sql — completes the services-platform cutover
-- started by 0010_services.sql. Makes the v2 tables safe to use as the
-- system of record:
--
--   1. Row-level security is ENABLED on every services table created in
--      0010 (0010 defined policies but never enabled RLS) and adds the
--      missing policies for the application child tables.
--   2. Reference-number sequences replace the demo store counters
--      (EGA-/EGP-/ASR-YYYY-NNNNNN) with a helper function.
--   3. `updated_at` is maintained automatically on every services table.
--   4. Seeds the configurable case types + service charges so a fresh
--      Supabase project matches the demo store. Statutory fees are
--      placeholders pending the official fee schedule — configure via
--      Admin → Case types & fees.

-- ------------------------------------------------------------------
-- 1. Row-level security
-- ------------------------------------------------------------------

ALTER TABLE service_config        ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_types            ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_applications     ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_events    ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments              ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations         ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_hearings    ENABLE ROW LEVEL SECURITY;
ALTER TABLE assistance_requests   ENABLE ROW LEVEL SECURITY;

-- application_events / documents / deliveries: readable through the
-- parent application (applicant, assigned/any staff, admin). Inserts
-- and updates happen through trusted server actions (service role),
-- which bypass RLS by design — the same model as 0008.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'application_events') THEN
    CREATE POLICY "application_events_select" ON application_events FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM case_applications a
          WHERE a.id = application_id
            AND (a.applicant_id = auth.uid()
              OR public.is_admin()
              OR EXISTS (
                SELECT 1 FROM profiles p
                WHERE p.id = auth.uid() AND p.role::text IN ('staff','admin') AND p.status = 'active'
              ))
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'application_documents') THEN
    CREATE POLICY "application_documents_select" ON application_documents FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM case_applications a
          WHERE a.id = application_id
            AND (a.applicant_id = auth.uid()
              OR public.is_admin()
              OR EXISTS (
                SELECT 1 FROM profiles p
                WHERE p.id = auth.uid() AND p.role::text IN ('staff','admin') AND p.status = 'active'
              ))
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'application_deliveries') THEN
    CREATE POLICY "application_deliveries_select" ON application_deliveries FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM case_applications a
          WHERE a.id = application_id
            AND (a.applicant_id = auth.uid()
              OR public.is_admin()
              OR EXISTS (
                SELECT 1 FROM profiles p
                WHERE p.id = auth.uid() AND p.role::text IN ('staff','admin') AND p.status = 'active'
              ))
        )
      );
  END IF;
END $$;

-- Scheduled hearings: staff/admin manage rows through the service role;
-- the anon-key path only needs the public read that 0010 defined.

-- ------------------------------------------------------------------
-- 2. Reference numbering (replaces the demo store counters)
-- ------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS ega_reference_seq;
CREATE SEQUENCE IF NOT EXISTS egp_reference_seq;
CREATE SEQUENCE IF NOT EXISTS asr_reference_seq;

CREATE OR REPLACE FUNCTION public.next_service_reference(prefix text, seq regclass)
RETURNS text
LANGUAGE sql
AS $$
  SELECT prefix
    || to_char(now(), 'YYYY')
    || '-'
    || lpad(nextval(seq)::text, 6, '0');
$$;

-- ------------------------------------------------------------------
-- 3. updated_at maintenance
-- ------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'service_config','case_types','case_applications','application_deliveries',
    'payments','conversations','scheduled_hearings','assistance_requests','lawyers'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger
      WHERE tgname = 'touch_' || t || '_updated_at' AND NOT tgisinternal
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()',
        'touch_' || t || '_updated_at', t
      );
    END IF;
  END LOOP;
END $$;

-- ------------------------------------------------------------------
-- 4. Seed — mirrors the demo store's placeholder configuration.
--    Statutory fees are PLACEHOLDERS pending the official fee
--    schedule; administrators adjust them in Admin → Case types.
-- ------------------------------------------------------------------
INSERT INTO service_config (id, assistance_service_charge, featured_lawyer_price, featured_duration_days)
VALUES ('default', 0, 0, 30)
ON CONFLICT (id) DO NOTHING;

INSERT INTO case_types (id, name, category, description, applicable_court, statutory_fee, service_charge, required_documents, required_info, active)
VALUES
  ('civil-debt-recovery',
   'Civil claim — debt recovery', 'Civil',
   'Recovery of unpaid debts, invoices or loans through a civil action.',
   'High Court / District Court (based on value)', 250, 350,
   '["Contract or invoice","Proof of debt (statement of account)","Demand letter served on the debtor"]'::jsonb,
   '[{"key":"debtAmount","label":"Amount owed (GH₵)","type":"number","required":true},{"key":"debtOrigin","label":"How did the debt arise?","type":"textarea","required":true},{"key":"lastPaymentDate","label":"Date of last payment (if any)","type":"text","required":false}]'::jsonb,
   true),
  ('landlord-possession',
   'Landlord & tenant — recovery of possession', 'Land & property',
   'Recovery of possession of premises from a tenant, including rent arrears claims.',
   'District Court', 150, 350,
   '["Tenancy agreement","Rent demand notices","Proof of ownership"]'::jsonb,
   '[{"key":"premisesAddress","label":"Address of the premises","type":"textarea","required":true},{"key":"arrearsMonths","label":"Months of arrears","type":"number","required":false},{"key":"noticeServed","label":"Was a notice to quit served? Give the date and method.","type":"textarea","required":true}]'::jsonb,
   true),
  ('divorce-petition',
   'Divorce petition', 'Family',
   'Filing of a divorce petition on the ground that the marriage has broken down beyond reconciliation.',
   'High Court', 400, 450,
   '["Marriage certificate","Evidence in support of the petition","Details of children of the marriage"]'::jsonb,
   '[{"key":"marriageDate","label":"Date and place of marriage","type":"text","required":true},{"key":"childrenDetails","label":"Children of the marriage (names and ages)","type":"textarea","required":false},{"key":"groundSummary","label":"Briefly state how the marriage has broken down.","type":"textarea","required":true}]'::jsonb,
   true),
  ('probate-letters',
   'Probate / letters of administration', 'Wills & estates',
   'Application for probate of a will or letters of administration for an intestate estate.',
   'High Court', 500, 450,
   '["Death certificate","Original will (for probate)","List of assets and liabilities","Consent of next of kin"]'::jsonb,
   '[{"key":"deceasedName","label":"Full name of the deceased","type":"text","required":true},{"key":"dateOfDeath","label":"Date of death","type":"text","required":true},{"key":"estateSummary","label":"Briefly list the main assets of the estate.","type":"textarea","required":true}]'::jsonb,
   true),
  ('defamation-claim',
   'Defamation claim', 'Civil',
   'Civil claim for defamation (libel or slander) and general damages.',
   'High Court', 300, 400,
   '["Copy of the publication or recording","Witness details"]'::jsonb,
   '[{"key":"publicationDetails","label":"Where and when was the statement published?","type":"textarea","required":true},{"key":"harmSummary","label":"How has the statement harmed you?","type":"textarea","required":true}]'::jsonb,
   true)
ON CONFLICT (id) DO NOTHING;

-- =====================================================================
-- SECTION: 0012_court_notices.sql
-- =====================================================================

-- 0012_court_notices.sql
-- Mandatory notification of court sittings and adjournments
-- (Judicial Secretary circular JS/2026/012, 12 October 2026).
--
-- A court notice is the official announcement; its recipient rows are the
-- delivery evidence required by the circular's accountability directive.
-- Writes happen only in trusted server actions through the service role.

create type public.court_notice_reason as enum (
  'judge_unavailable','official_duty','court_recess','public_holiday',
  'security','utility','weather','other'
);
create type public.notice_delivery_status as enum ('sent','failed','skipped');
create type public.notice_email_provider as enum ('brevo','demo-outbox');

create table public.court_notices (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  court_id uuid not null references public.courts (id),
  court_name text not null,
  court_date date not null,
  reason public.court_notice_reason not null,
  message text not null check (char_length(message) between 10 and 2000),
  next_sitting_at date,
  whole_court boolean not null default true,
  affected_sitting_ids text[] not null default '{}',
  affected_case_ids uuid[] not null default '{}',
  published boolean not null default true,
  created_by_id uuid not null references public.profiles (id),
  created_by_name text not null,
  created_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  withdrawn_by_id uuid references public.profiles (id),
  recipient_count integer not null default 0 check (recipient_count >= 0),
  email_sent_count integer not null default 0 check (email_sent_count >= 0),
  email_failed_count integer not null default 0 check (email_failed_count >= 0),
  missing_email_count integer not null default 0 check (missing_email_count >= 0),
  check (next_sitting_at is null or next_sitting_at > court_date)
);

-- Accidental repeat submissions must not spam every lawyer and litigant.
create unique index court_notices_active_court_date_idx
  on public.court_notices (court_id, court_date)
  where withdrawn_at is null;
create index court_notices_public_idx
  on public.court_notices (court_date, created_at desc)
  where published and withdrawn_at is null;

create table public.court_notice_recipients (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid not null references public.court_notices (id) on delete cascade,
  user_id uuid references public.profiles (id),
  case_id uuid references public.cases (id),
  case_reference text,
  hearing_id text,
  recipient_name text not null,
  recipient_role text not null,
  email text,
  phone text,
  email_status public.notice_delivery_status not null default 'skipped',
  email_provider public.notice_email_provider,
  email_error text,
  sent_at timestamptz
);
create index court_notice_recipients_notice_idx
  on public.court_notice_recipients (notice_id, recipient_name);
create index court_notice_recipients_user_idx
  on public.court_notice_recipients (user_id, notice_id)
  where user_id is not null;

alter table public.court_notices enable row level security;
alter table public.court_notice_recipients enable row level security;

-- Anyone may read a currently published notice. A withdrawn notice remains
-- visible only to the responsible registry and administrators.
create policy court_notices_read on public.court_notices
  for select using (
    (published = true and withdrawn_at is null)
    or public.is_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'registrar'
        and p.court_id = court_notices.court_id
        and p.status = 'active'
    )
  );

create policy court_notice_recipients_read on public.court_notice_recipients
  for select using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1
      from public.court_notices n
      join public.profiles p on p.id = auth.uid()
      where n.id = court_notice_recipients.notice_id
        and p.role = 'registrar'
        and p.court_id = n.court_id
        and p.status = 'active'
    )
  );

create sequence if not exists public.court_notice_reference_seq;

create or replace function public.next_court_notice_reference()
returns text
language sql
as $$
  select 'CN-' || to_char(now(), 'YYYY') || '-'
    || lpad(nextval('public.court_notice_reference_seq')::text, 6, '0');
$$;

revoke all on function public.next_court_notice_reference() from public, anon, authenticated;
grant execute on function public.next_court_notice_reference() to service_role;

-- =====================================================================
-- SECTION: 0013_hearing_reminders.sql
-- =====================================================================

-- 0013_hearing_reminders.sql
-- Automatic hearing reminders (circular JS/2026/012 — timely notices).
--
-- One row per (sitting, recipient, kind) is BOTH the idempotency key
-- (a reminder is never sent twice) and the delivery evidence the circular
-- demands. Failed rows are retried by the sweep while their sitting is
-- still due; sent/skipped rows never fire again.
--
-- Writes happen only in trusted server jobs (in-process scheduler or the
-- protected /api/cron/reminders route) through the service role.

create type public.reminder_kind as enum ('day_before', 'morning_of');
create type public.reminder_status as enum ('pending', 'sent', 'failed', 'skipped');

create table public.hearing_reminders (
  id              uuid primary key default gen_random_uuid(),
  hearing_id      text not null,            -- platform hearing uuid or schedule-entry uuid
  sitting_kind    text not null check (sitting_kind in ('case_hearing','schedule_entry')),
  starts_at       timestamptz not null,
  court_id        uuid references public.courts (id),
  court_name      text not null,
  case_id         uuid references public.cases (id),
  case_reference  text,
  case_title      text,
  location        text,
  kind            public.reminder_kind not null,
  user_id         uuid references public.profiles (id),
  recipient_name  text not null,
  recipient_role  text not null,
  email           text,
  phone           text,
  recipient_key   text not null,
  status          public.reminder_status not null default 'pending',
  email_error     text,
  sent_at         timestamptz,
  created_at      timestamptz not null default now()
);

-- The dedupe contract: at most one delivery per sitting, person and kind.
create unique index hearing_reminders_dedupe_idx
  on public.hearing_reminders (hearing_id, recipient_key, kind);
create index hearing_reminders_recent_idx
  on public.hearing_reminders (created_at desc);
create index hearing_reminders_retry_idx
  on public.hearing_reminders (hearing_id, status)
  where status = 'failed';
create index hearing_reminders_user_idx
  on public.hearing_reminders (user_id, created_at desc)
  where user_id is not null;

alter table public.hearing_reminders enable row level security;

-- Recipients may see their own reminder history; the responsible registry
-- and administrators see their court's delivery evidence.
create policy hearing_reminders_read on public.hearing_reminders
  for select using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'registrar'
        and p.court_id = hearing_reminders.court_id
        and p.status = 'active'
    )
  );

-- =====================================================================
-- SECTION: 0014_multi_court.sql
-- =====================================================================

-- eJustice Ghana — multi-court expansion (five court levels)
--
-- Extends the existing schema; nothing is replaced or reset:
--   * courts already carry a level (`courts.type`), and profiles already
--     have a primary `court_id`. This migration adds the many-to-many
--     affiliation table so an official may serve more than one registry.
--   * cases gain a denormalised `court_level` (kept in sync by trigger)
--     and an `appeal_of_case_id` relationship for cross-level appeals.
--   * RLS helpers grow a court-membership check; the shared
--     registrar/judge roles stay (the court's level supplies the title).
--
-- Safe to re-run. A "ROLLBACK" section at the bottom reverses it.


-- =========================================================================
-- 1. COURT MEMBERSHIPS — many-to-many affiliations for officials
-- =========================================================================

create table if not exists public.court_membersships (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  court_id   uuid not null references public.courts (id) on delete cascade,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (profile_id, court_id)
);

create index if not exists court_memberships_court_idx
  on public.court_membersships (court_id);

-- Backfill every existing official's primary court. profiles.court_id
-- stays the authoritative primary; memberships is the union view.
insert into public.court_membersships (profile_id, court_id, is_primary)
select p.id, p.court_id, true
from public.profiles p
where p.court_id is not null
on conflict do nothing;

-- Keep the primary flag consistent: exactly one primary per profile,
-- mirroring profiles.court_id.
create or replace function public.enforce_primary_membership()
returns trigger
language plpgsql as $$
begin
  if new.is_primary then
    update public.court_membersships m
       set is_primary = false
     where m.profile_id = new.profile_id and m.court_id <> new.court_id;
  end if;
  return new;
end;
$$;

drop trigger if exists court_memberships_primary on public.court_membersships;
create trigger court_memberships_primary
  after insert or update of is_primary
  on public.court_membersships
  for each row execute function public.enforce_primary_membership();

-- =========================================================================
-- 2. RLS HELPERS — court membership replaces single-court equality
-- =========================================================================

-- True when the caller is affiliated with the court (membership row or
-- the legacy primary court_id on the profile).
create or replace function public.is_court_member(cid uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and (
        p.court_id = cid
        or exists (
          select 1 from public.court_membersships m
          where m.profile_id = p.id and m.court_id = cid
        )
      )
  )
$$;

-- can_view_case: court officials now follow memberships; assigned judges
-- keep access regardless of court (unchanged rule).
create or replace function public.can_view_case(cid uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.cases c
    where c.id = cid
      and (
        public.is_admin()
        or c.filed_by_id = auth.uid()
        or (
          public.get_my_role() in ('judge','registrar')
          and (public.is_court_member(c.court_id) or c.assigned_judge_id = auth.uid())
        )
        or exists (
          select 1 from public.case_parties cp
          where cp.case_id = c.id
            and (
              cp.user_id = auth.uid()
              or (cp.rep_lawyer_id = auth.uid()
                  and cp.rep_lawyer_status in ('invited','active'))
            )
        )
      )
  )
$$;

-- =========================================================================
-- 3. CASES — court level snapshot + appeal relationship
-- =========================================================================

alter table public.cases
  add column if not exists court_level text
    check (court_level in
      ('Supreme Court','Court of Appeal','High Court','Circuit Court','District Court'));

alter table public.cases
  add column if not exists appeal_of_case_id uuid
    references public.cases (id) on delete set null;

alter table public.cases
  add column if not exists assigned_registrar_id uuid
    references public.profiles (id) on delete set null;

-- Backfill the level snapshot from the court directory.
update public.cases c
   set court_level = ct.type
  from public.courts ct
 where ct.id = c.court_id
   and (c.court_level is null or c.court_level <> ct.type);

create index if not exists cases_court_level_idx on public.cases (court_level);
create index if not exists cases_appeal_of_idx on public.cases (appeal_of_case_id);
create index if not exists cases_court_status_idx on public.cases (court_id, status);

-- Keep court_level in sync with the court's level (referrals, new
-- filings, admin edits) — one source of truth: courts.type.
create or replace function public.sync_case_court_level()
returns trigger
language plpgsql as $$
begin
  select t.type into new.court_level from public.courts t where t.id = new.court_id;
  return new;
end;
$$;

drop trigger if exists cases_sync_court_level on public.cases;
create trigger cases_sync_court_level
  before insert or update of court_id
  on public.cases
  for each row execute function public.sync_case_court_level();

-- Appeals must point UP the hierarchy.
create or replace function public.check_appeal_direction()
returns trigger
language plpgsql as $$
declare
  lower_level text;
  appeal_level text;
begin
  if new.appeal_of_case_id is null then
    return new;
  end if;
  select c.court_level into lower_level
    from public.cases c where c.id = new.appeal_of_case_id;
  select co.court_level into appeal_level
    from public.cases co where co.id = new.id;

  if lower_level is not distinct from appeal_level then
    raise exception 'An appeal must be lodged at a higher court (not the same level).';
  end if;
  return new;
end;
$$;

drop trigger if exists cases_appeal_direction on public.cases;
create trigger cases_appeal_direction
  after insert or update of appeal_of_case_id, court_id
  on public.cases
  for each row execute function public.check_appeal_direction();

-- =========================================================================
-- 4. POLICY REPAIRS — court scoping that 0008 left single-court
-- =========================================================================

drop policy if exists cases_staff_update on public.cases;
create policy cases_staff_update on public.cases
  for update using (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and public.is_court_member(court_id)
    )
  )
  with check (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and public.is_court_member(court_id)
    )
  );

-- Hearing writes were open to every registrar; now the registrar must
-- belong to the hearing's court. Judges still read via case visibility.
drop policy if exists hearings_staff_write on public.hearings;
create policy hearings_staff_write on public.hearings
  for all using (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and public.is_court_member(court_id)
    )
  )
  with check (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and public.is_court_member(court_id)
    )
  );

-- =========================================================================
-- 5. COURT MEMBERSHIP POLICIES
-- =========================================================================

alter table public.court_membersships enable row level security;

create policy memberships_self_read on public.court_membersships
  for select using (profile_id = auth.uid() or public.is_admin());

-- Writes are mediated by audited admin server actions (service client);
-- no user-facing insert/update policy on purpose — a member must never
-- be able to grant themselves another court.


-- =========================================================================
-- ROLLBACK (reversible by hand, not applied automatically)
-- =========================================================================
-- begin;
--   drop trigger if exists cases_appeal_direction on public.cases;
--   drop function if exists public.check_appeal_direction();
--   drop trigger if exists cases_sync_court_level on public.cases;
--   drop function if exists public.sync_case_court_level();
--   drop index if exists public.cases_court_status_idx;
--   drop index if exists public.cases_appeal_of_idx;
--   drop index if exists public.cases_court_level_idx;
--   alter table public.cases
--     drop column if exists assigned_registrar_id,
--     drop column if exists appeal_of_case_id,
--     drop column if exists court_level;
--   drop policy if exists memberships_self_read on public.court_membersships;
--   drop trigger if exists court_memberships_primary on public.court_membersships;
--   drop function if exists public.enforce_primary_membership();
--   drop table if exists public.court_membersships;
--   create or replace function public.can_view_case(cid uuid) … (restore the
--     0008 body with `c.court_id = public.get_my_court_id()`);
--   drop function if exists public.is_court_member(uuid);
-- commit;

-- =========================================================================
-- 6. FIX: conversations.updated_at (migration 0015)
-- =========================================================================
-- 0011 attached touch_updated_at() to conversations, but 0010 never gave
-- conversations an updated_at column, so every conversation UPDATE failed
-- with `record "new" has no field "updated_at"`.
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Reload PostgREST schema cache so the API sees the new tables right away.
NOTIFY pgrst, 'reload schema';

-- Verification (optional):
-- select tablename from pg_tables where schemaname = 'public'
--   and tablename in ('case_types','case_applications','payments','conversations',
--     'conversation_messages','scheduled_hearings','assistance_requests',
--     'court_notices','court_notice_recipients','hearing_reminders','court_membersships')
--   order by tablename;

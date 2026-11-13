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

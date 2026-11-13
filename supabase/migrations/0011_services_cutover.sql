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

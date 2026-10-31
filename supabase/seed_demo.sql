-- eJustice Ghana — demo seed data (clearly labelled, demo only)
-- Run AFTER migrations. Never mix with production data.
insert into public.courts (id, name, type, region, district) values
  ('11111111-1111-4111-8111-111111111101','High Court, Accra','High Court','Greater Accra','Accra Metropolitan'),
  ('11111111-1111-4111-8111-111111111102','Circuit Court, Accra','Circuit Court','Greater Accra','Accra Metropolitan'),
  ('11111111-1111-4111-8111-111111111103','District Court, Adjabeng','District Court','Greater Accra','Accra Metropolitan'),
  ('11111111-1111-4111-8111-111111111104','High Court, Kumasi','High Court','Ashanti','Kumasi Metropolitan'),
  ('11111111-1111-4111-8111-111111111105','District Court, Asokwa','District Court','Ashanti','Kumasi Metropolitan'),
  ('11111111-1111-4111-8111-111111111106','Circuit Court, Tema','Circuit Court','Greater Accra','Tema Metropolitan'),
  ('11111111-1111-4111-8111-111111111107','High Court, Tamale','High Court','Northern','Tamale Metropolitan'),
  ('11111111-1111-4111-8111-111111111108','District Court, Cape Coast','District Court','Central','Cape Coast Metropolitan'),
  ('11111111-1111-4111-8111-111111111109','Circuit Court, Takoradi','Circuit Court','Western','Sekondi-Takoradi Metropolitan'),
  ('11111111-1111-4111-8111-11111111110a','Court of Appeal, Accra','Court of Appeal','Greater Accra','Accra Metropolitan');

-- Announcement approved for the pilot (demo)
insert into public.announcements (slug, title, body, status, published_at) values
  ('digital-filing-pilot','Digital filing pilot opens for civil claims (demo)',
   'DEMO DATA — A pilot of online filing for civil claims is under way. Registered users can
submit filings for registrar review and track their status online.', 'published', now()),
  ('approved-legal-resources','New approved legal resources added (demo)',
   'DEMO DATA — The legal resources section now includes guides on civil filing steps. All
resources are reviewed before publication.', 'published', now());

insert into public.resources (title, description, url, category, approved) values
  ('Judicial Service of Ghana — official website',
   'Official information about the courts of Ghana and registry services.',
   'https://www.judicial.gov.gh', 'law', true);

-- NOTE: profiles rows are created when invited users accept via Supabase Auth;
-- run a safe backfill script in the dashboard to attach roles/courts.

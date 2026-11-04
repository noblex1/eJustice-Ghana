-- eJustice Ghana — Complete Professional Directories
-- Migration 3: Lawyers, Judges, and Law Firms registries

-- Lawyers Registry (All lawyers in Ghana)
create table public.lawyers (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.profiles (id),  -- null if not registered on platform
  full_name         text not null,
  ghana_bar_number  text unique,  -- Official Ghana Bar Association number
  email             text,
  phone             text,
  chambers_name     text,
  chambers_address  text,
  practice_areas    text[] not null default '{}',  -- Array of practice areas
  year_called       integer,  -- Year called to the bar
  status            text not null default 'active' check (status in ('active','suspended','retired')),
  region            text not null,
  district          text,
  bio               text,
  photo_url         text,
  linkedin_url      text,
  firm_id           uuid,  -- Reference to law firm if applicable
  is_verified       boolean not null default false,
  is_international  boolean not null default false,  -- For Ghanaians practicing abroad
  country           text,  -- For international lawyers
  specializations   text[] default '{}',
  languages         text[] default '{}',
  education         jsonb,  -- [{degree, institution, year}]
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index lawyers_region_idx on public.lawyers (region);
create index lawyers_status_idx on public.lawyers (status);
create index lawyers_practice_areas_idx on public.lawyers using gin (practice_areas);
create index lawyers_user_idx on public.lawyers (user_id);
create index lawyers_firm_idx on public.lawyers (firm_id);

-- Judges Registry (All judges in Ghana)
create table public.judges (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.profiles (id),
  full_name         text not null,
  title             text not null default 'Justice',  -- His/Her Lordship, Justice, etc.
  court_id          uuid references public.courts (id),  -- Current assignment
  court_type        text not null check (court_type in ('District Court','Circuit Court','High Court','Court of Appeal','Supreme Court')),
  region            text not null,
  status            text not null default 'active' check (status in ('active','retired')),
  appointment_date  date,
  bio               text,
  photo_url         text,
  specializations   text[] default '{}',  -- Commercial, Family, Criminal, etc.
  education         jsonb,
  previous_courts   jsonb,  -- [{court_name, from, to}]
  notable_cases     jsonb,  -- [{case_name, year, summary}]
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index judges_court_idx on public.judges (court_id);
create index judges_court_type_idx on public.judges (court_type);
create index judges_region_idx on public.judges (region);
create index judges_status_idx on public.judges (status);

-- Law Firms Registry (Firms in Ghana and Ghanaian-owned abroad)
create table public.law_firms (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  registration_number text unique,
  email             text,
  phone             text,
  website           text,
  address           text not null,
  region            text,  -- null for international firms
  country           text not null default 'Ghana',
  is_international  boolean not null default false,
  practice_areas    text[] not null default '{}',
  founding_year     integer,
  partner_count     integer,
  associate_count   integer,
  description       text,
  logo_url          text,
  linkedin_url      text,
  is_verified       boolean not null default false,
  status            text not null default 'active' check (status in ('active','inactive')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index law_firms_region_idx on public.law_firms (region);
create index law_firms_country_idx on public.law_firms (country);
create index law_firms_practice_areas_idx on public.law_firms using gin (practice_areas);
create index law_firms_status_idx on public.law_firms (status);

-- Add foreign key constraint to lawyers table
alter table public.lawyers
  add constraint lawyers_firm_fk foreign key (firm_id) references public.law_firms (id);

-- Arbitrators Registry
create table public.arbitrators (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.profiles (id),
  full_name         text not null,
  email             text,
  phone             text,
  region            text,
  country           text not null default 'Ghana',
  practice_areas    text[] not null default '{}',
  years_experience  integer,
  certifications    text[] default '{}',
  bio               text,
  photo_url         text,
  hourly_rate       numeric(10,2),
  currency          text default 'GHS',
  is_verified       boolean not null default false,
  status            text not null default 'active' check (status in ('active','inactive')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index arbitrators_region_idx on public.arbitrators (region);
create index arbitrators_practice_areas_idx on public.arbitrators using gin (practice_areas);

-- Mediators Registry
create table public.mediators (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.profiles (id),
  full_name         text not null,
  email             text,
  phone             text,
  region            text,
  country           text not null default 'Ghana',
  specializations   text[] not null default '{}',
  years_experience  integer,
  certifications    text[] default '{}',
  bio               text,
  photo_url         text,
  hourly_rate       numeric(10,2),
  currency          text default 'GHS',
  is_verified       boolean not null default false,
  status            text not null default 'active' check (status in ('active','inactive')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index mediators_region_idx on public.mediators (region);
create index mediators_specializations_idx on public.mediators using gin (specializations);

-- Add updated_at triggers
create trigger lawyers_touch before update on public.lawyers
  for each row execute function public.touch_updated_at();

create trigger judges_touch before update on public.judges
  for each row execute function public.touch_updated_at();

create trigger law_firms_touch before update on public.law_firms
  for each row execute function public.touch_updated_at();

create trigger arbitrators_touch before update on public.arbitrators
  for each row execute function public.touch_updated_at();

create trigger mediators_touch before update on public.mediators
  for each row execute function public.touch_updated_at();

-- Comments
comment on table public.lawyers is 'Complete registry of all lawyers in Ghana and Ghanaian lawyers abroad';
comment on table public.judges is 'Complete registry of all judges in Ghana with court assignments';
comment on table public.law_firms is 'Registry of law firms in Ghana and Ghanaian-owned firms abroad';
comment on table public.arbitrators is 'Registry of certified arbitrators';
comment on table public.mediators is 'Registry of certified mediators';

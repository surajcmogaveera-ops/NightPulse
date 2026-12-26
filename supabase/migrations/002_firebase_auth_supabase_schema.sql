-- NightPulse PostgreSQL Schema for Supabase + Firebase Authentication
-- Paste and run this file in your Supabase SQL Editor (Project -> SQL Editor -> New query).
-- IMPORTANT: If you previously ran 001_nightpulse_schema.sql (which used UUID auth.users keys),
-- drop those empty tables first so text Firebase UIDs can be created cleanly:
--
--   drop table if exists
--     public.audit_logs,
--     public.saved_places,
--     public.emergency_events,
--     public.infrastructure_issues,
--     public.community_reports,
--     public.vehicle_verifications,
--     public.journeys,
--     public.trusted_contacts,
--     public.private_settings,
--     public.profiles
--   cascade;
--
-- Security Model:
-- Row Level Security (RLS) is ENABLED on every table with NO public/anon policies (default deny).
-- Authenticated requests are verified by the Express backend using Firebase Admin ID token
-- verification (`verifyIdToken`), then executed via server-side SUPABASE_SERVICE_ROLE_KEY with
-- strict owner_id / author_id / RBAC enforcement.

-- 1. User Profiles & Role-Based Access Control (Firebase UID primary key)
create table if not exists public.profiles (
  id text primary key,
  display_name text not null default 'NightPulse User',
  email text not null,
  photo_url text not null default '',
  role text not null default 'traveller'
    check (role in ('traveller', 'trusted_contact', 'moderator', 'campus_security', 'civic_authority', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- 2. Private User Settings
create table if not exists public.private_settings (
  owner_id text primary key references public.profiles(id) on delete cascade,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'kn')),
  location_sharing_enabled boolean not null default true,
  ai_personalization_enabled boolean not null default true,
  accessibility_needs text not null default '',
  emergency_message text not null default 'I am requesting a quick safety check-in on my current NightPulse route.',
  phone text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.private_settings enable row level security;

-- 3. Trusted Contacts
create table if not exists public.trusted_contacts (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  name text not null,
  email text not null default '',
  phone text not null default '',
  relationship text not null default '',
  priority text not null default 'primary' check (priority in ('primary', 'secondary', 'campus')),
  share_journey boolean not null default true,
  emergency_alert boolean not null default true,
  status text not null default 'active' check (status in ('active', 'pending', 'paused')),
  availability_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_trusted_contacts_owner on public.trusted_contacts(owner_id);
alter table public.trusted_contacts enable row level security;

-- 4. Journey Guardian Sessions
create table if not exists public.journeys (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  origin_label text not null,
  destination_label text not null,
  travel_mode text not null,
  selected_route_label text not null,
  intelligence_score integer not null check (intelligence_score between 0 and 100),
  confidence_level text not null,
  status text not null,
  expected_arrival text not null,
  milestones jsonb not null default '[]'::jsonb,
  share_link_token text,
  share_link_expires_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_journeys_owner_created on public.journeys(owner_id, created_at desc);
alter table public.journeys enable row level security;

-- 5. Pre-Boarding Vehicle Verifications
create table if not exists public.vehicle_verifications (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  registration_number text not null,
  category text not null,
  provider text not null default '',
  driver_name text not null default '',
  pickup_location text not null default '',
  expected_destination text not null default '',
  ocr_extracted_text text,
  comparison_status text not null,
  mismatch_notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_vehicle_verifications_owner on public.vehicle_verifications(owner_id, created_at desc);
alter table public.vehicle_verifications enable row level security;

-- 6. Community Reports
create table if not exists public.community_reports (
  id text primary key,
  author_id text not null references public.profiles(id) on delete cascade,
  anonymous boolean not null default false,
  category text not null,
  title text not null,
  description text not null,
  location_label text not null,
  lat double precision not null,
  lng double precision not null,
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  status text not null default 'submitted',
  corroboration_count integer not null default 1,
  ai_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_community_reports_status_created on public.community_reports(status, created_at desc);
alter table public.community_reports enable row level security;

-- 7. Civic Infrastructure Issues
create table if not exists public.infrastructure_issues (
  id text primary key,
  title text not null,
  area text not null,
  category text not null,
  severity text not null,
  priority_score integer not null,
  status text not null,
  department text not null,
  report_count integer not null default 1,
  resolution_notes text,
  created_by text not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_infrastructure_issues_priority on public.infrastructure_issues(priority_score desc);
alter table public.infrastructure_issues enable row level security;

-- 8. Emergency Events
create table if not exists public.emergency_events (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  status text not null,
  last_known_label text not null,
  delivery_channel text not null,
  delivery_summary text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_emergency_events_owner on public.emergency_events(owner_id, created_at desc);
alter table public.emergency_events enable row level security;

-- 9. Saved Places
create table if not exists public.saved_places (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  label text not null,
  address text not null,
  lat double precision not null,
  lng double precision not null,
  category text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_saved_places_owner on public.saved_places(owner_id);
alter table public.saved_places enable row level security;

-- 10. Audit Logs
create table if not exists public.audit_logs (
  id text primary key,
  actor_id text references public.profiles(id) on delete set null,
  actor_role text not null,
  action text not null,
  target text not null,
  outcome text not null check (outcome in ('allowed', 'blocked')),
  created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;

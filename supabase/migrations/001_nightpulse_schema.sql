-- NightPulse PostgreSQL Schema for Supabase
-- Run this migration in your Supabase SQL Editor or via `supabase db push`.

-- 1. User Profiles & Role-Based Access Control
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'NightPulse User',
  email text not null,
  photo_url text not null default '',
  role text not null default 'traveller'
    check (role in ('traveller', 'trusted_contact', 'moderator', 'campus_security', 'civic_authority', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('moderator', 'campus_security', 'civic_authority', 'admin')
  );
$$;

drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  with check (
    auth.uid() = id
    and (
      role = 'traveller'
      or (role = 'admin' and lower(coalesce(auth.jwt() ->> 'email', '')) = 'chandrachandan16@gmail.com')
    )
  );

drop policy if exists "profiles_update_self_no_escalation" on public.profiles;
create policy "profiles_update_self_no_escalation"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      auth.uid() = id
      and role = (select p.role from public.profiles p where p.id = auth.uid())
    )
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, email, photo_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, 'User'), '@', 1)),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', ''),
    case
      when lower(coalesce(new.email, '')) = 'chandrachandan16@gmail.com' then 'admin'
      else 'traveller'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Private User Settings
create table if not exists public.private_settings (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'kn')),
  location_sharing_enabled boolean not null default true,
  ai_personalization_enabled boolean not null default true,
  accessibility_needs text not null default '',
  emergency_message text not null default 'I am requesting a quick safety check-in on my current NightPulse route.',
  phone text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.private_settings enable row level security;

drop policy if exists "private_settings_owner_all" on public.private_settings;
create policy "private_settings_owner_all"
  on public.private_settings for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- 3. Trusted Contacts
create table if not exists public.trusted_contacts (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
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

drop policy if exists "trusted_contacts_owner_all" on public.trusted_contacts;
create policy "trusted_contacts_owner_all"
  on public.trusted_contacts for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- 4. Journey Guardian Sessions
create table if not exists public.journeys (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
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

drop policy if exists "journeys_owner_all" on public.journeys;
create policy "journeys_owner_all"
  on public.journeys for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- 5. Pre-Boarding Vehicle Verifications
create table if not exists public.vehicle_verifications (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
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

drop policy if exists "vehicle_verifications_owner_select" on public.vehicle_verifications;
create policy "vehicle_verifications_owner_select"
  on public.vehicle_verifications for select
  using (auth.uid() = owner_id);

drop policy if exists "vehicle_verifications_owner_insert" on public.vehicle_verifications;
create policy "vehicle_verifications_owner_insert"
  on public.vehicle_verifications for insert
  with check (auth.uid() = owner_id);

drop policy if exists "vehicle_verifications_owner_delete" on public.vehicle_verifications;
create policy "vehicle_verifications_owner_delete"
  on public.vehicle_verifications for delete
  using (auth.uid() = owner_id);

-- 6. Community Reports
create table if not exists public.community_reports (
  id text primary key,
  author_id uuid not null references auth.users(id) on delete cascade,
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

drop policy if exists "community_reports_read" on public.community_reports;
create policy "community_reports_read"
  on public.community_reports for select
  using (
    auth.role() = 'authenticated'
    and (status <> 'rejected' or auth.uid() = author_id or public.is_staff())
  );

drop policy if exists "community_reports_insert" on public.community_reports;
create policy "community_reports_insert"
  on public.community_reports for insert
  with check (auth.uid() = author_id);

drop policy if exists "community_reports_update" on public.community_reports;
create policy "community_reports_update"
  on public.community_reports for update
  using (auth.uid() = author_id or public.is_staff())
  with check (auth.uid() = author_id or public.is_staff());

drop policy if exists "community_reports_delete" on public.community_reports;
create policy "community_reports_delete"
  on public.community_reports for delete
  using (auth.uid() = author_id or public.is_admin());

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
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_infrastructure_issues_priority on public.infrastructure_issues(priority_score desc);
alter table public.infrastructure_issues enable row level security;

drop policy if exists "infrastructure_issues_read" on public.infrastructure_issues;
create policy "infrastructure_issues_read"
  on public.infrastructure_issues for select
  using (auth.role() = 'authenticated');

drop policy if exists "infrastructure_issues_staff_insert" on public.infrastructure_issues;
create policy "infrastructure_issues_staff_insert"
  on public.infrastructure_issues for insert
  with check (public.is_staff() and auth.uid() = created_by);

drop policy if exists "infrastructure_issues_staff_update" on public.infrastructure_issues;
create policy "infrastructure_issues_staff_update"
  on public.infrastructure_issues for update
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "infrastructure_issues_admin_delete" on public.infrastructure_issues;
create policy "infrastructure_issues_admin_delete"
  on public.infrastructure_issues for delete
  using (public.is_admin());

-- 8. Emergency Events
create table if not exists public.emergency_events (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  status text not null,
  last_known_label text not null,
  delivery_channel text not null,
  delivery_summary text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_emergency_events_owner on public.emergency_events(owner_id, created_at desc);
alter table public.emergency_events enable row level security;

drop policy if exists "emergency_events_owner_all" on public.emergency_events;
create policy "emergency_events_owner_all"
  on public.emergency_events for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- 9. Saved Places
create table if not exists public.saved_places (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  address text not null,
  lat double precision not null,
  lng double precision not null,
  category text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_places_owner on public.saved_places(owner_id);
alter table public.saved_places enable row level security;

drop policy if exists "saved_places_owner_all" on public.saved_places;
create policy "saved_places_owner_all"
  on public.saved_places for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- 10. Audit Logs
create table if not exists public.audit_logs (
  id text primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text not null,
  action text not null,
  target text not null,
  outcome text not null check (outcome in ('allowed', 'blocked')),
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;

drop policy if exists "audit_logs_read_own_or_admin" on public.audit_logs;
create policy "audit_logs_read_own_or_admin"
  on public.audit_logs for select
  using (auth.uid() = actor_id or public.is_admin());

drop policy if exists "audit_logs_insert_self" on public.audit_logs;
create policy "audit_logs_insert_self"
  on public.audit_logs for insert
  with check (auth.uid() = actor_id);

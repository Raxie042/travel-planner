-- Travel Planner Supabase schema
-- Run in Supabase SQL editor
-- Architecture: Phase-Safe, Event-Driven, AI-Authority Model

-- Extensions
create extension if not exists "uuid-ossp";

-- ============================================================================
-- IMMUTABLE FACTS TABLES (never update these)
-- ============================================================================

-- Events table: The spine of the entire system
create table if not exists public.events (
  id uuid primary key default uuid_generate_v4(),
  type text not null,
  source text not null, -- 'api', 'ai', 'cron', 'user'
  user_id uuid references auth.users(id) on delete set null,
  payload jsonb not null,
  created_at timestamptz default now(),
  indexed_at timestamptz
);

-- Create index for event queries
create index if not exists idx_events_type on public.events(type);
create index if not exists idx_events_user on public.events(user_id);
create index if not exists idx_events_created on public.events(created_at desc);
create index if not exists idx_events_source on public.events(source);

-- Versioned AI outputs: Track all AI decisions and confidence
create table if not exists public.ai_outputs (
  id uuid primary key default uuid_generate_v4(),
  event_id uuid references public.events(id) on delete cascade,
  ai_type text not null, -- 'intent_parser', 'preference_merger', 'recommendation', etc.
  ai_version text not null,
  input_hash text, -- for deduplication
  output_json jsonb not null,
  confidence numeric(3,2),
  latency_ms integer,
  created_at timestamptz default now()
);

create index if not exists idx_ai_outputs_type on public.ai_outputs(ai_type);
create index if not exists idx_ai_outputs_event on public.ai_outputs(event_id);

-- ============================================================================
-- PHASE 1 TABLES (ACTIVE)
-- ============================================================================

-- Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  bio text,
  location text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Trip requests: User's raw intent
create table if not exists public.trip_requests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  raw_text text not null,
  normalized_intent jsonb, -- Structured after intent parsing
  trip_id uuid references public.trips(id) on delete set null, -- Links to created trip
  created_at timestamptz default now()
);

create index if not exists idx_trip_requests_user on public.trip_requests(user_id);
create index if not exists idx_trip_requests_created on public.trip_requests(created_at desc);

-- Trips table
create table if not exists public.trips (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  description text,
  destination text,
  start_date date,
  end_date date,
  travelers integer default 1,
  budget numeric(12,2) default 0,
  status text default 'planning', -- 'planning', 'confirmed', 'completed'
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_trips_user on public.trips(user_id);
create index if not exists idx_trips_status on public.trips(status);

-- Travel DNA: User preferences that improve over time
create table if not exists public.travel_dna (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}',
  confidence_score numeric(3,2) default 0,
  interaction_count integer default 0,
  updated_at timestamptz default now()
);

-- Phase 1 recommendations: Aggregated listings from external platforms
create table if not exists public.recommendations_phase1 (
  id uuid primary key default uuid_generate_v4(),
  trip_request_id uuid references public.trip_requests(id) on delete cascade,
  ranked_list jsonb not null, -- Array of candidates with scores
  explanation text,
  ai_version text,
  created_at timestamptz default now()
);

create index if not exists idx_recommendations_trip on public.recommendations_phase1(trip_request_id);

-- Alerts: All notification history
create table if not exists public.alerts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null, -- 'price_drop', 'availability', 'weather', etc.
  payload jsonb not null,
  delivery_channel text, -- 'push', 'email', 'sms'
  sent_at timestamptz default now(),
  opened_at timestamptz
);

create index if not exists idx_alerts_user on public.alerts(user_id);
create index if not exists idx_alerts_type on public.alerts(type);

-- Notification settings
create table if not exists public.notification_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  push_enabled boolean default true,
  email_enabled boolean default true,
  sms_enabled boolean default false,
  price_alerts boolean default true,
  booking_reminders boolean default true,
  trip_updates boolean default true,
  recommendations boolean default true,
  marketing boolean default false,
  quiet_hours_enabled boolean default false,
  quiet_start text default '22:00',
  quiet_end text default '08:00',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Group trips
create table if not exists public.group_trips (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);

-- Ensure columns exist for re-runs against older schemas
alter table public.group_trips
  add column if not exists trip_id uuid references public.trips(id) on delete cascade;

alter table public.group_trips
  add column if not exists created_by uuid references auth.users(id) on delete cascade;

create table if not exists public.group_trip_members (
  id uuid primary key default uuid_generate_v4(),
  group_trip_id uuid not null references public.group_trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text default 'invited', -- 'invited', 'accepted', 'declined'
  created_at timestamptz default now(),
  unique(group_trip_id, user_id)
);

-- ============================================================================
-- PHASE 2 TABLES (EXIST BUT DORMANT)
-- ============================================================================

-- Verified properties for niche specialization
create table if not exists public.verified_properties_phase2 (
  id uuid primary key default uuid_generate_v4(),
  external_id text,
  name text,
  description text,
  verification_level text, -- 'unverified', 'basic', 'premium', 'exclusive'
  niche_type text, -- 'extended_stay', 'accessibility', 'remote_work'
  metadata jsonb default '{}',
  host_id uuid references auth.users(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_verified_properties_niche on public.verified_properties_phase2(niche_type);
create index if not exists idx_verified_properties_level on public.verified_properties_phase2(verification_level);

-- ============================================================================
-- PHASE 3 TABLES (DORMANT)
-- ============================================================================

-- Bookings (only activated when DIRECT_BOOKING enabled)
create table if not exists public.bookings_phase3 (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_id uuid references public.trips(id) on delete set null,
  property_id uuid references public.verified_properties_phase2(id) on delete set null,
  status text default 'pending', -- 'pending', 'confirmed', 'completed', 'cancelled'
  total_amount numeric(12,2),
  currency text default 'USD',
  stripe_payment_intent_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_bookings_user on public.bookings_phase3(user_id);
create index if not exists idx_bookings_status on public.bookings_phase3(status);

-- Payment records
create table if not exists public.payments (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid references public.bookings_phase3(id) on delete cascade,
  stripe_id text,
  amount numeric(12,2),
  currency text default 'USD',
  status text default 'pending',
  created_at timestamptz default now()
);

-- Host profiles (Phase 3)
create table if not exists public.host_profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text,
  verified boolean default false,
  verification_level text,
  response_rate numeric(3,2),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================================
-- LEGACY TABLES (For backward compatibility)
-- ============================================================================

-- Bookings table (used by legacy BookingService)
create table if not exists public.bookings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  trip_id uuid references public.trips(id) on delete set null,
  provider text,
  reference text,
  status text default 'pending',
  amount numeric(12,2) default 0,
  currency text default 'USD',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Updated-at trigger function
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Function to emit event (helper)
create or replace function public.emit_event(
  event_type text,
  event_source text,
  event_payload jsonb,
  event_user_id uuid default null
)
returns uuid as $$
declare
  event_id uuid;
begin
  insert into public.events (type, source, payload, user_id)
  values (event_type, event_source, event_payload, event_user_id)
  returning id into event_id;
  return event_id;
end;
$$ language plpgsql;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_trips_updated_at on public.trips;
create trigger set_trips_updated_at
before update on public.trips
for each row execute function public.set_updated_at();

drop trigger if exists set_notification_settings_updated_at on public.notification_settings;
create trigger set_notification_settings_updated_at
before update on public.notification_settings
for each row execute function public.set_updated_at();

drop trigger if exists set_bookings_updated_at on public.bookings;
create trigger set_bookings_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

drop trigger if exists set_travel_dna_updated_at on public.travel_dna;
create trigger set_travel_dna_updated_at
before update on public.travel_dna
for each row execute function public.set_updated_at();

drop trigger if exists set_verified_properties_updated_at on public.verified_properties_phase2;
create trigger set_verified_properties_updated_at
before update on public.verified_properties_phase2
for each row execute function public.set_updated_at();

drop trigger if exists set_bookings_phase3_updated_at on public.bookings_phase3;
create trigger set_bookings_phase3_updated_at
before update on public.bookings_phase3
for each row execute function public.set_updated_at();

drop trigger if exists set_host_profiles_updated_at on public.host_profiles;
create trigger set_host_profiles_updated_at
before update on public.host_profiles
for each row execute function public.set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_requests enable row level security;
alter table public.travel_dna enable row level security;
alter table public.recommendations_phase1 enable row level security;
alter table public.alerts enable row level security;
alter table public.notification_settings enable row level security;
alter table public.group_trips enable row level security;
alter table public.group_trip_members enable row level security;
alter table public.verified_properties_phase2 enable row level security;
alter table public.bookings_phase3 enable row level security;
alter table public.payments enable row level security;
alter table public.host_profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.events enable row level security;
alter table public.ai_outputs enable row level security;

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Events: Users can view their own events
drop policy if exists "Users can view own events" on public.events;
create policy "Users can view own events" on public.events
  for select using (auth.uid() = user_id or user_id is null);

-- AI Outputs: Users can view AI outputs for their events
drop policy if exists "Users can view own AI outputs" on public.ai_outputs;
create policy "Users can view own AI outputs" on public.ai_outputs
  for select using (
    exists(select 1 from public.events e where e.id = event_id and e.user_id = auth.uid())
  );

-- Profiles
drop policy if exists "Profiles are viewable by owner" on public.profiles;
create policy "Profiles are viewable by owner" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Profiles are updatable by owner" on public.profiles;
create policy "Profiles are updatable by owner" on public.profiles
  for update using (auth.uid() = id);

drop policy if exists "Profiles are insertable by owner" on public.profiles;
create policy "Profiles are insertable by owner" on public.profiles
  for insert with check (auth.uid() = id);

-- Trip Requests
drop policy if exists "Trip requests viewable by owner" on public.trip_requests;
create policy "Trip requests viewable by owner" on public.trip_requests
  for select using (auth.uid() = user_id);

drop policy if exists "Trip requests insertable by owner" on public.trip_requests;
create policy "Trip requests insertable by owner" on public.trip_requests
  for insert with check (auth.uid() = user_id);

-- Trips
drop policy if exists "Trips are viewable by owner" on public.trips;
create policy "Trips are viewable by owner" on public.trips
  for select using (auth.uid() = user_id);

drop policy if exists "Trips are insertable by owner" on public.trips;
create policy "Trips are insertable by owner" on public.trips
  for insert with check (auth.uid() = user_id);

drop policy if exists "Trips are updatable by owner" on public.trips;
create policy "Trips are updatable by owner" on public.trips
  for update using (auth.uid() = user_id);

drop policy if exists "Trips are deletable by owner" on public.trips;
create policy "Trips are deletable by owner" on public.trips
  for delete using (auth.uid() = user_id);

-- Travel DNA
drop policy if exists "Travel DNA viewable by owner" on public.travel_dna;
create policy "Travel DNA viewable by owner" on public.travel_dna
  for select using (auth.uid() = user_id);

drop policy if exists "Travel DNA upsert by owner" on public.travel_dna;
create policy "Travel DNA upsert by owner" on public.travel_dna
  for insert with check (auth.uid() = user_id);

drop policy if exists "Travel DNA update by owner" on public.travel_dna;
create policy "Travel DNA update by owner" on public.travel_dna
  for update using (auth.uid() = user_id);

-- Recommendations
drop policy if exists "Recommendations viewable by trip owner" on public.recommendations_phase1;
create policy "Recommendations viewable by trip owner" on public.recommendations_phase1
  for select using (
    exists(select 1 from public.trip_requests tr where tr.id = trip_request_id and tr.user_id = auth.uid())
  );

-- Alerts
drop policy if exists "Alerts viewable by owner" on public.alerts;
create policy "Alerts viewable by owner" on public.alerts
  for select using (auth.uid() = user_id);

-- Notification settings
drop policy if exists "Notification settings viewable by owner" on public.notification_settings;
create policy "Notification settings viewable by owner" on public.notification_settings
  for select using (auth.uid() = user_id);

drop policy if exists "Notification settings upsert by owner" on public.notification_settings;
create policy "Notification settings upsert by owner" on public.notification_settings
  for insert with check (auth.uid() = user_id);

drop policy if exists "Notification settings update by owner" on public.notification_settings;
create policy "Notification settings update by owner" on public.notification_settings
  for update using (auth.uid() = user_id);

-- Group trips
drop policy if exists "Group trips viewable by members" on public.group_trips;
create policy "Group trips viewable by members" on public.group_trips
  for select using (
    auth.uid() = "group_trips"."created_by" or 
    exists(select 1 from public.group_trip_members where group_trip_id = "group_trips".id and user_id = auth.uid())
  );

drop policy if exists "Group trips insertable by owner" on public.group_trips;
create policy "Group trips insertable by owner" on public.group_trips
  for insert with check (auth.uid() = "group_trips"."created_by");

-- Group trip members
drop policy if exists "Group trip members viewable by members" on public.group_trip_members;
create policy "Group trip members viewable by members" on public.group_trip_members
  for select using (
    user_id = auth.uid() or
    exists(select 1 from public.group_trips gt where gt.id = group_trip_id and gt.created_by = auth.uid())
  );

-- Bookings Phase 3
drop policy if exists "Bookings Phase 3 viewable by owner" on public.bookings_phase3;
create policy "Bookings Phase 3 viewable by owner" on public.bookings_phase3
  for select using (auth.uid() = user_id);

drop policy if exists "Bookings Phase 3 insertable by owner" on public.bookings_phase3;
create policy "Bookings Phase 3 insertable by owner" on public.bookings_phase3
  for insert with check (auth.uid() = user_id);

drop policy if exists "Bookings Phase 3 updatable by owner" on public.bookings_phase3;
create policy "Bookings Phase 3 updatable by owner" on public.bookings_phase3
  for update using (auth.uid() = user_id);

-- Host profiles
drop policy if exists "Host profiles viewable publicly" on public.host_profiles;
create policy "Host profiles viewable publicly" on public.host_profiles
  for select using (true);

drop policy if exists "Host profiles updatable by owner" on public.host_profiles;
create policy "Host profiles updatable by owner" on public.host_profiles
  for update using (auth.uid() = user_id);

-- Legacy bookings
drop policy if exists "Bookings viewable by owner" on public.bookings;
create policy "Bookings viewable by owner" on public.bookings
  for select using (auth.uid() = user_id);

drop policy if exists "Bookings insertable by owner" on public.bookings;
create policy "Bookings insertable by owner" on public.bookings
  for insert with check (auth.uid() = user_id);

drop policy if exists "Bookings updatable by owner" on public.bookings;
create policy "Bookings updatable by owner" on public.bookings
  for update using (auth.uid() = user_id);

-- ============================================================================
-- PROFILE AUTO-CREATE ON SIGNUP
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  
  insert into public.notification_settings (user_id)
  values (new.id);
  
  insert into public.travel_dna (user_id, preferences)
  values (new.id, '{"initialized": true}'::jsonb);
  
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();


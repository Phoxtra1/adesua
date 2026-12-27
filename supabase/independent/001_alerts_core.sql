-- Independent Adesua Alerts backend: minimal core schema.
-- Apply only to the new independent Supabase project after its project ref
-- and permissions have been verified. This is intentionally outside the
-- legacy supabase/migrations directory so old education-platform migrations
-- are not accidentally replayed into the new database.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.monitoring_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null,
  country_code text not null,
  admin_area text,
  locality text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  operation_types text[] not null default '{}',
  enabled_hazards text[] not null default array[
    'heavy_rain','strong_wind','hail','storm','heat','cold','humidity_disease',
    'dust','pollen','aquaculture_temperature','water_quality'
  ]::text[],
  minimum_severity text not null default 'warning'
    check (minimum_severity in ('information','warning','severe')),
  lead_time_days smallint not null default 3 check (lead_time_days between 1 and 7),
  notification_channels text[] not null default array['in_app']::text[],
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint monitoring_locations_operation_types_check check (
    operation_types <@ array['crop','livestock','aquaculture','farm_operations']::text[]
  ),
  constraint monitoring_locations_hazards_check check (
    enabled_hazards <@ array[
      'heavy_rain','strong_wind','hail','storm','tornado','cyclone','heat','cold',
      'humidity_disease','dust','pollen','aquaculture_temperature','water_quality','other'
    ]::text[]
  ),
  constraint monitoring_locations_channels_check check (
    notification_channels <@ array['in_app','web_push','email']::text[]
  )
);

create index if not exists monitoring_locations_user_active_idx
  on public.monitoring_locations(user_id, is_active);

create table if not exists public.alert_events (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.monitoring_locations(id) on delete cascade,
  hazard_type text not null check (hazard_type in (
    'heavy_rain','strong_wind','hail','storm','tornado','cyclone','heat','cold',
    'humidity_disease','dust','pollen','aquaculture_temperature','water_quality','other'
  )),
  severity text not null check (severity in ('information','warning','severe')),
  forecast_window text not null check (forecast_window in ('short_term','mid_term')),
  starts_at timestamptz,
  ends_at timestamptz,
  title text not null,
  message text not null,
  recommendations jsonb not null default '[]'::jsonb,
  source text not null,
  source_event_id text,
  dedupe_key text not null unique,
  generated_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists alert_events_location_active_idx
  on public.alert_events(location_id, expires_at desc);

create table if not exists public.alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.alert_events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  channel text not null check (channel in ('in_app','web_push','email')),
  status text not null default 'pending'
    check (status in ('pending','sent','failed','skipped')),
  sent_at timestamptz,
  last_error_code text,
  created_at timestamptz not null default now(),
  unique (alert_id, user_id, channel)
);

create index if not exists alert_deliveries_user_created_idx
  on public.alert_deliveries(user_id, created_at desc);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_secret text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index if not exists push_subscriptions_user_idx
  on public.push_subscriptions(user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists monitoring_locations_set_updated_at on public.monitoring_locations;
create trigger monitoring_locations_set_updated_at
before update on public.monitoring_locations
for each row execute function public.set_updated_at();

create or replace function public.handle_new_alerts_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data->>'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_alerts on auth.users;
create trigger on_auth_user_created_alerts
after insert on auth.users
for each row execute function public.handle_new_alerts_user();

alter table public.profiles enable row level security;
alter table public.monitoring_locations enable row level security;
alter table public.alert_events enable row level security;
alter table public.alert_deliveries enable row level security;
alter table public.push_subscriptions enable row level security;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.monitoring_locations to authenticated;
grant select on public.alert_events to authenticated;
grant select on public.alert_deliveries to authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists monitoring_locations_select_own on public.monitoring_locations;
create policy monitoring_locations_select_own on public.monitoring_locations
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists monitoring_locations_insert_own on public.monitoring_locations;
create policy monitoring_locations_insert_own on public.monitoring_locations
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists monitoring_locations_update_own on public.monitoring_locations;
create policy monitoring_locations_update_own on public.monitoring_locations
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists monitoring_locations_delete_own on public.monitoring_locations;
create policy monitoring_locations_delete_own on public.monitoring_locations
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists alert_events_select_own_locations on public.alert_events;
create policy alert_events_select_own_locations on public.alert_events
  for select to authenticated using (
    exists (
      select 1 from public.monitoring_locations ml
      where ml.id = alert_events.location_id
        and ml.user_id = (select auth.uid())
    )
  );

drop policy if exists alert_deliveries_select_own on public.alert_deliveries;
create policy alert_deliveries_select_own on public.alert_deliveries
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists push_subscriptions_select_own on public.push_subscriptions;
create policy push_subscriptions_select_own on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists push_subscriptions_insert_own on public.push_subscriptions;
create policy push_subscriptions_insert_own on public.push_subscriptions
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists push_subscriptions_update_own on public.push_subscriptions;
create policy push_subscriptions_update_own on public.push_subscriptions
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists push_subscriptions_delete_own on public.push_subscriptions;
create policy push_subscriptions_delete_own on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

-- Service-role Edge Functions write alert_events and alert_deliveries. No
-- weather provider payloads, forecast snapshots, AI prompts, or raw polling
-- records are stored in the database. Use dedupe_key and delivery uniqueness
-- to avoid duplicate alerts/notifications when scheduled jobs retry.

-- Friend Polling schema. Run once in the Supabase SQL Editor.

-- ============ profiles ============
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Readable by all signed-in users so voter names/avatars render on event pages.
create policy "profiles: read (authenticated)" on public.profiles
  for select to authenticated using (true);

-- ============ auto-create profile from Google metadata ============
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name',
             new.raw_user_meta_data->>'name',
             split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'avatar_url',
             new.raw_user_meta_data->>'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ events ============
-- Unguessable UUID id doubles as the share-link capability.
create table public.events (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title       text not null,
  description text,
  location    text,
  created_at  timestamptz not null default now()
);
alter table public.events enable row level security;

create policy "events: read (authenticated)" on public.events
  for select to authenticated using (true);
create policy "events: insert own" on public.events
  for insert to authenticated with check (creator_id = auth.uid());
create policy "events: update own" on public.events
  for update to authenticated using (creator_id = auth.uid());
create policy "events: delete own" on public.events
  for delete to authenticated using (creator_id = auth.uid());

-- ============ event_slots ============
-- created_by is always the event creator in v1; kept so v2 attendee-suggested
-- slots only need a policy change, not a migration.
create table public.event_slots (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events(id) on delete cascade,
  created_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  check (ends_at > starts_at)
);
alter table public.event_slots enable row level security;

create policy "slots: read (authenticated)" on public.event_slots
  for select to authenticated using (true);
create policy "slots: insert by event creator" on public.event_slots
  for insert to authenticated with check (
    exists (select 1 from public.events e
            where e.id = event_id and e.creator_id = auth.uid()));
create policy "slots: delete by event creator" on public.event_slots
  for delete to authenticated using (
    exists (select 1 from public.events e
            where e.id = event_id and e.creator_id = auth.uid()));

-- ============ slot_votes ============
-- Composite PK = one response per user per slot. Voting is an upsert;
-- clearing a response is a delete.
create type public.vote_response as enum ('yes', 'no', 'maybe');

create table public.slot_votes (
  slot_id    uuid not null references public.event_slots(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  response   public.vote_response not null,
  created_at timestamptz not null default now(),
  primary key (slot_id, user_id)
);
alter table public.slot_votes enable row level security;

create policy "votes: read (authenticated)" on public.slot_votes
  for select to authenticated using (true);
create policy "votes: insert own" on public.slot_votes
  for insert to authenticated with check (user_id = auth.uid());
create policy "votes: update own" on public.slot_votes
  for update to authenticated using (user_id = auth.uid());
create policy "votes: delete own" on public.slot_votes
  for delete to authenticated using (user_id = auth.uid());

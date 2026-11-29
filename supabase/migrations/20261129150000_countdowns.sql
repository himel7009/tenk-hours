-- Countdowns: a day to count down to (an exam, a thesis defence), with a
-- title, icon and colour. Only the day is stored; time left is worked out
-- on the device.
--
-- Same rules as the other tables: private to their owner through row level
-- security, soft deletes, updated_at set by trigger for sync, and live
-- updates through the realtime publication.
--
-- Apply this before deploying the app version that reads this table.

create table public.countdowns (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  icon text not null default '⏳' check (char_length(icon) between 1 and 16),
  color text not null default 'cobalt' check (
    color in ('cobalt', 'persimmon', 'moss', 'plum', 'teal', 'rose',
              'gold', 'indigo', 'olive', 'fuchsia', 'sky', 'cocoa')
    or color ~ '^#[0-9a-f]{6}$'
  ),
  day date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index countdowns_user_updated_idx on public.countdowns (user_id, updated_at);

create trigger countdowns_set_updated_at
  before insert or update on public.countdowns
  for each row execute function public.set_updated_at();

alter table public.countdowns enable row level security;

revoke all on public.countdowns from public, anon, authenticated;
grant select, insert, update on public.countdowns to authenticated;

create policy "Users read their own countdowns" on public.countdowns
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users add their own countdowns" on public.countdowns
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users change their own countdowns" on public.countdowns
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter publication supabase_realtime add table public.countdowns;

-- Three additions:
--   todos.focus_day   the day a to-do was picked to do first; null for none.
--                     It only means something on that day, so nothing has to
--                     be cleared at midnight.
--   skills.cue        when and where a tracker happens ("After breakfast, at
--                     my desk"); '' for none.
--   weekly_reviews    a short look back at one week, with a focus for the next.
--
-- weekly_reviews follows the other tables: private to its owner through row
-- level security, soft deletes, updated_at set by trigger for sync, and live
-- updates through the realtime publication. Its id is derived from the week
-- on the device, so it is the same for every account and the key includes
-- the owner.
--
-- Apply this before deploying the app version that reads these.

alter table public.todos add column focus_day date;

alter table public.skills
  add column cue text not null default '' check (char_length(cue) <= 120);

create table public.weekly_reviews (
  id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week date not null check (extract(isodow from week) = 1),
  went_well text not null default '' check (char_length(went_well) <= 1000),
  got_in_the_way text not null default '' check (char_length(got_in_the_way) <= 1000),
  next_focus text not null default '' check (char_length(next_focus) <= 140),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create index weekly_reviews_user_updated_idx on public.weekly_reviews (user_id, updated_at);

create trigger weekly_reviews_set_updated_at
  before insert or update on public.weekly_reviews
  for each row execute function public.set_updated_at();

alter table public.weekly_reviews enable row level security;

revoke all on public.weekly_reviews from public, anon, authenticated;
grant select, insert, update on public.weekly_reviews to authenticated;

create policy "Users read their own weekly reviews" on public.weekly_reviews
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users add their own weekly reviews" on public.weekly_reviews
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users change their own weekly reviews" on public.weekly_reviews
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter publication supabase_realtime add table public.weekly_reviews;

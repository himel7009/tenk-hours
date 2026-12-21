-- Mind maps: one idea in the middle (Travel) with branches growing out of
-- it (India, Germany) and branches of those (Mumbai, Berlin), as deep as
-- needed.
--
-- mind_maps is the centre of a map, with a title, icon and colour.
-- mind_map_nodes is one branch. parent_id null means it grows straight from
-- the centre; otherwise it names the branch it grows from, in the same map.
-- done marks a branch as visited or explored, and position orders siblings.
--
-- Same rules as every other table: private to their owner through row level
-- security, soft deletes, updated_at set by trigger for sync, and live
-- updates through the supabase_realtime publication. The composite foreign
-- keys stop a branch from pointing at another user's map or branch, or at a
-- branch of a different map.
--
-- Apply this before deploying the app version that reads these tables.

create table public.mind_maps (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  icon text not null default '🧭' check (char_length(icon) between 1 and 16),
  color text not null default 'cobalt' check (
    color in ('cobalt', 'persimmon', 'moss', 'plum', 'teal', 'rose',
              'gold', 'indigo', 'olive', 'fuchsia', 'sky', 'cocoa')
    or color ~ '^#[0-9a-f]{6}$'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, user_id)
);

create table public.mind_map_nodes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  map_id uuid not null,
  parent_id uuid,
  title text not null check (char_length(title) between 1 and 80),
  note text not null default '' check (char_length(note) <= 500),
  done boolean not null default false,
  position integer not null default 0 check (position between 0 and 1000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, map_id, user_id),
  foreign key (map_id, user_id) references public.mind_maps (id, user_id) on delete cascade,
  foreign key (parent_id, map_id, user_id)
    references public.mind_map_nodes (id, map_id, user_id) on delete cascade,
  check (parent_id is distinct from id)
);

create index mind_maps_user_updated_idx on public.mind_maps (user_id, updated_at);
create index mind_map_nodes_user_updated_idx on public.mind_map_nodes (user_id, updated_at);
create index mind_map_nodes_map_idx on public.mind_map_nodes (map_id, user_id);
create index mind_map_nodes_parent_idx on public.mind_map_nodes (parent_id, map_id, user_id);

create trigger mind_maps_set_updated_at
  before insert or update on public.mind_maps
  for each row execute function public.set_updated_at();

create trigger mind_map_nodes_set_updated_at
  before insert or update on public.mind_map_nodes
  for each row execute function public.set_updated_at();

alter table public.mind_maps enable row level security;
alter table public.mind_map_nodes enable row level security;

revoke all on public.mind_maps from public, anon, authenticated;
revoke all on public.mind_map_nodes from public, anon, authenticated;
grant select, insert, update on public.mind_maps to authenticated;
grant select, insert, update on public.mind_map_nodes to authenticated;

create policy "Users read their own mind maps" on public.mind_maps
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users add their own mind maps" on public.mind_maps
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users change their own mind maps" on public.mind_maps
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users read their own mind map branches" on public.mind_map_nodes
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users add their own mind map branches" on public.mind_map_nodes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users change their own mind map branches" on public.mind_map_nodes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter publication supabase_realtime add table public.mind_maps;
alter publication supabase_realtime add table public.mind_map_nodes;

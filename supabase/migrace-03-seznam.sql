-- Popitchy portál: soukromý seznam každého uživatele (úkoly, připomínky, nápady).
-- Spouští se jednou v Supabase (SQL Editor). Jde pustit opakovaně.
-- Seznam je opravdu soukromý: vidí ho jen jeho majitel, ani produkce ne, a nezapisuje se do společné historie.

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  note text not null default '' check (char_length(note) <= 2000),
  kind text not null default 'task' check (kind in ('task', 'remind', 'idea')),
  prio int not null default 1 check (prio between 0 and 2),
  done boolean not null default false,
  due date,
  sort double precision not null default 0,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists todos_user_idx on public.todos (user_id, sort);
alter table public.todos enable row level security;
revoke all on public.todos from anon, authenticated;
grant select, insert, update on public.todos to authenticated;
drop policy if exists todos_own_select on public.todos;
drop policy if exists todos_own_insert on public.todos;
drop policy if exists todos_own_update on public.todos;
drop policy if exists mfa_todos on public.todos;
create policy todos_own_select on public.todos for select to authenticated using (user_id = auth.uid());
create policy todos_own_insert on public.todos for insert to authenticated with check (user_id = auth.uid());
create policy todos_own_update on public.todos for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy mfa_todos on public.todos as restrictive for all to authenticated using (public.mfa_ok()) with check (public.mfa_ok());

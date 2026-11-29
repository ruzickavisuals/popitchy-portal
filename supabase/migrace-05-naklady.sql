-- pop!tchy portál: náklady zakázek (finance). Vidí a zapisuje je jen produkce.
-- Spouští se jednou v Supabase (SQL Editor). Jde pustit opakovaně.

create table if not exists public.costs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 120),
  amount int not null check (amount between 0 and 10000000),
  kind text not null default 'other' check (kind in ('crew', 'travel', 'gear', 'partner', 'other')),
  paid_on date,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists costs_event_idx on public.costs (event_id);
alter table public.costs enable row level security;
revoke all on public.costs from anon, authenticated;
grant select, insert, update on public.costs to authenticated;
drop policy if exists costs_select on public.costs;
drop policy if exists costs_insert on public.costs;
drop policy if exists costs_update on public.costs;
drop policy if exists mfa_costs on public.costs;
create policy costs_select on public.costs for select to authenticated using (public.is_admin());
create policy costs_insert on public.costs for insert to authenticated with check (public.is_admin());
create policy costs_update on public.costs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy mfa_costs on public.costs as restrictive for all to authenticated using (public.mfa_ok()) with check (public.mfa_ok());
drop trigger if exists audit_costs on public.costs;
create trigger audit_costs after insert or update or delete on public.costs for each row execute function public.write_audit();

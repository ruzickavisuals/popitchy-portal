-- pop!tchy portál: hodnocení od tříd, dokumenty zakázky a vyrovnání se společníkem.
-- Spouští se jednou v Supabase (SQL Editor). Jde pustit opakovaně.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  body text not null default '' check (char_length(body) <= 1500),
  author text not null default '' check (char_length(author) <= 80),
  publish boolean not null default false,
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
grant select, insert, update on public.reviews to authenticated;
drop policy if exists reviews_select on public.reviews;
drop policy if exists reviews_insert on public.reviews;
drop policy if exists reviews_update on public.reviews;
drop policy if exists mfa_reviews on public.reviews;
create policy reviews_select on public.reviews for select to authenticated using (public.is_admin() or user_id = auth.uid());
create policy reviews_insert on public.reviews for insert to authenticated with check (
  user_id = auth.uid() and public.my_kind(event_id) in ('committee', 'student')
  and exists (select 1 from public.events e where e.id = event_id and e.stage in ('done', 'closed')));
create policy reviews_update on public.reviews for update to authenticated using (user_id = auth.uid()) with check (
  user_id = auth.uid() and public.my_kind(event_id) in ('committee', 'student')
  and exists (select 1 from public.events e where e.id = event_id and e.stage in ('done', 'closed')));
create policy mfa_reviews on public.reviews as restrictive for all to authenticated using (public.mfa_ok()) with check (public.mfa_ok());
drop trigger if exists audit_reviews on public.reviews;
create trigger audit_reviews after insert or update or delete on public.reviews for each row execute function public.write_audit();

create table if not exists public.docs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  url text not null check (url ~ '^https://' and char_length(url) <= 600),
  audience text not null default 'class' check (audience in ('admin', 'class', 'crew', 'all')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists docs_event_idx on public.docs (event_id);
alter table public.docs enable row level security;
revoke all on public.docs from anon, authenticated;
grant select, insert, update on public.docs to authenticated;
drop policy if exists docs_select on public.docs;
drop policy if exists docs_insert on public.docs;
drop policy if exists docs_update on public.docs;
drop policy if exists mfa_docs on public.docs;
create policy docs_select on public.docs for select to authenticated using (
  public.is_admin() or (deleted_at is null and (
    (audience = 'all' and public.my_kind(event_id) is not null)
    or (audience = 'class' and public.my_kind(event_id) in ('committee', 'student'))
    or (audience = 'crew' and public.my_kind(event_id) in ('crew', 'partner')))));
create policy docs_insert on public.docs for insert to authenticated with check (public.is_admin());
create policy docs_update on public.docs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy mfa_docs on public.docs as restrictive for all to authenticated using (public.mfa_ok()) with check (public.mfa_ok());
drop trigger if exists audit_docs on public.docs;
create trigger audit_docs after insert or update or delete on public.docs for each row execute function public.write_audit();

-- Vyrovnání: na čí účet platba přišla a kdo náklad zaplatil (a = první, b = společník).
alter table public.payments add column if not exists payee text not null default 'a' check (payee in ('a', 'b'));
alter table public.costs add column if not exists paid_by text not null default 'a' check (paid_by in ('a', 'b'));

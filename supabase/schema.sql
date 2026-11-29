-- Popitchy portál: databáze, pravidla přístupu a historie změn.
-- Spouští se jednou v Supabase (SQL Editor → vložit celé → Run). Skript jde pustit i opakovaně.
--
-- Zásady zabezpečení:
--   1. Každá tabulka má zapnuté RLS. Co není výslovně povoleno, je zakázáno.
--   2. Nepřihlášený návštěvník nesmí číst ani zapisovat žádnou tabulku. Smí jen poslat poptávku
--      a zeptat se na obsazenost večera, obojí přes hlídané funkce.
--   3. Nikdo (ani produkce) nemůže z aplikace nic nenávratně smazat. Každá změna se zapisuje do historie.
--   4. Kódy tříd se ukládají jen jako otisk (hash), takže je z databáze nejde vyčíst.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Tabulky
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text not null default '',
  phone text not null default '',
  role text not null default 'none' check (role in ('admin', 'crew', 'partner', 'none')),
  skill text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.invites (
  email text primary key check (email = lower(email)),
  role text not null check (role in ('admin', 'crew', 'partner')),
  name text not null default '',
  skill text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  capacity int not null default 2 check (capacity between 1 and 5),
  hold_days int not null default 7 check (hold_days between 1 and 30),
  lead_days int not null default 14 check (lead_days between 0 and 120),
  delivery_days int not null default 14 check (delivery_days between 1 and 90)
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null check (char_length(title) between 1 and 80),
  school text not null default '' check (char_length(school) <= 120),
  venue text not null default '' check (char_length(venue) <= 120),
  date date,
  guests int not null default 0 check (guests between 0 and 5000),
  students int not null default 0 check (students between 0 and 500),
  stage text not null default 'inquiry' check (stage in ('inquiry', 'offer', 'signed', 'deposit', 'ready', 'done', 'closed', 'lost')),
  hold_until date,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists events_date_idx on public.events (date);

-- Citlivá část zakázky: kontakt, cena, interní poznámka. Vidí ji jen produkce a plesový výbor.
create table if not exists public.event_private (
  event_id uuid primary key references public.events (id) on delete cascade,
  contact jsonb not null default '{}'::jsonb,
  price jsonb not null default '{}'::jsonb,
  note text not null default '' check (char_length(note) <= 4000),
  source text not null default 'web'
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('committee', 'student', 'crew', 'partner')),
  label text not null default '' check (char_length(label) <= 80),
  job text not null default '' check (char_length(job) <= 80),
  status text not null default 'active' check (status in ('offered', 'accepted', 'declined', 'active')),
  fee int not null default 0 check (fee between 0 and 1000000),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);
create index if not exists members_user_idx on public.members (user_id);

-- Otisky kódů tříd. Žádná pravidla = nikdo je nepřečte, pracují s nimi jen funkce níže.
create table if not exists public.event_codes (
  event_id uuid not null references public.events (id) on delete cascade,
  kind text not null check (kind in ('committee', 'student')),
  code_hash text not null,
  created_at timestamptz not null default now(),
  primary key (event_id, kind)
);
create index if not exists event_codes_hash_idx on public.event_codes (code_hash);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  audience text not null check (audience in ('admin', 'class', 'crew', 'partner')),
  title text not null check (char_length(title) between 1 and 200),
  due date,
  done boolean not null default false,
  done_by text not null default '',
  done_at timestamptz,
  auto_key text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  unique (event_id, auto_key)
);
create index if not exists tasks_event_idx on public.tasks (event_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  channel text not null check (channel in ('class', 'crew', 'partner')),
  author uuid not null default auth.uid() references auth.users (id),
  author_name text not null default '' check (char_length(author_name) <= 80),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists messages_event_idx on public.messages (event_id, created_at);

create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  kind text not null check (kind in ('photo', 'video', 'reel', 'dance', 'other')),
  title text not null check (char_length(title) between 1 and 120),
  url text not null default '' check (char_length(url) <= 600 and (url = '' or url ~* '^https://')),
  due date,
  status text not null default 'waiting' check (status in ('waiting', 'submitted', 'approved', 'published')),
  note text not null default '' check (char_length(note) <= 1000),
  submitted_by text not null default '',
  auto_key text,
  updated_at timestamptz not null default now(),
  unique (event_id, auto_key)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 120),
  amount int not null check (amount between 0 and 10000000),
  due date,
  paid_at date,
  auto_key text,
  unique (event_id, auto_key)
);

create table if not exists public.blocks (
  day date primary key,
  note text not null default '' check (char_length(note) <= 200),
  active boolean not null default true
);

-- Historie všech změn: kdo, kdy, co bylo předtím a co potom. Slouží i k obnově dat.
create table if not exists public.audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  tbl text not null,
  row_id text,
  op text not null,
  old jsonb,
  new jsonb
);
create index if not exists audit_at_idx on public.audit (at desc);

-- Počítadla proti zneužití (hádání kódů, zahlcení poptávkami).
create table if not exists public.join_attempts (uid uuid not null, at timestamptz not null default now());
create index if not exists join_attempts_idx on public.join_attempts (uid, at);
create table if not exists public.inquiry_log (at timestamptz not null default now());

-- ---------------------------------------------------------------------------
-- Pomocné funkce (běží s právy vlastníka, ale vždy se ptají, kdo volá)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.active);
$$;

create or replace function public.my_kind(ev uuid) returns text
language sql stable security definer set search_path = public as $$
  select m.kind from public.members m
  where m.event_id = ev and m.user_id = auth.uid() and m.status <> 'declined'
  limit 1;
$$;

-- Smí volající vidět věci určené dané skupině (class / crew / partner)?
create or replace function public.can_see(ev uuid, aud text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or case public.my_kind(ev)
    when 'committee' then aud = 'class'
    when 'student' then aud = 'class'
    when 'crew' then aud = 'crew'
    when 'partner' then aud = 'partner'
    else false end;
$$;

create or replace function public.touch_updated() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- ---------------------------------------------------------------------------
-- Hlídací triggery: co smí změnit kdo
-- ---------------------------------------------------------------------------
-- Profil: roli, aktivitu a e-mail mění jen produkce.
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    new.role := old.role; new.active := old.active; new.email := old.email; new.id := old.id;
  end if;
  return new;
end $$;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles for each row execute function public.guard_profile();

-- Zakázka: výbor smí měnit jen zadání (details). Všechno ostatní jen produkce.
create or replace function public.guard_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    new.id := old.id; new.code := old.code; new.title := old.title; new.school := old.school; new.venue := old.venue;
    new.date := old.date; new.guests := old.guests; new.students := old.students; new.stage := old.stage;
    new.hold_until := old.hold_until; new.created_at := old.created_at; new.deleted_at := old.deleted_at;
  end if;
  if pg_column_size(new.details) > 200000 then raise exception 'Zadání je příliš velké.'; end if;
  return new;
end $$;
drop trigger if exists guard_event on public.events;
create trigger guard_event before update on public.events for each row execute function public.guard_event();
drop trigger if exists touch_event on public.events;
create trigger touch_event before update on public.events for each row execute function public.touch_updated();

-- Účast: štáb a partner smí u svého řádku změnit jen stav (přijmout / odmítnout).
create or replace function public.guard_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    if new.status not in ('accepted', 'declined') or old.kind not in ('crew', 'partner') then new.status := old.status; end if;
    new.id := old.id; new.event_id := old.event_id; new.user_id := old.user_id; new.kind := old.kind;
    new.label := old.label; new.job := old.job; new.fee := old.fee; new.created_at := old.created_at;
  end if;
  return new;
end $$;
drop trigger if exists guard_member on public.members;
create trigger guard_member before update on public.members for each row execute function public.guard_member();

-- Úkol: ostatní smí jen odškrtnout.
create or replace function public.guard_task() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    new.id := old.id; new.event_id := old.event_id; new.audience := old.audience; new.title := old.title;
    new.due := old.due; new.auto_key := old.auto_key; new.sort := old.sort; new.created_at := old.created_at;
    new.done_at := case when new.done then now() else null end;
  end if;
  return new;
end $$;
drop trigger if exists guard_task on public.tasks;
create trigger guard_task before update on public.tasks for each row execute function public.guard_task();

-- Odevzdání: štáb smí vložit odkaz a poznámku a tím označit "odevzdáno". Schvaluje a zveřejňuje produkce.
create or replace function public.guard_delivery() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    new.id := old.id; new.event_id := old.event_id; new.kind := old.kind; new.title := old.title;
    new.due := old.due; new.auto_key := old.auto_key;
    if old.status in ('approved', 'published') then
      new.url := old.url; new.note := old.note; new.status := old.status; new.submitted_by := old.submitted_by;
    else
      new.status := case when new.url <> '' then 'submitted' else 'waiting' end;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists guard_delivery on public.deliveries;
create trigger guard_delivery before update on public.deliveries for each row execute function public.guard_delivery();

-- Zpráva: autor je vždy ten, kdo je přihlášený.
create or replace function public.guard_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then new.author := auth.uid(); end if;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists guard_message on public.messages;
create trigger guard_message before insert on public.messages for each row execute function public.guard_message();

-- ---------------------------------------------------------------------------
-- Historie změn
-- ---------------------------------------------------------------------------
create or replace function public.write_audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare rid text;
begin
  if tg_op = 'DELETE' then rid := coalesce(to_jsonb(old) ->> 'id', to_jsonb(old) ->> 'event_id', to_jsonb(old) ->> 'day', to_jsonb(old) ->> 'email');
  else rid := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'event_id', to_jsonb(new) ->> 'day', to_jsonb(new) ->> 'email'); end if;
  insert into public.audit (actor, tbl, row_id, op, old, new)
  values (auth.uid(), tg_table_name, rid, tg_op,
          case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'invites', 'settings', 'events', 'event_private', 'members', 'tasks', 'messages', 'deliveries', 'payments', 'blocks']
  loop
    execute format('drop trigger if exists audit_%1$s on public.%1$s', t);
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$s for each row execute function public.write_audit()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Nový uživatel: profil vznikne sám, roli dostane jen ten, koho produkce pozvala
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.invites;
begin
  if new.email is not null then
    select * into inv from public.invites where email = lower(new.email);
  end if;
  insert into public.profiles (id, email, name, role, skill)
  values (new.id, lower(new.email), coalesce(inv.name, ''), coalesce(inv.role, 'none'), coalesce(inv.skill, ''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Pozvánka přidaná až po první registraci se propíše do existujícího profilu.
create or replace function public.apply_invite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set role = new.role,
         name = case when name = '' then new.name else name end,
         skill = case when skill = '' then new.skill else skill end
  where email = new.email;
  return new;
end $$;
drop trigger if exists apply_invite on public.invites;
create trigger apply_invite after insert or update on public.invites for each row execute function public.apply_invite();

-- ---------------------------------------------------------------------------
-- RLS: kdo co vidí a mění
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['profiles', 'invites', 'settings', 'events', 'event_private', 'members', 'event_codes', 'tasks', 'messages', 'deliveries', 'payments', 'blocks', 'audit', 'join_attempts', 'inquiry_log']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Práva na úrovni tabulek. Mazání (DELETE) nedostává nikdo.
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.invites to authenticated;
grant select, update on public.settings to authenticated;
grant select, insert, update on public.events to authenticated;
grant select, insert, update on public.event_private to authenticated;
grant select, insert, update on public.members to authenticated;
grant select, insert, update on public.tasks to authenticated;
grant select, insert on public.messages to authenticated;
grant select, insert, update on public.deliveries to authenticated;
grant select, insert, update on public.payments to authenticated;
grant select, insert, update on public.blocks to authenticated;
grant select on public.audit to authenticated;

do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

create policy profiles_select on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

create policy invites_all on public.invites for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy settings_select on public.settings for select to authenticated using (true);
create policy settings_update on public.settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy events_select on public.events for select to authenticated
  using (public.is_admin() or (deleted_at is null and public.my_kind(id) is not null));
create policy events_insert on public.events for insert to authenticated with check (public.is_admin());
create policy events_update on public.events for update to authenticated
  using (public.is_admin() or public.my_kind(id) = 'committee')
  with check (public.is_admin() or public.my_kind(id) = 'committee');

create policy private_select on public.event_private for select to authenticated
  using (public.is_admin() or public.my_kind(event_id) = 'committee');
create policy private_write on public.event_private for insert to authenticated with check (public.is_admin());
create policy private_update on public.event_private for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy members_select on public.members for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy members_insert on public.members for insert to authenticated with check (public.is_admin());
create policy members_update on public.members for update to authenticated
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

create policy tasks_select on public.tasks for select to authenticated using (public.can_see(event_id, audience));
create policy tasks_insert on public.tasks for insert to authenticated with check (public.is_admin());
create policy tasks_update on public.tasks for update to authenticated
  using (public.is_admin() or (public.can_see(event_id, audience) and public.my_kind(event_id) <> 'student'))
  with check (public.is_admin() or (public.can_see(event_id, audience) and public.my_kind(event_id) <> 'student'));

create policy messages_select on public.messages for select to authenticated
  using (public.is_admin() or (public.can_see(event_id, channel) and public.my_kind(event_id) <> 'student'));
create policy messages_insert on public.messages for insert to authenticated
  with check (public.is_admin() or (public.can_see(event_id, channel) and public.my_kind(event_id) <> 'student'));

create policy deliveries_select on public.deliveries for select to authenticated
  using (public.is_admin() or public.my_kind(event_id) in ('crew', 'partner')
         or (status = 'published' and public.my_kind(event_id) in ('committee', 'student')));
create policy deliveries_insert on public.deliveries for insert to authenticated with check (public.is_admin());
create policy deliveries_update on public.deliveries for update to authenticated
  using (public.is_admin() or public.my_kind(event_id) = 'crew')
  with check (public.is_admin() or public.my_kind(event_id) = 'crew');

create policy payments_select on public.payments for select to authenticated
  using (public.is_admin() or public.my_kind(event_id) = 'committee');
create policy payments_insert on public.payments for insert to authenticated with check (public.is_admin());
create policy payments_update on public.payments for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy blocks_all on public.blocks for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy audit_select on public.audit for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Veřejné a hlídané funkce
-- ---------------------------------------------------------------------------
-- Obsazenost večerů. Vrací jen stav dne, žádné názvy tříd ani počty.
create or replace function public.availability(p_from date, p_to date)
returns table (day date, state text)
language plpgsql stable security definer set search_path = public as $$
declare cap int; lead int;
begin
  if p_to - p_from > 400 then raise exception 'Příliš dlouhé období.'; end if;
  select capacity, lead_days into cap, lead from public.settings where id = 1;
  return query
  select d::date,
    case
      when d::date < current_date + lead then 'past'
      when exists (select 1 from public.blocks b where b.day = d::date and b.active) then 'full'
      when (select count(*) from public.events e where e.date = d::date and e.deleted_at is null and e.stage in ('signed', 'deposit', 'ready', 'done', 'closed')) >= cap then 'full'
      when (select count(*) from public.events e where e.date = d::date and e.deleted_at is null and e.stage in ('signed', 'deposit', 'ready', 'done', 'closed')) = cap - 1 and cap > 1 then 'last'
      when (select count(*) from public.events e where e.date = d::date and e.deleted_at is null
              and (e.stage in ('signed', 'deposit', 'ready', 'done', 'closed') or (e.stage in ('inquiry', 'offer') and e.hold_until >= current_date))) >= cap then 'talks'
      else 'free'
    end
  from generate_series(p_from, p_to, interval '1 day') d;
end $$;

create or replace function public.new_code(prefix text) returns text
language plpgsql volatile security definer set search_path = public, extensions as $$
declare alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; out text := ''; b bytea; i int;
begin
  b := extensions.gen_random_bytes(8);
  for i in 0..7 loop
    out := out || substr(alphabet, (get_byte(b, i) % 32) + 1, 1);
    if i = 3 then out := out || '-'; end if;
  end loop;
  return prefix || '-' || out;
end $$;

-- Poptávka z webu. Smí ji poslat kdokoli, proto přísné kontroly a strop na počet za hodinu.
create or replace function public.submit_inquiry(p jsonb) returns text
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  s public.settings; ev_id uuid; ev_code text; d date; st text; n int;
  v_title text := trim(coalesce(p ->> 'title', '')); v_name text := trim(coalesce(p ->> 'name', ''));
  v_mail text := lower(trim(coalesce(p ->> 'mail', '')));
begin
  if coalesce(p ->> 'web', '') <> '' then return 'OK'; end if; -- past na roboty: skryté pole musí zůstat prázdné
  if pg_column_size(p) > 20000 then raise exception 'Poptávka je příliš dlouhá.'; end if;
  if char_length(v_title) not between 1 and 80 or char_length(v_name) not between 2 and 80 then raise exception 'Doplň třídu a jméno.'; end if;
  if v_mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_mail) > 120 then raise exception 'E-mail nevypadá správně.'; end if;
  delete from public.inquiry_log where at < now() - interval '1 day';
  select count(*) into n from public.inquiry_log where at > now() - interval '1 hour';
  if n >= 30 then raise exception 'Teď přišlo hodně poptávek najednou. Zkus to prosím za chvíli.'; end if;
  insert into public.inquiry_log default values;

  select * into s from public.settings where id = 1;
  begin d := (p ->> 'date')::date; exception when others then d := null; end;
  if d is not null and d < current_date then raise exception 'Termín je v minulosti.'; end if;
  if d is not null then select a.state into st from public.availability(d, d) a; end if;

  ev_code := public.new_code('P');
  insert into public.events (code, title, school, venue, date, guests, students, stage, hold_until, details)
  values (ev_code, v_title, left(coalesce(p ->> 'school', ''), 120), left(coalesce(p ->> 'venue', ''), 120), d,
          least(greatest(coalesce((p ->> 'guests')::int, 0), 0), 5000), least(greatest(coalesce((p ->> 'students')::int, 0), 0), 500),
          'inquiry', case when d is not null and st in ('free', 'last') then current_date + s.hold_days end,
          coalesce(p -> 'details', '{}'::jsonb))
  returning id into ev_id;
  insert into public.event_private (event_id, contact, price, note, source)
  values (ev_id, jsonb_build_object('name', v_name, 'mail', v_mail, 'phone', left(coalesce(p ->> 'phone', ''), 40)),
          coalesce(p -> 'price', '{}'::jsonb), left(coalesce(p ->> 'note', ''), 2000), 'web');
  return ev_code;
end $$;

-- Kódy třídy (výbor a studenti). Vrací je čitelně jen jednou, ukládá se otisk.
create or replace function public.make_codes(ev uuid) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare c1 text; c2 text;
begin
  if not public.is_admin() then raise exception 'Jen pro produkci.'; end if;
  c1 := public.new_code('V'); c2 := public.new_code('S');
  insert into public.event_codes (event_id, kind, code_hash) values
    (ev, 'committee', encode(extensions.digest(c1, 'sha256'), 'hex')),
    (ev, 'student', encode(extensions.digest(c2, 'sha256'), 'hex'))
  on conflict (event_id, kind) do update set code_hash = excluded.code_hash, created_at = now();
  return jsonb_build_object('committee', c1, 'student', c2);
end $$;

-- Vstup třídy kódem. Nejvýš 8 pokusů za hodinu na jedno zařízení.
create or replace function public.join_class(p_code text, p_name text) returns uuid
language plpgsql volatile security definer set search_path = public, extensions as $$
declare n int; rec public.event_codes; v_name text := trim(coalesce(p_name, ''));
begin
  if auth.uid() is null then raise exception 'Nejdřív je potřeba se připojit.'; end if;
  if char_length(v_name) not between 2 and 60 then raise exception 'Napiš prosím své jméno.'; end if;
  delete from public.join_attempts where at < now() - interval '1 day';
  select count(*) into n from public.join_attempts where uid = auth.uid() and at > now() - interval '1 hour';
  if n >= 8 then raise exception 'Příliš mnoho pokusů. Zkus to za hodinu.'; end if;
  insert into public.join_attempts (uid) values (auth.uid());
  select * into rec from public.event_codes where code_hash = encode(extensions.digest(upper(trim(p_code)), 'sha256'), 'hex');
  if rec.event_id is null then raise exception 'Kód nesedí. Zkontroluj ho prosím.'; end if;
  insert into public.members (event_id, user_id, kind, label, status)
  values (rec.event_id, auth.uid(), rec.kind, v_name, 'active')
  on conflict (event_id, user_id) do update set label = excluded.label,
    kind = case when public.members.kind = 'committee' then 'committee' else excluded.kind end;
  return rec.event_id;
end $$;

-- Kdo na ples přijede: jména a role štábu a partnerů pro členy zakázky (bez honorářů).
create or replace function public.event_people(ev uuid)
returns table (label text, job text, kind text, status text)
language sql stable security definer set search_path = public as $$
  select m.label, m.job, m.kind, m.status from public.members m
  where m.event_id = ev and m.kind in ('crew', 'partner') and m.status in ('accepted', 'active')
    and (public.is_admin() or public.my_kind(ev) is not null);
$$;

revoke all on function public.availability(date, date), public.submit_inquiry(jsonb), public.make_codes(uuid), public.join_class(text, text),
  public.event_people(uuid), public.new_code(text), public.is_admin(), public.my_kind(uuid), public.can_see(uuid, text) from public, anon, authenticated;
grant execute on function public.availability(date, date), public.submit_inquiry(jsonb) to anon, authenticated;
grant execute on function public.make_codes(uuid), public.join_class(text, text), public.event_people(uuid),
  public.is_admin(), public.my_kind(uuid), public.can_see(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Účty: fotka v profilu a vynucení dvoufázového ověření (stejné jako migrace-02-ucty.sql)
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists avatar text not null default '';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_avatar_check') then
    alter table public.profiles add constraint profiles_avatar_check check (char_length(avatar) <= 60000 and (avatar = '' or avatar like 'data:image/%'));
  end if;
end $$;

-- Kdo má zapnuté dvoufázové ověření, dostane se k datům až po zadání kódu z aplikace.
-- Hlídá to databáze, ne aplikace: samotné heslo nebo odkaz z e-mailu pak nestačí.
create or replace function public.mfa_ok() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified');
$$;
revoke all on function public.mfa_ok() from public, anon;
grant execute on function public.mfa_ok() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'invites', 'settings', 'events', 'event_private', 'members', 'tasks', 'messages', 'deliveries', 'payments', 'blocks', 'audit']
  loop
    execute format('drop policy if exists mfa_%1$s on public.%1$s', t);
    execute format('create policy mfa_%1$s on public.%1$s as restrictive for all to authenticated using (public.mfa_ok()) with check (public.mfa_ok())', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Soukromý seznam každého uživatele (stejné jako migrace-03-seznam.sql)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Nabídka, smlouva a údaje pro platby (stejné jako migrace-04-nabidka.sql)
-- ---------------------------------------------------------------------------
alter table public.event_private add column if not exists deal jsonb not null default '{}'::jsonb;
alter table public.settings add column if not exists issuer jsonb not null default '{}'::jsonb;
do $do$ begin
  if not exists (select 1 from pg_constraint where conname = 'deal_size') then
    alter table public.event_private add constraint deal_size check (pg_column_size(deal) < 200000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'issuer_size') then
    alter table public.settings add constraint issuer_size check (pg_column_size(issuer) < 8000);
  end if;
end $do$;

-- Fázi zakázky smí dál měnit jen produkce. Jediná výjimka je podpis smlouvy výborem (funkce sign_contract níže).
create or replace function public.guard_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null and coalesce(current_setting('popitchy.sys', true), '') <> '1' then
    new.id := old.id; new.code := old.code; new.title := old.title; new.school := old.school; new.venue := old.venue;
    new.date := old.date; new.guests := old.guests; new.students := old.students; new.stage := old.stage;
    new.hold_until := old.hold_until; new.created_at := old.created_at; new.deleted_at := old.deleted_at;
  end if;
  if pg_column_size(new.details) > 200000 then raise exception 'Zadání je příliš velké.'; end if;
  return new;
end $$;

-- Výbor odpovídá na nabídku: schválí ji, nebo napíše, co chce změnit.
create or replace function public.offer_reply(ev uuid, p_accept boolean, p_note text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare d jsonb; nm text;
begin
  if public.my_kind(ev) is distinct from 'committee' then raise exception 'Odpovědět může jen plesový výbor.'; end if;
  if (select stage from public.events where id = ev) is distinct from 'offer' then raise exception 'Na nabídku teď odpovědět nejde.'; end if;
  select deal into d from public.event_private where event_id = ev for update;
  if d is null or d->'offer'->>'sent_at' is null then raise exception 'Nabídka ještě nebyla odeslána.'; end if;
  if d->'offer'->>'reply' = 'accepted' then raise exception 'Nabídka už je schválená.'; end if;
  select label into nm from public.members where event_id = ev and user_id = auth.uid() limit 1;
  d := jsonb_set(d, '{offer}', (d->'offer') || jsonb_build_object(
    'reply', case when p_accept then 'accepted' else 'rejected' end, 'reply_at', now(),
    'reply_by', coalesce(nm, ''), 'reply_note', left(coalesce(p_note, ''), 1000)));
  update public.event_private set deal = d where event_id = ev;
  return d;
end $$;

-- Výbor podepisuje smlouvu: uloží se jméno, čas a otisk textu, zakázka se posune a založí se platby.
create or replace function public.sign_contract(ev uuid, p_name text) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare d jsonb; e public.events; nm text := btrim(coalesce(p_name, '')); txt text; dep int; rst int;
begin
  if public.my_kind(ev) is distinct from 'committee' then raise exception 'Podepsat může jen plesový výbor.'; end if;
  if char_length(nm) < 5 or char_length(nm) > 120 then raise exception 'Napiš celé jméno a příjmení.'; end if;
  select * into e from public.events where id = ev for update;
  select deal into d from public.event_private where event_id = ev for update;
  if e.stage is distinct from 'offer' then raise exception 'Smlouvu teď podepsat nejde.'; end if;
  if coalesce(d->'offer'->>'reply', '') <> 'accepted' then raise exception 'Nejdřív schvalte nabídku.'; end if;
  txt := d->'contract'->>'text';
  if txt is null or d->'contract'->>'signed_at' is not null then raise exception 'Smlouva není připravená, nebo už je podepsaná.'; end if;
  if e.date is null then raise exception 'Chybí termín plesu. Ozvěte se nám.'; end if;
  if (select count(*) from public.events x where x.date = e.date and x.id <> e.id and x.deleted_at is null
        and x.stage in ('signed', 'deposit', 'ready', 'done', 'closed')) >= (select capacity from public.settings where id = 1) then
    raise exception 'Termín se mezitím zaplnil. Ozvěte se nám, najdeme řešení.';
  end if;
  d := jsonb_set(d, '{contract}', (d->'contract') || jsonb_build_object(
    'signed_at', now(), 'signed_by', nm, 'signed_uid', auth.uid(), 'signed_hash', encode(extensions.digest(txt, 'sha256'), 'hex')));
  update public.event_private set deal = d where event_id = ev;
  perform set_config('popitchy.sys', '1', true);
  update public.events set stage = 'signed', hold_until = null where id = ev;
  perform set_config('popitchy.sys', '', true);
  dep := coalesce((d->'offer'->>'deposit')::int, 0); rst := coalesce((d->'offer'->>'rest')::int, 0);
  if dep + rst > 0 then
    insert into public.payments (event_id, auto_key, label, amount, due) values
      (ev, 'deposit', 'Záloha 30 %', dep, current_date + 7), (ev, 'rest', 'Doplatek po plese', rst, e.date + 14)
    on conflict (event_id, auto_key) do nothing;
  end if;
  return d;
end $$;

revoke all on function public.offer_reply(uuid, boolean, text) from public, anon;
revoke all on function public.sign_contract(uuid, text) from public, anon;
grant execute on function public.offer_reply(uuid, boolean, text) to authenticated;
grant execute on function public.sign_contract(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Náklady zakázek (stejné jako migrace-05-naklady.sql)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Hodnocení, dokumenty, vyrovnání (stejné jako migrace-06-hodnoceni-dokumenty.sql)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Výplaty štábu (stejné jako migrace-07-vyplaty.sql)
-- ---------------------------------------------------------------------------
alter table public.members add column if not exists paid_at date;

-- Člen štábu smí dál měnit jen svou odpověď (jedu / nemůžu). Vyplacení si sám označit nemůže.
create or replace function public.guard_member() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    if new.status not in ('accepted', 'declined') or old.kind not in ('crew', 'partner') then new.status := old.status; end if;
    new.id := old.id; new.event_id := old.event_id; new.user_id := old.user_id; new.kind := old.kind;
    new.label := old.label; new.job := old.job; new.fee := old.fee; new.created_at := old.created_at;
    new.paid_at := old.paid_at;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- První správce. ZMĚŇ e-mail na svůj a teprve potom skript spusť.
-- ---------------------------------------------------------------------------
insert into public.invites (email, role, name) values ('tvuj@email.cz', 'admin', 'Filip Růžička')
on conflict (email) do nothing;

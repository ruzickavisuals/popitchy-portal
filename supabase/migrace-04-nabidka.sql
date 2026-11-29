-- pop!tchy portál: nabídka se schválením, smlouva online a údaje pro QR platbu.
-- Spouští se jednou v Supabase (SQL Editor). Jde pustit opakovaně.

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

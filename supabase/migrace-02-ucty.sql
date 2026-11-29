-- Popitchy portál: účty (fotka v profilu) a vynucení dvoufázového ověření.
-- Spouští se jednou v Supabase (SQL Editor). Jde pustit opakovaně.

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

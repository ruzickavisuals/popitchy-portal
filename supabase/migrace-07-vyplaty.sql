-- pop!tchy portál: výplaty štábu a dalším složkám (kdy byla odměna vyplacena).
-- Spouští se jednou v Supabase (SQL Editor). Jde pustit opakovaně.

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

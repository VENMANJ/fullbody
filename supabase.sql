-- Fullbody: één tabel als documentopslag (exercises / logs / body), per gebruiker afgeschermd.
-- Plak dit in Supabase → SQL Editor → New query → Run.

create table if not exists public.docs (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  coll       text not null check (coll in ('exercises', 'logs', 'body')),
  id         text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, coll, id)
);

alter table public.docs enable row level security;

drop policy if exists "alleen eigen data" on public.docs;
create policy "alleen eigen data" on public.docs
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update, delete on public.docs to authenticated;

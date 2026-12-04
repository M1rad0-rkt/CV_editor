-- À exécuter dans Supabase : SQL Editor > New query > Run
create table if not exists public.cvs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'Mon CV',
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists cvs_user_idx on public.cvs (user_id);
alter table public.cvs enable row level security;

-- Chaque utilisateur ne voit et ne modifie que ses propres CV
drop policy if exists "cvs_owner" on public.cvs;
create policy "cvs_owner" on public.cvs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

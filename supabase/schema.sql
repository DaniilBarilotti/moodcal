-- Календарь настроения — хранилище дневников в Supabase.
-- Запустить один раз: Supabase → SQL Editor → New query → вставить → Run.
-- Одна строка на человека; каждый может читать и менять только свою строку
-- (Row Level Security), чужие дневники недоступны даже по прямому запросу к API.

create table if not exists public.mood_diaries (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint mood_diaries_data_size check (pg_column_size(data) < 1000000)
);

alter table public.mood_diaries enable row level security;

-- Таблица видна только вошедшим пользователям; анонимные посетители не получают ничего.
revoke all on table public.mood_diaries from anon;
grant select, insert, update, delete on table public.mood_diaries to authenticated;

drop policy if exists "read own diary"   on public.mood_diaries;
drop policy if exists "create own diary" on public.mood_diaries;
drop policy if exists "update own diary" on public.mood_diaries;
drop policy if exists "delete own diary" on public.mood_diaries;

create policy "read own diary" on public.mood_diaries
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "create own diary" on public.mood_diaries
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "update own diary" on public.mood_diaries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "delete own diary" on public.mood_diaries
  for delete to authenticated
  using ((select auth.uid()) = user_id);

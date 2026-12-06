-- Vương Quốc Cờ Nhí: one row per family account holding the game's saved data (profiles, progress, settings).
-- Only the signed-in owner can read or write their row; the anonymous key can do nothing.
create table if not exists public.family_state (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  rev        integer     not null default 1 check (rev > 0),
  updated_at timestamptz not null default now(),
  constraint family_state_size check (pg_column_size(data) < 1000000)
);
comment on table public.family_state is 'Cờ Nhí: dữ liệu game của một gia đình (hồ sơ bé, tiến độ, cài đặt). rev tăng mỗi lần ghi để hai máy không ghi đè nhau.';

alter table public.family_state enable row level security;

create policy "family reads own row"   on public.family_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "family creates own row" on public.family_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "family updates own row" on public.family_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "family deletes own row" on public.family_state for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.family_state from anon;
grant select, insert, update, delete on public.family_state to authenticated;

create or replace function public.family_state_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger family_state_touch before update on public.family_state
  for each row execute function public.family_state_touch();

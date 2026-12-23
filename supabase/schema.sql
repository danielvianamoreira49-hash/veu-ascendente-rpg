-- Véu Ascendente: contas globais, ranking opcional e saves privados.
-- Todas as tabelas expostas têm RLS habilitado. E-mails não são armazenados em tabelas públicas.

create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Viajante',
  leaderboard_visible boolean not null default false,
  level integer not null default 1 check (level between 1 and 300),
  wave integer not null default 1 check (wave >= 1),
  selected_world smallint not null default 0 check (selected_world between 0 and 3),
  updated_at timestamptz not null default now(),
  constraint player_display_name_length check (char_length(display_name) between 3 and 24)
);
create index if not exists player_profiles_public_ranking
  on public.player_profiles (level desc, wave desc)
  where leaderboard_visible = true;

create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save_code text not null check (char_length(save_code) <= 262144),
  updated_at timestamptz not null default now()
);

alter table public.player_profiles enable row level security;
alter table public.player_saves enable row level security;
revoke all on public.player_profiles from public, anon;
grant select (display_name, leaderboard_visible, level, wave, selected_world, updated_at) on public.player_profiles to anon;
grant select, insert, update on public.player_profiles to authenticated;
revoke all on public.player_saves from public, anon;
grant select, insert, update, delete on public.player_saves to authenticated;

drop policy if exists "Public ranking is opt-in" on public.player_profiles;
create policy "Public ranking is opt-in" on public.player_profiles
  for select to anon using (leaderboard_visible = true);
drop policy if exists "Players can read own and public profiles" on public.player_profiles;
create policy "Players can read own and public profiles" on public.player_profiles
  for select to authenticated
  using ((select auth.uid()) = user_id or leaderboard_visible = true);
drop policy if exists "Players can create own profile" on public.player_profiles;
create policy "Players can create own profile" on public.player_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Players can update own profile" on public.player_profiles;
create policy "Players can update own profile" on public.player_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Players can read own save" on public.player_saves;
create policy "Players can read own save" on public.player_saves
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Players can create own save" on public.player_saves;
create policy "Players can create own save" on public.player_saves
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Players can update own save" on public.player_saves;
create policy "Players can update own save" on public.player_saves
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Players can delete own save" on public.player_saves;
create policy "Players can delete own save" on public.player_saves
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Função privada para criar o perfil quando o Auth registra um novo usuário.
-- Metadata é usada somente como texto de apresentação, nunca para autorização.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create or replace function private.create_player_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare requested_name text;
begin
  requested_name := trim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  if char_length(requested_name) < 3 or char_length(requested_name) > 24 then
    requested_name := 'Viajante-' || left(new.id::text, 4);
  end if;
  insert into public.player_profiles (user_id, display_name)
  values (new.id, requested_name)
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.create_player_profile() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_player_profile on auth.users;
create trigger on_auth_user_created_player_profile
  after insert on auth.users
  for each row execute function private.create_player_profile();

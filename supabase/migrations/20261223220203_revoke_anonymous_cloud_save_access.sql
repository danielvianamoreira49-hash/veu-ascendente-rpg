-- Prevent the anonymous and PUBLIC roles from reaching private cloud saves.
revoke all on public.player_profiles from public, anon;
grant select (display_name, leaderboard_visible, level, wave, selected_world, updated_at)
  on public.player_profiles to anon;
grant select, insert, update on public.player_profiles to authenticated;

revoke all on public.player_saves from public, anon;
grant select, insert, update, delete on public.player_saves to authenticated;

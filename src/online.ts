import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { createClient, type User } from '@supabase/supabase-js';

const projectUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

export const isOnlineConfigured = Boolean(projectUrl && publishableKey);
export const supabase = isOnlineConfigured
  ? createClient(projectUrl, publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export interface OnlineProfile {
  user_id: string;
  display_name: string;
  leaderboard_visible: boolean;
  level: number;
  wave: number;
  selected_world: number;
  updated_at: string;
}
export interface CloudSave { save_code: string; updated_at: string; }
export interface LeaderboardEntry {
  display_name: string;
  level: number;
  wave: number;
  selected_world: number;
  updated_at: string;
}

let currentUser: User | null = null;
let authListenerReady = false;
let nativeRedirectReady = false;
let nativeRedirectInFlight = false;
const NATIVE_AUTH_CALLBACK = 'com.veuascendente.game://auth/callback';

function client() {
  if (!supabase) throw new Error('A conexão global ainda não foi configurada neste jogo.');
  return supabase;
}
function signedInUser() {
  if (!currentUser) throw new Error('Entre na sua conta para usar este recurso.');
  return currentUser;
}
export function getOnlineUser(): User | null { return currentUser; }

async function handleNativeAuthCallback(rawUrl: string) {
  let url: URL;
  try { url = new URL(rawUrl); } catch { return; }
  if (url.protocol !== 'com.veuascendente.game:' || url.host !== 'auth' || url.pathname !== '/callback') return;
  const code = url.searchParams.get('code');
  if (!code || nativeRedirectInFlight) return;
  nativeRedirectInFlight = true;
  try {
    const { data, error } = await client().auth.exchangeCodeForSession(code);
    if (error) throw error;
    currentUser = data.user ?? data.session?.user ?? null;
    window.dispatchEvent(new CustomEvent('veu-online-auth-change'));
  } finally {
    nativeRedirectInFlight = false;
  }
}

async function initializeNativeAuthRedirect() {
  if (!Capacitor.isNativePlatform() || nativeRedirectReady) return;
  nativeRedirectReady = true;
  await CapacitorApp.addListener('appUrlOpen', (event) => {
    void handleNativeAuthCallback(event.url).catch((error) => {
      window.dispatchEvent(new CustomEvent('veu-online-auth-error', {
        detail: error instanceof Error ? error.message : 'Falha no retorno de autenticação.',
      }));
    });
  });
  const launch = await CapacitorApp.getLaunchUrl();
  if (launch?.url) await handleNativeAuthCallback(launch.url);
}

export async function initializeOnline(): Promise<User | null> {
  if (!supabase) return null;
  if (!authListenerReady) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      currentUser = session?.user ?? null;
      window.dispatchEvent(new CustomEvent('veu-online-auth-change'));
    });
    void data.subscription;
    authListenerReady = true;
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  currentUser = data.session?.user ?? null;
  await initializeNativeAuthRedirect();
  return currentUser;
}

export async function signUpWithEmail(email: string, password: string, displayName: string) {
  const { data, error } = await client().auth.signUp({
    email, password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: Capacitor.isNativePlatform() ? NATIVE_AUTH_CALLBACK : window.location.origin,
    },
  });
  if (error) throw error;
  currentUser = data.session?.user ?? null;
  return { user: data.user, session: data.session, confirmationRequired: !data.session };
}
export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await client().auth.signInWithPassword({ email, password });
  if (error) throw error;
  currentUser = data.user;
  return data.user;
}
export async function signOutOnline() {
  const { error } = await client().auth.signOut();
  if (error) throw error;
  currentUser = null;
}

export async function fetchOwnProfile(): Promise<OnlineProfile | null> {
  const user = signedInUser();
  const { data, error } = await client().from('player_profiles')
    .select('user_id, display_name, leaderboard_visible, level, wave, selected_world, updated_at')
    .eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  return data as OnlineProfile | null;
}
export async function saveOwnProfile(patch: { display_name: string; leaderboard_visible: boolean }): Promise<OnlineProfile> {
  const user = signedInUser();
  const existing = await fetchOwnProfile();
  const fallbackName = typeof user.user_metadata?.display_name === 'string'
    ? user.user_metadata.display_name : `Viajante-${user.id.slice(0, 4)}`;
  const { data, error } = await client().from('player_profiles').upsert({
    user_id: user.id,
    display_name: existing?.display_name ?? patch.display_name ?? fallbackName,
    leaderboard_visible: existing?.leaderboard_visible ?? patch.leaderboard_visible,
    level: existing?.level ?? 1,
    wave: existing?.wave ?? 1,
    selected_world: existing?.selected_world ?? 0,
    updated_at: new Date().toISOString(),
    ...patch,
  }, { onConflict: 'user_id' })
    .select('user_id, display_name, leaderboard_visible, level, wave, selected_world, updated_at')
    .single();
  if (error) throw error;
  return data as OnlineProfile;
}
export async function fetchCloudSave(): Promise<CloudSave | null> {
  const user = signedInUser();
  const { data, error } = await client().from('player_saves')
    .select('save_code, updated_at').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  return data as CloudSave | null;
}
export async function uploadCloudSave(saveCode: string, stats: { level: number; wave: number; selectedWorld: number }): Promise<void> {
  const user = signedInUser();
  const now = new Date().toISOString();
  const { error: saveError } = await client().from('player_saves').upsert(
    { user_id: user.id, save_code: saveCode, updated_at: now }, { onConflict: 'user_id' },
  );
  if (saveError) throw saveError;
  const existing = await fetchOwnProfile();
  const displayName = existing?.display_name ??
    (typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : `Viajante-${user.id.slice(0, 4)}`);
  const { error: profileError } = await client().from('player_profiles').upsert({
    user_id: user.id, display_name: displayName,
    leaderboard_visible: existing?.leaderboard_visible ?? false,
    level: stats.level, wave: stats.wave, selected_world: stats.selectedWorld, updated_at: now,
  }, { onConflict: 'user_id' });
  if (profileError) throw profileError;
}
export async function fetchGlobalLeaderboard(): Promise<LeaderboardEntry[]> {
  const { data, error } = await client().from('player_profiles')
    .select('display_name, level, wave, selected_world, updated_at')
    .eq('leaderboard_visible', true)
    .order('level', { ascending: false }).order('wave', { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []) as LeaderboardEntry[];
}

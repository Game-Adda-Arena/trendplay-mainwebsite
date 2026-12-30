import { apiFetch } from './api.js';
import { getBrowserSupabase, isSupabaseEnabled } from './supabase.js';

const GUEST_DAILY_PREFIX = 'trendplay_daily_v1_';

async function getExistingAccessToken() {
  const sb = getBrowserSupabase();
  if (!sb) return null;
  try {
    const { data: { session } } = await sb.auth.getSession();
    return session?.access_token || null;
  } catch {
    return null;
  }
}

export function loadGuestDailyState(slug, istDate) {
  if (typeof window === 'undefined' || !slug || !istDate) return null;
  try {
    const raw = window.localStorage.getItem(`${GUEST_DAILY_PREFIX}${slug}_${istDate}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveGuestDailyState(slug, istDate, state) {
  if (typeof window === 'undefined' || !slug || !istDate) return;
  try {
    window.localStorage.setItem(`${GUEST_DAILY_PREFIX}${slug}_${istDate}`, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Fetches today's (IST) daily puzzle from gameadda-backend.
 * Logs errors instead of failing silently so misconfigurations are visible.
 */
export async function fetchLiveDailyPuzzle(slug) {
  if (!isSupabaseEnabled()) {
    if (typeof console !== 'undefined') {
      console.warn(`[TrendPlay] Live daily disabled for ${slug}: NEXT_PUBLIC_SUPABASE_URL or ANON_KEY missing.`);
    }
    return null;
  }
  try {
    const token = await getExistingAccessToken();
    const res = await apiFetch(
      `/api/daily/${slug}`,
      token ? { token, timeoutMs: 6500, retries: 1 } : { timeoutMs: 6500, retries: 1 }
    );
    if (res && !res.session && res.puzzleDate) {
      const saved = loadGuestDailyState(slug, res.puzzleDate);
      if (saved) res.guestSaved = saved;
    }
    return res;
  } catch (err) {
    if (typeof console !== 'undefined') {
      console.warn(`[TrendPlay] Live daily unavailable for ${slug}:`, err?.message || err);
    }
    return null;
  }
}

/**
 * Obtains an active Supabase session token silently when Anonymous Sign-Ins are enabled.
 * Returns null gracefully when disabled so guest-first gameplay never blocks.
 */
export async function ensureGuestAccessToken() {
  const sb = getBrowserSupabase();
  if (!sb) return null;
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (session?.access_token) return session.access_token;
    const { data, error } = await sb.auth.signInAnonymously();
    if (error || !data?.session?.access_token) return null;
    return data.session.access_token;
  } catch {
    return null;
  }
}

/**
 * Submits a guess/move to the server-verified daily puzzle endpoint.
 * Works both for authenticated sessions and guest-first players without cloud sign-in.
 */
export async function submitLiveDailyAttempt(slug, guess, sessionId, guestContext = {}) {
  const token = await getExistingAccessToken();
  return apiFetch(`/api/daily/${slug}/attempt`, {
    ...(token ? { token } : {}),
    method: 'POST',
    body: {
      guess,
      ...(sessionId ? { sessionId } : {}),
      ...(!token ? guestContext : {})
    }
  });
}

import { apiFetch } from './api.js';
import { getBrowserSupabase, isSupabaseEnabled } from './supabase.js';

/**
 * Checks if a live daily puzzle exists for today (IST) via gameadda-backend.
 * Returns null when backend/Supabase is unconfigured or no puzzle is published.
 */
export async function fetchLiveDailyPuzzle(slug) {
  if (!isSupabaseEnabled()) return null;
  try {
    return await apiFetch(`/api/daily/${slug}`);
  } catch {
    return null;
  }
}

/**
 * Obtains an active Supabase session token (creating an anonymous guest session if enabled).
 */
export async function ensureGuestAccessToken() {
  const sb = getBrowserSupabase();
  if (!sb) return null;
  const { data: { session } } = await sb.auth.getSession();
  if (session?.access_token) return session.access_token;
  const { data, error } = await sb.auth.signInAnonymously();
  if (error || !data?.session?.access_token) return null;
  return data.session.access_token;
}

/**
 * Submits a guess to the server-verified daily puzzle endpoint.
 * Secrets are never downloaded to the browser.
 */
export async function submitLiveDailyAttempt(slug, guess, sessionId) {
  const token = await ensureGuestAccessToken();
  if (!token) throw new Error('Cloud identity unavailable. Enable Anonymous Sign-Ins in Supabase Auth.');
  return apiFetch(`/api/daily/${slug}/attempt`, {
    token,
    method: 'POST',
    body: { guess, ...(sessionId ? { sessionId } : {}) }
  });
}

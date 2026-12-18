import { apiFetch } from './api.js';
import { getBrowserSupabase, isSupabaseEnabled } from './supabase.js';

async function getExistingAccessToken() {
  const sb = getBrowserSupabase();
  if (!sb) return null;
  const { data: { session } } = await sb.auth.getSession();
  return session?.access_token || null;
}

/**
 * Fetches today's (IST) daily puzzle from gameadda-backend.
 * If the player already has a Supabase session, attaches the token so previous
 * attempts and completion state resume across page reloads.
 */
export async function fetchLiveDailyPuzzle(slug) {
  if (!isSupabaseEnabled()) return null;
  try {
    const token = await getExistingAccessToken();
    return await apiFetch(`/api/daily/${slug}`, token ? { token } : undefined);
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
 * Submits a guess/move to the server-verified daily puzzle endpoint.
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

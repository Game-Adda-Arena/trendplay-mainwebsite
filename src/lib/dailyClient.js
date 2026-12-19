import { apiFetch } from './api.js';
import { getBrowserSupabase, isSupabaseEnabled } from './supabase.js';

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
  const token = await ensureGuestAccessToken();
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

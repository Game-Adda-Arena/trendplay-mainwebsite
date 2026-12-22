import { apiFetch } from './api';

const fallbackCache = new Map();

export async function checkWordWithBackendFallback(wordRaw, { allowPlayerSubmitted = true } = {}) {
  const word = String(wordRaw || '').trim().toUpperCase();
  if (!/^[A-Z]{3,12}$/.test(word)) return false;
  if (fallbackCache.has(word)) return fallbackCache.get(word);
  try {
    const qs = allowPlayerSubmitted && word.length === 5 ? '&submit=1' : '';
    const res = await apiFetch(`/api/dictionary/check?word=${encodeURIComponent(word)}${qs}`, { timeoutMs: 10000 });
    const valid = Boolean(res?.valid);
    if (valid || res?.source === 'none') {
      fallbackCache.set(word, valid);
    }
    return valid;
  } catch {
    return false;
  }
}

export async function fetchWordDefinition(wordRaw) {
  const word = String(wordRaw || '').trim().toUpperCase();
  if (!/^[A-Z]{3,12}$/.test(word)) return null;
  try {
    const res = await apiFetch(`/api/dictionary/check?word=${encodeURIComponent(word)}&define=1`, { timeoutMs: 6000 });
    return res?.definition || null;
  } catch {
    return null;
  }
}

export async function fetchDailyHint(slug, step = 1, guesses = []) {
  try {
    const qs = new URLSearchParams({ step: String(step), guesses: (guesses || []).join(',') });
    const res = await apiFetch(`/api/daily/${encodeURIComponent(slug)}/hint?${qs.toString()}`, { timeoutMs: 6000 });
    return res?.clue || null;
  } catch {
    return null;
  }
}

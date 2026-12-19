import { apiFetch } from './api';

const fallbackCache = new Map();

export async function checkWordWithBackendFallback(wordRaw) {
  const word = String(wordRaw || '').trim().toUpperCase();
  if (!/^[A-Z]{3,12}$/.test(word)) return false;
  if (fallbackCache.has(word)) return fallbackCache.get(word);
  try {
    const res = await apiFetch(`/api/dictionary/check?word=${encodeURIComponent(word)}`);
    const valid = Boolean(res?.valid);
    fallbackCache.set(word, valid);
    return valid;
  } catch {
    return false;
  }
}

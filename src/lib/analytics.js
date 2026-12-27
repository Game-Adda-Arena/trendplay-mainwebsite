'use client';

const CONSENT_KEY = 'trendplay_cookie_consent_v1';

export function hasAnalyticsConsent() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CONSENT_KEY) === 'all';
  } catch {
    return false;
  }
}

/**
 * Privacy-friendly event tracking:
 * - Zero personal data (no user IDs, names, emails, or IP storage).
 * - Only fires when cookie consent is 'all'.
 */
export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || !hasAnalyticsConsent()) return;
  const safeParams = {};
  for (const [k, v] of Object.entries(params || {})) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      safeParams[k] = v;
    }
  }
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, safeParams);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...safeParams });
    }
  } catch {
    // non-blocking
  }
}

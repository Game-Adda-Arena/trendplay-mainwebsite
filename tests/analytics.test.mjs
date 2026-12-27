import test from 'node:test';
import assert from 'node:assert/strict';
import { trackEvent, hasAnalyticsConsent } from '../src/lib/analytics.js';

function setupMockWindow({ consent = 'all', search = '?challenge=450&ref=share' } = {}) {
  const local = new Map();
  const session = new Map();
  if (consent) local.set('trendplay_cookie_consent_v1', consent);
  const events = [];
  globalThis.window = {
    location: { search, pathname: '/games/shabd-guess' },
    localStorage: {
      getItem: (k) => (local.has(k) ? local.get(k) : null),
      setItem: (k, v) => local.set(k, String(v))
    },
    sessionStorage: {
      getItem: (k) => (session.has(k) ? session.get(k) : null),
      setItem: (k, v) => session.set(k, String(v))
    },
    gtag: (cmd, name, params) => events.push({ cmd, name, params })
  };
  return events;
}

test('share event respects cookie consent and fires once per share call', () => {
  const noConsentEvents = setupMockWindow({ consent: 'essential' });
  assert.equal(hasAnalyticsConsent(), false);
  trackEvent('share', { game_slug: 'shabd-guess', channel: 'whatsapp' });
  assert.equal(noConsentEvents.length, 0);

  const events = setupMockWindow({ consent: 'all' });
  assert.equal(hasAnalyticsConsent(), true);
  trackEvent('share', { game_slug: 'shabd-guess', channel: 'whatsapp' });
  assert.equal(events.length, 1);
  assert.equal(events[0].name, 'share');
  assert.equal(events[0].params.game_slug, 'shabd-guess');
});

test('shared_visit guard fires strictly once per session', () => {
  const events = setupMockWindow({ consent: 'all', search: '?challenge=450&ref=share' });
  const runSharedCheck = () => {
    const sp = new URLSearchParams(window.location.search);
    const isShared = Boolean(sp.get('challenge') || sp.get('ref') === 'share' || sp.get('code'));
    if (isShared && !window.sessionStorage.getItem('trendplay_shared_visit_logged')) {
      window.sessionStorage.setItem('trendplay_shared_visit_logged', '1');
      trackEvent('shared_visit', { path: window.location.pathname });
    }
  };

  runSharedCheck();
  runSharedCheck();
  runSharedCheck();
  assert.equal(events.length, 1);
  assert.equal(events[0].name, 'shared_visit');
});

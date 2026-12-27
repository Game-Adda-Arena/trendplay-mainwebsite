'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib/analytics';

const LAST_DAY_KEY = 'trendplay_last_visit_day_v1';
const SHARED_SESSION_KEY = 'trendplay_shared_visit_logged';

export default function AnalyticsTracker() {
  useEffect(() => {
    const run = () => {
      try {
        const sp = new URLSearchParams(window.location.search);
        const isShared = Boolean(sp.get('challenge') || sp.get('ref') === 'share' || sp.get('code'));
        if (isShared && !window.sessionStorage.getItem(SHARED_SESSION_KEY)) {
          window.sessionStorage.setItem(SHARED_SESSION_KEY, '1');
          trackEvent('shared_visit', { path: window.location.pathname });
        }

        const today = new Date().toISOString().slice(0, 10);
        const prevDay = window.localStorage.getItem(LAST_DAY_KEY);
        if (prevDay && prevDay !== today) {
          trackEvent('return', { days_since: 1 });
        }
        if (prevDay !== today) {
          window.localStorage.setItem(LAST_DAY_KEY, today);
        }
      } catch {
        // ignore storage errors
      }
    };

    run();
    window.addEventListener('trendplay:cookie-consent', run);
    return () => window.removeEventListener('trendplay:cookie-consent', run);
  }, []);

  return null;
}

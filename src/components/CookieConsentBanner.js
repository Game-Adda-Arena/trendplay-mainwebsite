'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const CONSENT_KEY = 'trendplay_cookie_consent_v1';

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(true);
    }
    const openHandler = () => setVisible(true);
    window.addEventListener('trendplay:open-cookie-settings', openHandler);
    return () => window.removeEventListener('trendplay:open-cookie-settings', openHandler);
  }, []);

  function saveChoice(choice) {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
      window.dispatchEvent(new CustomEvent('trendplay:cookie-consent', { detail: { choice } }));
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      style={{
        position: 'fixed',
        left: 16,
        right: 16,
        bottom: 72,
        zIndex: 110,
        maxWidth: 680,
        margin: '0 auto',
        padding: '14px 18px',
        borderRadius: 14,
        background: 'rgba(17, 15, 26, 0.96)',
        border: '1px solid var(--border-strong)',
        boxShadow: '0 14px 40px rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12
      }}
    >
      <div style={{ flex: '1 1 280px', fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--text)' }}>
        We use essential storage for game progress and optional cookies for analytics &amp; ads.{' '}
        <Link href="/cookies" style={{ color: 'var(--cyan)', textDecoration: 'underline' }}>
          Cookie Policy
        </Link>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => saveChoice('essential')}>
          Essential Only
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => saveChoice('all')}>
          Accept All
        </button>
      </div>
    </div>
  );
}

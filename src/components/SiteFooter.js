'use client';

import { useState } from 'react';
import Link from 'next/link';
import BrandMark from './BrandMark';
import { GAME_COUNT } from '@/lib/games';
import ReportModal from './ReportModal';

const FOOTER_COLUMNS = [
  {
    title: 'Popular Games',
    color: 'var(--cyan)',
    links: [
      { href: '/games/shabd-guess', label: 'Shabd Guess' },
      { href: '/games/lock-code', label: 'Lock Code' },
      { href: '/games/film-link', label: 'Film Link' },
      { href: '/games/word-ladder', label: 'Word Ladder' },
      { href: '/games/chess', label: 'Chess' },
      { href: '/games/ludo', label: 'Ludo' }
    ]
  },
  {
    title: 'Modes',
    color: 'var(--lime)',
    links: [
      { href: '/games', label: `All ${GAME_COUNT} Games` },
      { href: '/daily', label: 'Daily Challenges' },
      { href: '/multiplayer', label: 'Play with Friends & Live PvP' },
      { href: '/leaderboards', label: 'Leaderboards' },
      { href: '/shop', label: 'Shop' }
    ]
  },
  {
    title: 'Help & Support',
    color: 'var(--amber)',
    links: [
      { href: '/how-to-play', label: 'How to Play' },
      { href: '/faq', label: 'FAQ' },
      { href: '/contact', label: 'Contact' },
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/cookies', label: 'Cookie Policy' },
      { href: '/terms', label: 'Terms of Use' }
    ]
  },
  {
    title: 'About',
    color: 'var(--text)',
    links: [
      { href: '/about', label: 'About TRENDPLAY' },
      { href: '/why-trendplay', label: 'Why TRENDPLAY' },
      { href: '/blog', label: 'Blog' },
      { href: '/contact', label: 'Contact' }
    ]
  }
];

export default function SiteFooter() {
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <footer className="site-footer tp-footer-v2">
      <div className="container">
        <div className="tp-footer-grid">
          <div className="tp-footer-brand">
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <BrandMark size={38} showWordmark />
            </Link>
            <p className="muted" style={{ fontSize: '0.88rem', lineHeight: 1.6, margin: '6px 0 0', maxWidth: 260 }}>
              Think fast. Play smart. Own the game.
            </p>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title} className="tp-footer-col-desktop">
              <div className="tp-footer-heading" style={{ color: col.color }}>
                {col.title}
              </div>
              <div className="tp-footer-links">
                {col.links.map((l) => (
                  <Link key={`${col.title}-${l.href}`} href={l.href}>{l.label}</Link>
                ))}
                {col.title === 'Help & Support' && (
                  <>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new Event('trendplay:open-cookie-settings'))}
                      style={{ background: 'none', border: 0, padding: 0, color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}
                    >
                      Cookie Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportOpen(true)}
                      style={{ background: 'none', border: 0, padding: 0, color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}
                    >
                      Report a Problem
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          {/* Mobile Collapsible Accordions */}
          <div className="tp-footer-accordions">
            {FOOTER_COLUMNS.map((col) => (
              <details key={`m-${col.title}`} className="tp-footer-acc">
                <summary style={{ color: col.color }}>
                  <span>{col.title}</span>
                  <span aria-hidden="true">▾</span>
                </summary>
                <div className="tp-footer-links" style={{ paddingTop: 8 }}>
                  {col.links.map((l) => (
                    <Link key={`m-${col.title}-${l.href}`} href={l.href}>{l.label}</Link>
                  ))}
                  {col.title === 'Help & Support' && (
                    <button
                      type="button"
                      onClick={() => setReportOpen(true)}
                      style={{ background: 'none', border: 0, padding: 0, color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}
                    >
                      Report a Problem
                    </button>
                  )}
                </div>
              </details>
            ))}
          </div>
        </div>

        <div className="tp-footer-bottom muted">
          <span>© {new Date().getFullYear()} TRENDPLAY. Free casual browser &amp; daily puzzle gaming.</span>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/faq">FAQ</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
      </div>

      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} source="footer" />
    </footer>
  );
}

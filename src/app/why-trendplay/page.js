import Link from 'next/link';
import { GAME_COUNT } from '@/lib/games';

export const metadata = {
  title: 'Why TRENDPLAY — Honest Feature Comparison',
  description: `See how TRENDPLAY compares with typical daily puzzle sites and game portals: ${GAME_COUNT} free browser games, 12 daily IST puzzles, Hindi-English Shabd Guess, and Guest play.`,
  alternates: { canonical: '/why-trendplay' }
};

const COMPARISON_ROWS = [
  {
    feature: 'Games in one place',
    trendplay: `${GAME_COUNT} browser games (Word, Logic, Movies, Board, Quick)`,
    typicalDaily: 'Usually 1 puzzle or 1 category per site',
    typicalPortal: 'Large catalogs, often third-party embeds'
  },
  {
    feature: 'Hindi-English & Indian themes',
    trendplay: 'Shabd Guess (Hindi + English), Film Link, Emoji Film, Bollywood & Cricket Trivia',
    typicalDaily: 'Mostly English-only word banks',
    typicalPortal: 'Rarely localized for Indian players'
  },
  {
    feature: 'Play without login',
    trendplay: 'Yes — instant Guest mode; optional Google sync',
    typicalDaily: 'Varies (some require accounts for stats)',
    typicalPortal: 'Usually no login required'
  },
  {
    feature: 'Daily reset timezone',
    trendplay: '00:00 IST (Asia/Kolkata)',
    typicalDaily: 'Usually local midnight or UTC/US Eastern',
    typicalPortal: 'Often no shared daily puzzle'
  },
  {
    feature: 'Multiplayer & Pass & Play',
    trendplay: 'Private 6-char friend rooms, live PvP & same-phone Pass & Play',
    typicalDaily: 'Mostly solo',
    typicalPortal: 'Varies by embedded game'
  },
  {
    feature: 'Ad experience',
    trendplay: 'No forced pop-up ad walls blocking gameplay',
    typicalDaily: 'Clean on some, banner/interstitials on others',
    typicalPortal: 'Often pre-roll video ads before games load'
  },
  {
    feature: 'In-app data deletion',
    trendplay: 'Built-in Delete Account & Data button on Profile',
    typicalDaily: 'Often email-only request',
    typicalPortal: 'Varies by portal'
  }
];

export default function WhyTrendPlayPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 940 }}>
        <span className="eyebrow">Transparent Comparison</span>
        <h1 className="hero-title" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.7rem)', margin: '10px 0 8px' }}>
          Why Play on TRENDPLAY?
        </h1>
        <p className="muted" style={{ margin: '0 0 24px', lineHeight: 1.65, maxWidth: 720 }}>
          An honest look at what TRENDPLAY offers compared with typical single-game daily puzzle sites and general browser game portals.
        </p>

        <div className="panel table-wrap" style={{ marginBottom: 24 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th style={{ color: 'var(--cyan)' }}>TRENDPLAY</th>
                <th>Typical Single-Game Daily Sites</th>
                <th>Typical Browser Game Portals</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td><strong>{row.feature}</strong></td>
                  <td style={{ color: 'var(--text)' }}>{row.trendplay}</td>
                  <td className="muted">{row.typicalDaily}</td>
                  <td className="muted">{row.typicalPortal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel" style={{ display: 'grid', gap: 10, marginBottom: 24 }}>
          <h2 style={{ fontSize: '1.15rem', margin: 0 }}>What We Are Still Improving</h2>
          <p className="muted" style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.65 }}>
            TRENDPLAY is an independent project from India. Unlike massive portals with hundreds of studios, we focus on {GAME_COUNT} curated games—and we actively refine puzzle variety, multiplayer reliability, and guides based on player feedback.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href="/daily" className="btn btn-primary">Play Today&apos;s Daily Challenges →</Link>
          <Link href="/games" className="btn btn-secondary">Browse All {GAME_COUNT} Games</Link>
          <Link href="/contact" className="btn btn-secondary">Send Feedback</Link>
        </div>
      </div>
    </section>
  );
}

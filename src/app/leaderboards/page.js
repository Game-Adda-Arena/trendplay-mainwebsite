'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { GAMES } from '@/lib/games';
import { apiFetch } from '@/lib/api';
import Icon from '@/components/Icon';

export default function LeaderboardsPage() {
  const [slug, setSlug] = useState('shabd-guess');
  const [scope, setScope] = useState('daily');
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);
  const isProd = process.env.NODE_ENV === 'production';

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setError('');
    apiFetch(`/api/leaderboards/${slug}?scope=${scope}`)
      .then((res) => {
        if (!active) return;
        setRows(res.entries || []);
        setStatus('ready');
      })
      .catch((err) => {
        if (!active) return;
        setRows([]);
        setError(err.message);
        setStatus('error');
      });
    return () => { active = false; };
  }, [slug, scope, retryTick]);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">Verified Rankings</span>
            <h1 className="hero-title" style={{ fontSize: 'clamp(2rem, 3.8vw, 2.8rem)', marginTop: 12 }}>
              Leaderboards
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              Only server-verified results appear on daily leaderboards.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select className="input" style={{ width: 210 }} value={slug} onChange={(e) => setSlug(e.target.value)} aria-label="Select game">
              {GAMES.map((g) => (
                <option key={g.slug} value={g.slug}>{g.title}</option>
              ))}
            </select>
            <button type="button" className={`pill${scope === 'daily' ? ' active' : ''}`} onClick={() => setScope('daily')}>Daily</button>
            <button type="button" className={`pill${scope === 'all' ? ' active' : ''}`} onClick={() => setScope('all')}>All-Time</button>
          </div>
        </div>

        <div className="panel table-wrap">
          {status === 'loading' && <p className="muted">Fetching records from server...</p>}
          {status === 'error' && (
            <div style={{ textAlign: 'center', padding: '24px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <Icon name="ui-trophy" size={40} alt="" />
              <p style={{ margin: 0, fontWeight: 700, fontSize: '1rem' }}>
                Rankings are taking a break. Please try again in a moment.
              </p>
              {!isProd && error && (
                <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                  Dev hint: {error}
                </p>
              )}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setRetryTick((t) => t + 1)}>
                  Retry
                </button>
                <Link href="/games" className="btn btn-secondary btn-sm">
                  Play a Game →
                </Link>
              </div>
            </div>
          )}
          {status === 'ready' && rows.length === 0 && (
            <p className="muted">No verified scores recorded yet for this selection. Be the first on the board.</p>
          )}
          {status === 'ready' && rows.length > 0 && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>{scope === 'daily' ? 'Score' : 'Total Score'}</th>
                  <th>{scope === 'daily' ? 'Attempts' : 'Games Won'}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.rank}>
                    <td style={{ color: r.rank <= 3 ? 'var(--lime)' : 'var(--text)', fontWeight: 700 }}>#{r.rank}</td>
                    <td>{r.player}</td>
                    <td><strong>{scope === 'daily' ? r.score : r.totalScore}</strong></td>
                    <td>{scope === 'daily' ? r.attemptsUsed : r.gamesWon}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}

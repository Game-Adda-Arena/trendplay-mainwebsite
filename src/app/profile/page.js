'use client';

import { useEffect, useState } from 'react';
import { readLocalProgress, updateLocalDisplayName } from '@/lib/storage';
import { getBrowserSupabase, isSupabaseEnabled } from '@/lib/supabase';
import { getGameBySlug } from '@/lib/games';

export default function ProfilePage() {
  const [progress, setProgress] = useState(null);
  const [nameInput, setNameInput] = useState('');
  const [email, setEmail] = useState('');
  const [authUser, setAuthUser] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const local = readLocalProgress();
    setProgress(local);
    setNameInput(local.displayName);

    const sb = getBrowserSupabase();
    if (sb) {
      sb.auth.getUser().then(({ data }) => setAuthUser(data?.user || null));
    }
  }, []);

  function saveName(e) {
    e.preventDefault();
    const updated = updateLocalDisplayName(nameInput);
    setProgress(updated);
    setNotice('Display name updated locally.');
  }

  async function handleGuestCloud() {
    const sb = getBrowserSupabase();
    if (!sb) {
      setNotice('Configure Supabase env variables to enable cloud sync.');
      return;
    }
    const { data, error } = await sb.auth.signInAnonymously();
    if (error) setNotice(error.message);
    else {
      setAuthUser(data.user);
      setNotice('Anonymous cloud identity created. You can link an email or Google account later to keep progress across devices.');
    }
  }

  async function handleLinkEmail(e) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) return;
    const sb = getBrowserSupabase();
    if (!sb) {
      setNotice('Configure Supabase env variables to link an account.');
      return;
    }
    const { error } = authUser?.is_anonymous
      ? await sb.auth.updateUser({ email: cleaned })
      : await sb.auth.signInWithOtp({ email: cleaned });
    setNotice(error ? error.message : 'Verification link sent to your email.');
  }

  async function handleGoogleLink() {
    const sb = getBrowserSupabase();
    if (!sb) return;
    const { error } = authUser?.is_anonymous
      ? await sb.auth.linkIdentity({ provider: 'google' })
      : await sb.auth.signInWithOAuth({ provider: 'google' });
    if (error) setNotice(error.message);
  }

  async function handleSignOut() {
    const sb = getBrowserSupabase();
    if (!sb) return;
    await sb.auth.signOut();
    setAuthUser(null);
    setNotice('Signed out. Local guest progress remains in this browser.');
  }

  const winRate = progress?.totalGames
    ? Math.round((progress.totalWins / progress.totalGames) * 100)
    : 0;

  return (
    <section className="section">
      <div className="container">
        <span className="eyebrow">Guest-First Identity</span>
        <h1 className="hero-title" style={{ fontSize: 'clamp(2rem, 3.8vw, 2.8rem)', marginTop: 12 }}>
          Player Dashboard
        </h1>

        <div className="stats-row" style={{ marginTop: 22, marginBottom: 24 }}>
          <div className="stat-box"><div className="stat-value">{progress?.totalGames ?? 0}</div><div className="stat-label">Games Played</div></div>
          <div className="stat-box"><div className="stat-value">{progress?.totalWins ?? 0}</div><div className="stat-label">Wins</div></div>
          <div className="stat-box"><div className="stat-value">{winRate}%</div><div className="stat-label">Win Rate</div></div>
          <div className="stat-box"><div className="stat-value">{progress?.totalScore ?? 0}</div><div className="stat-label">Local Score</div></div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
          <div className="panel">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 10 }}>Local Guest Profile</h2>
            <p className="muted" style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>
              Guest progress is stored in this browser’s <code>localStorage</code>. Clearing browser data resets local-only stats until linked to a cloud account.
            </p>
            <form onSubmit={saveName} style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <input className="input" maxLength={32} value={nameInput} onChange={(e) => setNameInput(e.target.value)} aria-label="Display name" />
              <button type="submit" className="btn btn-secondary">Save</button>
            </form>
          </div>

          <div className="panel">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 10 }}>Optional Cloud Sync</h2>
            {authUser ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                <p className="muted" style={{ fontSize: '0.9rem', margin: 0 }}>
                  Signed in as <strong>{authUser.email || `Guest (${authUser.id.slice(0, 8)})`}</strong>
                  {authUser.is_anonymous ? ' (Anonymous)' : ' (Linked)'}
                </p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut}>Sign Out</button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleGuestCloud}>
                  Enable Anonymous Cloud Identity
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleGoogleLink} disabled={!isSupabaseEnabled()}>
                  Continue with Google
                </button>
              </div>
            )}
            <form onSubmit={handleLinkEmail} style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-label="Email for account linking" />
              <button type="submit" className="btn btn-secondary" disabled={!isSupabaseEnabled()}>Link</button>
            </form>
          </div>
        </div>

        {notice && <p style={{ color: 'var(--lime)', marginTop: 14 }}>{notice}</p>}

        <div className="panel table-wrap" style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>Recent Local Activity</h2>
          {progress?.history?.length ? (
            <table className="data-table">
              <thead>
                <tr><th>Game</th><th>Outcome</th><th>Score</th><th>Played</th></tr>
              </thead>
              <tbody>
                {progress.history.slice(0, 10).map((item, i) => (
                  <tr key={i}>
                    <td>{getGameBySlug(item.slug)?.title || item.slug}</td>
                    <td style={{ color: item.won ? 'var(--lime)' : 'var(--muted)' }}>{item.won ? 'Won' : 'Completed'}</td>
                    <td>{item.score}</td>
                    <td className="muted">{new Date(item.at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="muted" style={{ margin: 0 }}>Play any game to start tracking stats here.</p>
          )}
        </div>
      </div>
    </section>
  );
}

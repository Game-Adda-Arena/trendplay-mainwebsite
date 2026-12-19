'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  PRESET_AVATARS,
  clearLocalProgress,
  generateRandomGuestUsername,
  readLocalProgress,
  updateLocalProfileDetails
} from '@/lib/storage';
import { getBrowserSupabase, isSupabaseEnabled } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';
import { getGameBySlug } from '@/lib/games';

export default function ProfilePage() {
  const [progress, setProgress] = useState(null);
  const [cloudProfile, setCloudProfile] = useState(null);
  const [cloudStats, setCloudStats] = useState([]);
  const [nameInput, setNameInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [genderInput, setGenderInput] = useState('');
  const [avatarInput, setAvatarInput] = useState('🎮');
  const [email, setEmail] = useState('');
  const [authUser, setAuthUser] = useState(null);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [pendingGuestUsername, setPendingGuestUsername] = useState('');
  const [notice, setNotice] = useState('');

  const syncCloudProfile = useCallback(async (session) => {
    if (!session?.access_token) {
      setCloudProfile(null);
      setCloudStats([]);
      return;
    }
    try {
      const res = await apiFetch('/api/profile', { token: session.access_token });
      if (res?.profile) {
        setCloudProfile(res.profile);
        if (res.profile.display_name) setNameInput(res.profile.display_name);
        if (res.profile.username) setUsernameInput(res.profile.username);
        if (res.profile.avatar_url) setAvatarInput(res.profile.avatar_url);
      }
      if (Array.isArray(res?.stats)) setCloudStats(res.stats);
    } catch {
      // Backend optional in local-only mode
    }
  }, []);

  useEffect(() => {
    const local = readLocalProgress();
    setProgress(local);
    setNameInput(local.displayName || 'Guest Player');
    setUsernameInput(local.username || '');
    setAgeInput(local.age || '');
    setGenderInput(local.gender || '');
    setAvatarInput(local.avatar || '🎮');

    const sb = getBrowserSupabase();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      const s = data?.session || null;
      setAuthUser(s?.user || null);
      if (s?.user?.user_metadata) {
        if (s.user.user_metadata.age) setAgeInput(String(s.user.user_metadata.age));
        if (s.user.user_metadata.gender) setGenderInput(String(s.user.user_metadata.gender));
      }
      if (s) syncCloudProfile(s);
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        const fresh = clearLocalProgress();
        setAuthUser(null);
        setCloudProfile(null);
        setCloudStats([]);
        setProgress(fresh);
        setNameInput('Guest Player');
        setUsernameInput('');
        setAgeInput('');
        setGenderInput('');
        setAvatarInput('🎮');
        return;
      }
      setAuthUser(session?.user || null);
      syncCloudProfile(session);
    });
    return () => sub?.subscription?.unsubscribe();
  }, [syncCloudProfile]);

  async function saveProfile(e) {
    e.preventDefault();
    const cleanedUsername = usernameInput.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || generateRandomGuestUsername();
    setUsernameInput(cleanedUsername);

    const updated = updateLocalProfileDetails({
      displayName: nameInput,
      username: cleanedUsername,
      age: ageInput,
      gender: genderInput,
      avatar: avatarInput,
      onboarded: true
    });
    setProgress(updated);

    const sb = getBrowserSupabase();
    if (sb) {
      const { data: { session } } = await sb.auth.getSession();
      if (session?.access_token) {
        try {
          await sb.auth.updateUser({
            data: {
              full_name: updated.displayName,
              age: updated.age || null,
              gender: updated.gender || null
            }
          });
          const res = await apiFetch('/api/profile', {
            token: session.access_token,
            method: 'PATCH',
            body: {
              display_name: updated.displayName,
              ...(cleanedUsername.length >= 3 ? { username: cleanedUsername } : {}),
              avatar_url: avatarInput
            }
          });
          if (res?.profile) setCloudProfile(res.profile);
          setNotice('Profile saved and synced to your cloud account!');
          return;
        } catch (err) {
          setNotice(`Saved locally (${err.message}).`);
          return;
        }
      }
    }
    setNotice('Profile saved locally in this browser.');
  }

  function startGuestFlow() {
    const generated = usernameInput || generateRandomGuestUsername();
    setPendingGuestUsername(generated);
    setShowGuestModal(true);
  }

  async function confirmGuestPlay() {
    setShowGuestModal(false);
    const chosenUsername = pendingGuestUsername || generateRandomGuestUsername();
    setUsernameInput(chosenUsername);
    const updated = updateLocalProfileDetails({
      displayName: nameInput === 'Guest Player' ? chosenUsername : nameInput,
      username: chosenUsername,
      avatar: avatarInput,
      onboarded: true
    });
    setProgress(updated);
    setNameInput(updated.displayName);

    const sb = getBrowserSupabase();
    if (sb) {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) {
        const { data, error } = await sb.auth.signInAnonymously();
        if (!error && data?.session) {
          setAuthUser(data.user);
          syncCloudProfile(data.session);
          setNotice(`Playing as Guest (@${chosenUsername}). You can link Google anytime to protect your progress!`);
          return;
        }
      }
    }
    setNotice(`Playing as Guest (@${chosenUsername}). Save your Name, Age & Gender below!`);
  }

  async function handleLinkEmail(e) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) return;
    const sb = getBrowserSupabase();
    if (!sb) {
      setNotice('Cloud sync is not configured.');
      return;
    }
    const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/profile` : undefined;
    const { error } = authUser?.is_anonymous
      ? await sb.auth.updateUser({ email: cleaned }, { emailRedirectTo: redirectTo })
      : await sb.auth.signInWithOtp({ email: cleaned, options: { emailRedirectTo: redirectTo } });
    setNotice(error ? error.message : 'Verification link sent to your email.');
  }

  async function handleGoogleLink() {
    setShowGuestModal(false);
    const sb = getBrowserSupabase();
    if (!sb) return;
    const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/profile` : undefined;
    const { error } = authUser?.is_anonymous
      ? await sb.auth.linkIdentity({ provider: 'google', options: { redirectTo } })
      : await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) setNotice(error.message);
  }

  async function handleSignOut() {
    const sb = getBrowserSupabase();
    if (sb) {
      await sb.auth.signOut();
    }
    const fresh = clearLocalProgress();
    setAuthUser(null);
    setCloudProfile(null);
    setCloudStats([]);
    setProgress(fresh);
    setNameInput('Guest Player');
    setUsernameInput('');
    setAgeInput('');
    setGenderInput('');
    setAvatarInput('🎮');
    setNotice('Signed out cleanly.');
  }

  const winRate = progress?.totalGames
    ? Math.round((progress.totalWins / progress.totalGames) * 100)
    : 0;

  const isSignedOutState = !authUser && !progress?.onboarded;

  if (isSignedOutState) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 520 }}>
          <div className="panel" style={{ textAlign: 'center', padding: '32px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <span className="eyebrow" style={{ alignSelf: 'center' }}>Welcome to TRENDPLAY</span>
            <h1 className="hero-title" style={{ fontSize: 'clamp(1.7rem, 4vw, 2.3rem)', margin: 0 }}>
              Sign In or Play as Guest
            </h1>
            <p className="muted" style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.6 }}>
              Save your streaks, avatar, and global leaderboard ranks across devices with Google, or jump straight in as a Guest.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
              <button type="button" className="btn btn-primary" onClick={handleGoogleLink} disabled={!isSupabaseEnabled()}>
                Continue with Google
              </button>
              <button type="button" className="btn btn-secondary" onClick={startGuestFlow}>
                Play as Guest
              </button>
            </div>
            {notice && <p style={{ color: 'var(--lime)', margin: 0, fontSize: '0.88rem' }}>{notice}</p>}
          </div>
        </div>
        {showGuestModal && (
          <div
            role="dialog"
            aria-modal="true"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 120,
              background: 'rgba(7, 6, 11, 0.82)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20
            }}
          >
            <div className="panel" style={{ maxWidth: 440, width: '100%', borderColor: 'var(--amber)' }}>
              <div style={{ color: 'var(--amber)', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
                Guest Mode Warning
              </div>
              <h2 style={{ fontSize: '1.35rem', margin: '0 0 10px' }}>Your Guest Progress May Be Lost</h2>
              <p className="muted" style={{ fontSize: '0.9rem', lineHeight: 1.6, marginBottom: 16 }}>
                We assigned you a guest username <strong style={{ color: 'var(--cyan)' }}>@{pendingGuestUsername}</strong>. Guest scores and streaks are stored only in this browser and can be lost if you clear browser data or switch phones.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button type="button" className="btn btn-primary" onClick={handleGoogleLink} disabled={!isSupabaseEnabled()}>
                  Continue with Google (Save Forever)
                </button>
                <button type="button" className="btn btn-secondary" onClick={confirmGuestPlay}>
                  Continue as Guest Anyway (@{pendingGuestUsername})
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container">
        <span className="eyebrow">Player Identity</span>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginTop: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 58, height: 58, borderRadius: 16, background: '#191626', border: '2px solid var(--cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
              {avatarInput}
            </div>
            <div>
              <h1 className="hero-title" style={{ fontSize: 'clamp(1.7rem, 3.4vw, 2.5rem)', margin: 0 }}>
                {nameInput || 'Player Dashboard'}
              </h1>
              <div className="muted" style={{ fontSize: '0.88rem' }}>
                {usernameInput ? `@${usernameInput}` : 'Choose Google or Guest below'}
                {authUser ? (authUser.is_anonymous ? ' · Guest Cloud Session' : ' · Google / Linked Account') : ''}
              </div>
            </div>
          </div>

          {!authUser || authUser.is_anonymous ? (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={handleGoogleLink} disabled={!isSupabaseEnabled()}>
                Continue with Google
              </button>
              {!authUser && (
                <button type="button" className="btn btn-secondary" onClick={startGuestFlow}>
                  Play as Guest
                </button>
              )}
            </div>
          ) : (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut}>
              Sign Out
            </button>
          )}
        </div>

        <div className="stats-row" style={{ marginTop: 22, marginBottom: 24 }}>
          <div className="stat-box"><div className="stat-value">{progress?.totalGames ?? 0}</div><div className="stat-label">Games Played</div></div>
          <div className="stat-box"><div className="stat-value">{progress?.totalWins ?? 0}</div><div className="stat-label">Wins</div></div>
          <div className="stat-box"><div className="stat-value">{winRate}%</div><div className="stat-label">Win Rate</div></div>
          <div className="stat-box"><div className="stat-value">{progress?.totalScore ?? 0}</div><div className="stat-label">Total Score</div></div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
          <div className="panel">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 10 }}>Customize Player Profile</h2>
            <p className="muted" style={{ fontSize: '0.86rem', marginBottom: 14 }}>
              Set your name, username, age, gender, and avatar. You can update your username or avatar anytime.
            </p>
            <form onSubmit={saveProfile} style={{ display: 'grid', gap: 12 }}>
              <div>
                <div className="muted" style={{ fontSize: '0.78rem', marginBottom: 6 }}>Choose Avatar</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {PRESET_AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      title={av.label}
                      onClick={() => setAvatarInput(av.emoji)}
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 10,
                        border: avatarInput === av.emoji ? '2px solid var(--lime)' : '1px solid var(--border-strong)',
                        background: avatarInput === av.emoji ? 'var(--lime-dim)' : 'var(--bg)',
                        fontSize: '1.35rem',
                        cursor: 'pointer'
                      }}
                    >
                      {av.emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Name</label>
                  <input className="input" maxLength={32} value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="Your Name" />
                </div>
                <div>
                  <label className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Username</label>
                  <input className="input" maxLength={24} value={usernameInput} onChange={(e) => setUsernameInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} placeholder="player_1234" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Age</label>
                  <input className="input" inputMode="numeric" maxLength={3} value={ageInput} onChange={(e) => setAgeInput(e.target.value.replace(/\D/g, ''))} placeholder="Age" />
                </div>
                <div>
                  <label className="muted" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>Gender</label>
                  <select className="input" value={genderInput} onChange={(e) => setGenderInput(e.target.value)}>
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Non-binary">Non-binary</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
              </div>

              <button type="submit" className="btn btn-primary">Save Profile</button>
            </form>
          </div>

          <div className="panel">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 10 }}>Account Sync &amp; Backup</h2>
            {authUser && !authUser.is_anonymous ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(197,243,106,0.08)', border: '1px solid rgba(197,243,106,0.3)' }}>
                  <div style={{ fontWeight: 700, color: 'var(--lime)', fontSize: '0.92rem' }}>Connected &amp; Synced</div>
                  <div className="muted" style={{ fontSize: '0.84rem', marginTop: 4 }}>
                    {authUser.email || 'Google Account'} · {cloudStats.length} game(s) synced to cloud.
                  </div>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut} style={{ alignSelf: 'flex-start' }}>
                  Sign Out
                </button>
              </div>
            ) : (
              <>
                <p className="muted" style={{ fontSize: '0.88rem', lineHeight: 1.55, marginBottom: 14 }}>
                  Link Google or Email so your streaks, leaderboard ranks, and stats never get lost when clearing browser data or switching devices.
                </p>
                <button type="button" className="btn btn-primary" onClick={handleGoogleLink} disabled={!isSupabaseEnabled()} style={{ width: '100%', marginBottom: 14 }}>
                  Continue with Google (Recommended)
                </button>
                <form onSubmit={handleLinkEmail} style={{ display: 'flex', gap: 10 }}>
                  <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Link via email..." aria-label="Email for account linking" />
                  <button type="submit" className="btn btn-secondary" disabled={!isSupabaseEnabled()}>Link</button>
                </form>
              </>
            )}
          </div>
        </div>

        {notice && <p style={{ color: 'var(--lime)', marginTop: 14 }}>{notice}</p>}

        <div className="panel table-wrap" style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>Recent Activity</h2>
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

      {/* Guest Progress Loss Warning Popup */}
      {showGuestModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            background: 'rgba(7, 6, 11, 0.82)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20
          }}
        >
          <div className="panel" style={{ maxWidth: 440, width: '100%', borderColor: 'var(--amber)' }}>
            <div style={{ color: 'var(--amber)', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
              Guest Mode Warning
            </div>
            <h2 style={{ fontSize: '1.35rem', margin: '0 0 10px' }}>Your Guest Progress May Be Lost</h2>
            <p className="muted" style={{ fontSize: '0.9rem', lineHeight: 1.6, marginBottom: 16 }}>
              We assigned you a guest username <strong style={{ color: 'var(--cyan)' }}>@{pendingGuestUsername}</strong>. Guest scores and streaks are stored only in this browser and can be lost if you clear browser data or switch phones.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button type="button" className="btn btn-primary" onClick={handleGoogleLink} disabled={!isSupabaseEnabled()}>
                Continue with Google (Save Forever)
              </button>
              <button type="button" className="btn btn-secondary" onClick={confirmGuestPlay}>
                Continue as Guest Anyway (@{pendingGuestUsername})
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

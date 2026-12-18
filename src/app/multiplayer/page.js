'use client';

import { useState } from 'react';
import { GAMES } from '@/lib/games';
import { getBrowserSupabase, isSupabaseEnabled } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';

export default function MultiplayerPage() {
  const mpGames = GAMES.filter((g) => g.multiplayer);
  const [gameSlug, setGameSlug] = useState(mpGames[0]?.slug || 'shabd-guess');
  const [joinCode, setJoinCode] = useState('');
  const [roomInfo, setRoomInfo] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [presenceCount, setPresenceCount] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function ensureSession() {
    const sb = getBrowserSupabase();
    if (!sb) throw new Error('Supabase Auth is not configured yet (set NEXT_PUBLIC_SUPABASE_URL & ANON KEY).');
    const { data: { session } } = await sb.auth.getSession();
    if (session?.access_token) return { sb, token: session.access_token, userId: session.user.id };
    const { data, error } = await sb.auth.signInAnonymously();
    if (error || !data?.session) throw new Error(error?.message || 'Enable Anonymous Sign-Ins in Supabase Auth.');
    return { sb, token: data.session.access_token, userId: data.session.user.id };
  }

  function joinPresenceChannel(sb, code, userId) {
    const channel = sb.channel(`room:${code}`, { config: { presence: { key: userId } } });
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        setPresenceCount(Object.keys(state).length);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ joinedAt: Date.now() });
        }
      });
  }

  async function handleCreate() {
    setBusy(true);
    setMessage('');
    try {
      const { sb, token, userId } = await ensureSession();
      const res = await apiFetch('/api/multiplayer/rooms', {
        token,
        method: 'POST',
        body: { gameSlug, maxPlayers: 4, totalRounds: 3 }
      });
      setRoomInfo(res.room);
      setIsHost(true);
      joinPresenceChannel(sb, res.room.room_code, userId);
      setMessage(`Room ${res.room.room_code} created. Share this code with friends.`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(e) {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setMessage('Room codes must be 6 letters/digits.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const { sb, token, userId } = await ensureSession();
      const res = await apiFetch(`/api/multiplayer/rooms/${code}/join`, {
        token,
        method: 'POST'
      });
      setRoomInfo(res.room);
      setIsHost(false);
      joinPresenceChannel(sb, res.room.room_code, userId);
      setMessage(`Joined room ${res.room.room_code}.`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleStartMatch() {
    if (!roomInfo?.room_code) return;
    setBusy(true);
    setMessage('');
    try {
      const { token } = await ensureSession();
      const res = await apiFetch(`/api/multiplayer/rooms/${roomInfo.room_code}/start`, {
        token,
        method: 'POST'
      });
      setRoomInfo(res.room);
      setMessage(`Match started! Round ${res.round.round_number} is now live.`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section">
      <div className="container">
        <span className="eyebrow">Supabase Realtime</span>
        <h1 className="hero-title" style={{ fontSize: 'clamp(2rem, 3.8vw, 2.8rem)', marginTop: 12 }}>
          Multiplayer Lobby
        </h1>
        <p className="muted" style={{ maxWidth: 620, marginBottom: 28 }}>
          Supports anonymous guest identities. Room creation, membership, turn ownership, and move sequence anti-replay are validated server-side by <code>gameadda-backend</code>.
        </p>

        {!isSupabaseEnabled() && (
          <div className="panel" style={{ marginBottom: 20, borderColor: 'rgba(245, 184, 65, 0.45)' }}>
            <strong style={{ color: 'var(--amber)' }}>Supabase credentials required for live rooms</strong>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.9rem' }}>
              Set <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and <code>NEXT_PUBLIC_API_URL</code> to enable live room sync.
            </p>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 18 }}>
          <div className="panel">
            <h2 style={{ fontSize: '1.25rem', marginBottom: 14 }}>Host a Room</h2>
            <label className="muted" style={{ fontSize: '0.85rem', display: 'block', marginBottom: 6 }}>Select Multiplayer Game</label>
            <select className="input" value={gameSlug} onChange={(e) => setGameSlug(e.target.value)} style={{ marginBottom: 14 }}>
              {mpGames.map((g) => (
                <option key={g.slug} value={g.slug}>{g.title}</option>
              ))}
            </select>
            <button type="button" className="btn btn-primary" onClick={handleCreate} disabled={busy} style={{ width: '100%' }}>
              {busy ? 'Working...' : 'Create Room Code'}
            </button>
          </div>

          <div className="panel">
            <h2 style={{ fontSize: '1.25rem', marginBottom: 14 }}>Join Existing Room</h2>
            <form onSubmit={handleJoin}>
              <label className="muted" style={{ fontSize: '0.85rem', display: 'block', marginBottom: 6 }}>6-Character Room Code</label>
              <input
                className="input"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="AB12CD"
                style={{ marginBottom: 14, letterSpacing: '0.18em', fontWeight: 700 }}
              />
              <button type="submit" className="btn btn-secondary" disabled={busy} style={{ width: '100%' }}>
                Join Room
              </button>
            </form>
          </div>
        </div>

        {message && (
          <div className="result-banner" style={{ marginTop: 20 }}>
            <strong>{message}</strong>
            {roomInfo && (
              <div className="muted" style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  Active Code: <strong style={{ color: 'var(--lime)', letterSpacing: '0.16em' }}>{roomInfo.room_code}</strong> · Status: {roomInfo.status} · Presence online: {presenceCount}
                </div>
                {isHost && roomInfo.status === 'waiting' && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleStartMatch} disabled={busy}>
                    Start Match (Host)
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

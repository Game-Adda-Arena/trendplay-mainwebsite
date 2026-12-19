'use client';

import { Suspense, useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { GAMES } from '@/lib/games';
import { getBrowserSupabase, isSupabaseEnabled } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';

const MP_GAMES = GAMES.filter((g) => g.multiplayer);

function MultiplayerHubInner() {
  const searchParams = useSearchParams();
  const initialInviteCode = (searchParams.get('code') || '').trim().toUpperCase();
  const paramMode = searchParams.get('mode');
  const paramGame = searchParams.get('game');
  const paramRounds = Number(searchParams.get('rounds') || '0');
  const validParamGame = MP_GAMES.some((g) => g.slug === paramGame) ? paramGame : MP_GAMES[0]?.slug || 'shabd-guess';
  const validParamRounds = [1, 3, 5].includes(paramRounds) ? paramRounds : validParamGame === 'shabd-guess' ? 5 : 3;

  const [tab, setTab] = useState(initialInviteCode || paramMode === 'friends' ? 'friends' : 'live');
  const [gameSlug, setGameSlug] = useState(validParamGame);
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [totalRounds, setTotalRounds] = useState(validParamRounds);
  const [joinCode, setJoinCode] = useState(initialInviteCode);

  // Auth / session identity
  const [userId, setUserId] = useState(null);
  const [token, setToken] = useState(null);

  // Matchmaking state
  const [mmStatus, setMmStatus] = useState('idle'); // idle | queued | matched
  const [mmWaitSecs, setMmWaitSecs] = useState(0);
  const mmTimerRef = useRef(null);

  // Active Room state
  const [roomCode, setRoomCode] = useState('');
  const [roomState, setRoomState] = useState(null);
  const [presenceCount, setPresenceCount] = useState(0);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Live Gameplay state
  const [guessInput, setGuessInput] = useState('');
  const [mpSecretInput, setMpSecretInput] = useState('');
  const [mpGuesses, setMpGuesses] = useState([]);
  const [moveSeq, setMoveSeq] = useState(1);
  const [roundFeedback, setRoundFeedback] = useState('');
  const [reactionPhase, setReactionPhase] = useState('idle');
  const reactionStartRef = useRef(0);
  const reactionTimerRef = useRef(null);

  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const channelRef = useRef(null);
  const pollRef = useRef(null);

  const cleanupChannel = useCallback(() => {
    if (channelRef.current) {
      const sb = getBrowserSupabase();
      if (sb) sb.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupChannel();
      if (mmTimerRef.current) clearInterval(mmTimerRef.current);
      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    };
  }, [cleanupChannel]);

  const ensureSession = useCallback(async () => {
    const sb = getBrowserSupabase();
    if (!sb) throw new Error('Player session service is temporarily unavailable.');
    const { data: { session } } = await sb.auth.getSession();
    if (session?.access_token) {
      setToken(session.access_token);
      setUserId(session.user.id);
      return { sb, accessToken: session.access_token, uid: session.user.id };
    }
    const { data, error } = await sb.auth.signInAnonymously();
    if (error || !data?.session) throw new Error('Unable to start a guest multiplayer session right now. Please sign in or try again.');
    setToken(data.session.access_token);
    setUserId(data.session.user.id);
    return { sb, accessToken: data.session.access_token, uid: data.session.user.id };
  }, []);

  const refreshRoom = useCallback(async (code, accessToken) => {
    try {
      const data = await apiFetch(`/api/multiplayer/rooms/${code}`, { token: accessToken });
      setRoomState(data);
      return data;
    } catch (err) {
      setMessage(err.message);
      return null;
    }
  }, []);

  const subscribeRoom = useCallback((sb, code, uid, accessToken, roomId = null) => {
    cleanupChannel();
    const channel = sb.channel(`room:${code}`, { config: { presence: { key: uid } } });
    const roomFilter = roomId ? { filter: `room_id=eq.${roomId}` } : {};
    const selfFilter = roomId ? { filter: `id=eq.${roomId}` } : {};
    channel
      .on('presence', { event: 'sync' }, () => {
        setPresenceCount(Object.keys(channel.presenceState()).length);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_players', ...roomFilter }, () => refreshRoom(code, accessToken))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'multiplayer_rooms', ...selfFilter }, () => refreshRoom(code, accessToken))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'game_moves', ...roomFilter }, () => refreshRoom(code, accessToken))
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') await channel.track({ joinedAt: Date.now() });
      });
    channelRef.current = channel;
    // Lightweight reconnect safety poll (every 5s while inside active lobby/match)
    pollRef.current = setInterval(() => refreshRoom(code, accessToken), 5000);
  }, [cleanupChannel, refreshRoom]);

  const enterRoom = useCallback(async (code, sb, uid, accessToken) => {
    setRoomCode(code);
    setMoveSeq(1);
    setRoundFeedback('');
    const state = await refreshRoom(code, accessToken);
    subscribeRoom(sb, code, uid, accessToken, state?.room?.id || null);
  }, [refreshRoom, subscribeRoom]);

  // --- LIVE PLAYERS MATCHMAKING ---
  async function handleEnterQueue() {
    setBusy(true);
    setMessage('');
    try {
      const { sb, accessToken, uid } = await ensureSession();
      const res = await apiFetch('/api/multiplayer/matchmaking', {
        token: accessToken,
        method: 'POST',
        body: { gameSlug, maxPlayers, totalRounds }
      });
      if (res.matched && res.roomCode) {
        setMmStatus('matched');
        setMessage(`Match found! Room ${res.roomCode} is live.`);
        await enterRoom(res.roomCode, sb, uid, accessToken);
        return;
      }
      setMmStatus('queued');
      setMmWaitSecs(0);
      setMessage('Searching for compatible live opponent...');
      if (mmTimerRef.current) clearInterval(mmTimerRef.current);
      mmTimerRef.current = setInterval(async () => {
        setMmWaitSecs((s) => s + 3);
        try {
          const check = await apiFetch('/api/multiplayer/matchmaking', { token: accessToken });
          if (check.status === 'matched' && check.roomCode) {
            clearInterval(mmTimerRef.current);
            mmTimerRef.current = null;
            setMmStatus('matched');
            setMessage(`Opponent found! Entering ${check.roomCode}.`);
            await enterRoom(check.roomCode, sb, uid, accessToken);
          } else if (check.status !== 'queued') {
            clearInterval(mmTimerRef.current);
            mmTimerRef.current = null;
            setMmStatus('idle');
          }
        } catch {
          // keep polling cleanly until timeout/cancel
        }
      }, 2500);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelQueue() {
    if (mmTimerRef.current) {
      clearInterval(mmTimerRef.current);
      mmTimerRef.current = null;
    }
    if (token) {
      await apiFetch('/api/multiplayer/matchmaking', { token, method: 'DELETE' }).catch(() => {});
    }
    setMmStatus('idle');
    setMessage('Matchmaking cancelled.');
  }

  // --- PLAY WITH FRIENDS (PRIVATE ROOMS) ---
  async function handleCreateRoom() {
    setBusy(true);
    setMessage('');
    try {
      const { sb, accessToken, uid } = await ensureSession();
      const res = await apiFetch('/api/multiplayer/rooms', {
        token: accessToken,
        method: 'POST',
        body: { gameSlug, maxPlayers, totalRounds, isPrivate: true }
      });
      await enterRoom(res.room.room_code, sb, uid, accessToken);
      setMessage(`Private room ${res.room.room_code} created. Share the invite link below.`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinRoom(e) {
    if (e) e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setMessage('Room codes must be exactly 6 characters.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const { sb, accessToken, uid } = await ensureSession();
      await apiFetch(`/api/multiplayer/rooms/${code}/join`, { token: accessToken, method: 'POST' });
      await enterRoom(code, sb, uid, accessToken);
      setMessage(`Joined room ${code}.`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCopyInvite() {
    if (!roomCode) return;
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const link = `${base}/multiplayer?code=${roomCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      setMessage(`Share this link: ${link}`);
    }
  }

  async function handleToggleReady(nextReady) {
    if (!roomCode || !token) return;
    try {
      await apiFetch(`/api/multiplayer/rooms/${roomCode}/ready`, {
        token,
        method: 'POST',
        body: { isReady: nextReady }
      });
      await refreshRoom(roomCode, token);
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleKick(targetUserId) {
    if (!roomCode || !token) return;
    try {
      await apiFetch(`/api/multiplayer/rooms/${roomCode}/kick`, {
        token,
        method: 'POST',
        body: { targetUserId }
      });
      await refreshRoom(roomCode, token);
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleStartMatch() {
    if (!roomCode || !token) return;
    setBusy(true);
    setMessage('');
    try {
      await apiFetch(`/api/multiplayer/rooms/${roomCode}/start`, { token, method: 'POST' });
      await refreshRoom(roomCode, token);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelRoom() {
    if (!roomCode || !token) return;
    try {
      await apiFetch(`/api/multiplayer/rooms/${roomCode}`, { token, method: 'DELETE' });
      cleanupChannel();
      setRoomCode('');
      setRoomState(null);
      setMessage('Room cancelled.');
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleSubmitMove(payload) {
    const activeRound = roomState?.currentRound?.round_number;
    if (!roomCode || !token || !activeRound) return;
    setBusy(true);
    setRoundFeedback('');
    try {
      const seq = moveSeq;
      const res = await apiFetch(`/api/multiplayer/rooms/${roomCode}/move`, {
        token,
        method: 'POST',
        body: { roundNumber: activeRound, seqNumber: seq, move: payload }
      });
      setMoveSeq(seq + 1);
      setGuessInput('');
      if (res.secretSet) {
        setMpSecretInput('');
        setRoundFeedback('Secret locked! Waiting for opponent to guess...');
        await refreshRoom(roomCode, token);
        return;
      }
      const ev = res.evaluation;
      if (ev?.marks && typeof ev?.exact !== 'number') {
        setMpGuesses((prev) => [...prev, { guess: String(payload.guess || '').toUpperCase(), marks: ev.marks }]);
        setRoundFeedback(`+${res.scoreDelta} pts`);
      } else if (typeof ev?.exact === 'number') {
        setMpGuesses((prev) => [...prev, { guess: String(payload.guess || ''), marks: ev.marks || [], exact: ev.exact, present: ev.present }]);
        setRoundFeedback(`${ev.exact} exact · ${ev.present} misplaced (+${res.scoreDelta} pts)`);
      } else if (ev?.reactionMs) setRoundFeedback(`Recorded ${ev.reactionMs} ms (+${res.scoreDelta} pts)`);
      else setRoundFeedback(res.roundWon ? `Round Won! (+${res.scoreDelta} pts)` : 'Not a match — keep trying!');
      if (res.roundAdvanced) setMpGuesses([]);
      await refreshRoom(roomCode, token);
    } catch (err) {
      setRoundFeedback(err.message);
    } finally {
      setBusy(false);
    }
  }

  function armReaction() {
    const delay = roomState?.currentRound?.prompt_payload?.delayMs || 1800;
    setReactionPhase('waiting');
    clearTimeout(reactionTimerRef.current);
    reactionTimerRef.current = setTimeout(() => {
      reactionStartRef.current = performance.now();
      setReactionPhase('ready');
    }, delay);
  }

  function handleReactionTap() {
    if (reactionPhase === 'idle') return armReaction();
    if (reactionPhase === 'waiting') {
      clearTimeout(reactionTimerRef.current);
      setReactionPhase('idle');
      setRoundFeedback('False start! Wait for Neon Magenta flash.');
      return;
    }
    if (reactionPhase === 'ready') {
      const ms = Math.round(performance.now() - reactionStartRef.current);
      setReactionPhase('idle');
      handleSubmitMove({ reactionMs: ms });
    }
  }

  const room = roomState?.room;
  const players = roomState?.players || [];
  const me = players.find((p) => p.user_id === userId);
  const isHost = Boolean(room && room.host_user_id === userId);
  const roundPrompt = roomState?.currentRound?.prompt_payload;
  const activeSlug = room?.games?.slug;

  return (
    <section className="section">
      <div className="container">
        <span className="eyebrow">Server-Validated Multiplayer</span>
        <h1 className="hero-title" style={{ fontSize: 'clamp(2rem, 3.8vw, 2.8rem)', marginTop: 12 }}>
          Arena Multiplayer
        </h1>
        <p className="muted" style={{ maxWidth: 660, marginBottom: 22 }}>
          Challenge live opponents via automatic matchmaking or host private rooms with shareable invite links. All moves, rounds, scores, and winner standings are validated server-side.
        </p>

        {!isSupabaseEnabled() && (
          <div className="panel" style={{ marginBottom: 20, borderColor: 'rgba(245, 184, 65, 0.45)' }}>
            <strong style={{ color: 'var(--amber)' }}>Supabase credentials required for live matches</strong>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.9rem' }}>
              Ensure <code>.env.local</code> is populated and migrations <code>001–005</code> are applied to your development project.
            </p>
          </div>
        )}

        {!room && (
          <>
            <div className="pills" role="tablist">
              <button type="button" className={`pill${tab === 'live' ? ' active' : ''}`} onClick={() => setTab('live')}>
                Live Players (Matchmaking)
              </button>
              <button type="button" className={`pill${tab === 'friends' ? ' active' : ''}`} onClick={() => setTab('friends')}>
                Play with Friends (Private Room)
              </button>
            </div>

            {tab === 'live' && (
              <div className="panel" style={{ maxWidth: 560 }}>
                <h2 style={{ fontSize: '1.25rem', marginBottom: 14 }}>Find a Live Opponent</h2>
                <div style={{ display: 'grid', gap: 12 }}>
                  <div>
                    <label className="muted" style={{ fontSize: '0.84rem', display: 'block', marginBottom: 6 }}>Game</label>
                    <select className="input" value={gameSlug} onChange={(e) => setGameSlug(e.target.value)}>
                      {MP_GAMES.map((g) => <option key={g.slug} value={g.slug}>{g.title}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label className="muted" style={{ fontSize: '0.84rem', display: 'block', marginBottom: 6 }}>Players</label>
                      <select className="input" value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))}>
                        <option value={2}>1v1 Duel</option>
                        <option value={3}>3 Players</option>
                        <option value={4}>4 Players</option>
                      </select>
                    </div>
                    <div>
                      <label className="muted" style={{ fontSize: '0.84rem', display: 'block', marginBottom: 6 }}>Rounds</label>
                      <select className="input" value={totalRounds} onChange={(e) => setTotalRounds(Number(e.target.value))}>
                        <option value={1}>1 Round</option>
                        <option value={3}>3 Rounds</option>
                        <option value={5}>5 Rounds</option>
                      </select>
                    </div>
                  </div>
                  {mmStatus === 'queued' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <button type="button" className="btn btn-secondary" onClick={handleCancelQueue}>
                        Cancel Queue ({mmWaitSecs}s)
                      </button>
                      {mmWaitSecs >= 15 && (
                        <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <span className="muted" style={{ fontSize: '0.82rem' }}>
                            No live opponent joined yet. You can keep waiting or jump right in:
                          </span>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => { handleCancelQueue(); setTab('friends'); }}
                            >
                              Create Friend Room
                            </button>
                            <Link href={`/games/${gameSlug}`} className="btn btn-secondary btn-sm">
                              Play Solo / vs Bot →
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={handleEnterQueue} disabled={busy}>
                      {busy ? 'Joining Queue...' : 'Find Live Match'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {tab === 'friends' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 18 }}>
                <div className="panel">
                  <h2 style={{ fontSize: '1.25rem', marginBottom: 14 }}>Create Private Room</h2>
                  <div style={{ display: 'grid', gap: 12 }}>
                    <select className="input" value={gameSlug} onChange={(e) => setGameSlug(e.target.value)}>
                      {MP_GAMES.map((g) => <option key={g.slug} value={g.slug}>{g.title}</option>)}
                    </select>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <select className="input" value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))}>
                        <option value={2}>Max 2</option>
                        <option value={4}>Max 4</option>
                        <option value={6}>Max 6</option>
                      </select>
                      <select className="input" value={totalRounds} onChange={(e) => setTotalRounds(Number(e.target.value))}>
                        <option value={1}>1 Round</option>
                        <option value={3}>3 Rounds</option>
                        <option value={5}>5 Rounds</option>
                      </select>
                    </div>
                    <button type="button" className="btn btn-primary" onClick={handleCreateRoom} disabled={busy}>
                      Create Room & Invite Link
                    </button>
                  </div>
                </div>

                <div className="panel">
                  <h2 style={{ fontSize: '1.25rem', marginBottom: 14 }}>Join via Code or Invite Link</h2>
                  <form onSubmit={handleJoinRoom} style={{ display: 'grid', gap: 12 }}>
                    <input
                      className="input"
                      maxLength={6}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="AB12CD"
                      style={{ letterSpacing: '0.18em', fontWeight: 700 }}
                    />
                    <button type="submit" className="btn btn-secondary" disabled={busy}>
                      Join Private Room
                    </button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}

        {message && <p style={{ color: 'var(--lime)', marginTop: 14 }}>{message}</p>}

        {/* ACTIVE LOBBY / LIVE MATCH / RESULTS */}
        {room && (
          <div className="panel" style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 18 }}>
              <div>
                <div className="game-badges" style={{ marginBottom: 6 }}>
                  <span className="badge badge-lime">{room.status.toUpperCase()}</span>
                  <span className="badge">{room.games?.title}</span>
                  <span className="badge">Online: {presenceCount}</span>
                </div>
                <h2 style={{ fontSize: '1.6rem' }}>
                  Room <span style={{ color: 'var(--lime)', letterSpacing: '0.14em' }}>{room.room_code}</span>
                </h2>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyInvite}>
                  {copiedInvite ? 'Invite Link Copied!' : 'Copy Invite Link'}
                </button>
                {room.status === 'waiting' && isHost && (
                  <>
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleStartMatch} disabled={busy}>
                      Start Match
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleCancelRoom}>
                      Cancel
                    </button>
                  </>
                )}
                {room.status === 'waiting' && !isHost && me && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handleToggleReady(!me.is_ready)}>
                    {me.is_ready ? 'Set Unready' : 'Mark Ready'}
                  </button>
                )}
              </div>
            </div>

            {/* Player Roster */}
            <div className="table-wrap" style={{ marginBottom: 20 }}>
              <table className="data-table">
                <thead>
                  <tr><th>Player</th><th>Role</th><th>Status</th><th>Score</th>{isHost && room.status === 'waiting' && <th />}</tr>
                </thead>
                <tbody>
                  {players.map((p) => (
                    <tr key={p.user_id}>
                      <td><strong>{p.display_name}</strong>{p.user_id === userId ? ' (You)' : ''}</td>
                      <td>{p.is_host ? 'Host' : 'Player'}</td>
                      <td style={{ color: p.is_ready ? 'var(--lime)' : 'var(--muted)' }}>{p.is_ready ? 'Ready' : 'Waiting'}</td>
                      <td><strong>{p.score}</strong></td>
                      {isHost && room.status === 'waiting' && (
                        <td>
                          {!p.is_host && (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleKick(p.user_id)}>
                              Kick
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* LIVE GAMEPLAY STAGE */}
            {room.status === 'active' && roundPrompt && (
              <div className="result-banner" style={{ marginTop: 0 }}>
                <div className="muted" style={{ fontSize: '0.84rem', marginBottom: 8 }}>
                  Round {room.current_round} of {room.total_rounds}
                </div>

                {(roundPrompt.type === 'word' || roundPrompt.type === 'lock-code') && (
                  <div>
                    {mpGuesses.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                        {mpGuesses.map((g, gi) => (
                          <div key={gi} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {g.guess.split('').map((ch, ci) => (
                                <div key={ci} className={`tile tile-${g.marks?.[ci] || 'absent'}`} style={{ width: 34, height: 38, fontSize: '0.95rem' }}>{ch}</div>
                              ))}
                            </div>
                            {typeof g.exact === 'number' && (
                              <span className="muted" style={{ fontSize: '0.8rem' }}>{g.exact} exact · {g.present} misplaced</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {roundPrompt.setterId && !roundPrompt.secretReady ? (
                      roundPrompt.setterId === userId ? (
                        <form
                          onSubmit={(e) => { e.preventDefault(); handleSubmitMove({ action: 'set_secret', secret: mpSecretInput }); }}
                          style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
                        >
                          <input
                            className="input"
                            maxLength={roundPrompt.length}
                            value={mpSecretInput}
                            onChange={(e) => setMpSecretInput(roundPrompt.type === 'lock-code' ? e.target.value.replace(/\D/g, '') : e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
                            placeholder={roundPrompt.type === 'lock-code' ? 'Set 4-digit PIN for opponent' : 'Set 5-letter word for opponent'}
                            style={{ flex: 1, minWidth: 200 }}
                          />
                          <button type="submit" className="btn btn-primary" disabled={busy}>Set Secret</button>
                        </form>
                      ) : (
                        <p className="muted" style={{ margin: 0 }}>Waiting for opponent to set the secret for this round...</p>
                      )
                    ) : roundPrompt.setterId === userId ? (
                      <p className="muted" style={{ margin: 0 }}>Your secret is locked! Opponent is guessing now.</p>
                    ) : (
                      <form
                        onSubmit={(e) => { e.preventDefault(); handleSubmitMove({ guess: guessInput }); }}
                        style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
                      >
                        <input
                          className="input"
                          maxLength={roundPrompt.length}
                          value={guessInput}
                          onChange={(e) => setGuessInput(roundPrompt.type === 'lock-code' ? e.target.value.replace(/\D/g, '') : e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
                          placeholder={roundPrompt.hint}
                          style={{ flex: 1, minWidth: 200 }}
                        />
                        <button type="submit" className="btn btn-primary" disabled={busy}>Submit</button>
                      </form>
                    )}
                  </div>
                )}

                {roundPrompt.type === 'choice' && (
                  <div>
                    <div style={{ fontSize: '3rem', textAlign: 'center', marginBottom: 14 }}>{roundPrompt.emojis}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
                      {roundPrompt.options.map((opt) => (
                        <button key={opt} type="button" className="btn btn-secondary" onClick={() => handleSubmitMove({ guess: opt })} disabled={busy}>
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {roundPrompt.type === 'flag' && (
                  <div>
                    <div style={{ width: 220, height: 136, margin: '0 auto 14px', display: 'flex', flexDirection: roundPrompt.dir === 'h' ? 'column' : 'row', borderRadius: 10, overflow: 'hidden' }}>
                      {roundPrompt.stripes.map((c, i) => <div key={i} style={{ flex: 1, background: c }} />)}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
                      {roundPrompt.options.map((opt) => (
                        <button key={opt} type="button" className="btn btn-secondary" onClick={() => handleSubmitMove({ guess: opt })} disabled={busy}>
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {roundPrompt.type === 'reaction' && (
                  <button
                    type="button"
                    onClick={handleReactionTap}
                    style={{
                      width: '100%',
                      minHeight: 160,
                      borderRadius: 14,
                      border: '1px solid var(--border-strong)',
                      background: reactionPhase === 'ready' ? 'var(--lime)' : '#141616',
                      color: reactionPhase === 'ready' ? '#080909' : 'var(--text)',
                      fontFamily: 'var(--font-space-grotesk)',
                      fontSize: '1.4rem',
                      fontWeight: 700
                    }}
                  >
                    {reactionPhase === 'ready' ? 'STRIKE NOW!' : reactionPhase === 'waiting' ? 'HOLD FOR NEON...' : 'TAP TO ARM ROUND'}
                  </button>
                )}

                {roundFeedback && <p style={{ marginTop: 12, marginBottom: 0, color: 'var(--lime)' }}>{roundFeedback}</p>}
                {activeSlug && <p className="muted" style={{ fontSize: '0.78rem', marginTop: 8, marginBottom: 0 }}>Moves validated server-side for {activeSlug}.</p>}
              </div>
            )}

            {/* FINAL MATCH STANDINGS */}
            {room.status === 'finished' && roomState?.matchResult && (
              <div className="result-banner">
                <h3 style={{ color: 'var(--lime)', marginBottom: 10 }}>MATCH COMPLETE — FINAL STANDINGS</h3>
                <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
                  {(roomState.matchResult.standings || []).map((s) => (
                    <li key={s.userId}>
                      <strong>{s.displayName}</strong> — {s.score} pts {s.rank === 1 ? '👑' : ''}
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 14 }}
                  onClick={() => { cleanupChannel(); setRoomCode(''); setRoomState(null); setMmStatus('idle'); }}
                >
                  Back to Lobby
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default function MultiplayerPage() {
  return (
    <Suspense fallback={<section className="section"><div className="container"><p className="muted">Loading Arena Lobby...</p></div></section>}>
      <MultiplayerHubInner />
    </Suspense>
  );
}

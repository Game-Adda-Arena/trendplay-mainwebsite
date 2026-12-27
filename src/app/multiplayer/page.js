'use client';

import { Suspense, useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { GAMES } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';
import { getBrowserSupabase, isSupabaseEnabled } from '@/lib/supabase';
import { apiFetch } from '@/lib/api';
import Icon from '@/components/Icon';
import { cardImageSrc, cardImageAlt, cardBackSrc } from '@/lib/jackarooCardArt';

const MP_GAMES = GAMES.filter((g) => g.multiplayer);
const BOT_OPPONENTS = ['Aarav_99', 'DiyaPlays', 'Kabir_X', 'Rohan_Pro', 'MeeraLive'];
const REACTION_ITEMS = [
  { emoji: '👏', icon: 'react-clap', label: 'Clap' },
  { emoji: '🔥', icon: 'ui-streak', label: 'Fire' },
  { emoji: '😂', icon: 'react-laugh', label: 'Laugh' },
  { emoji: '😮', icon: 'react-wow', label: 'Wow' },
  { emoji: '❤️', icon: 'react-heart', label: 'Heart' }
];

function MultiplayerHubInner() {
  const searchParams = useSearchParams();
  const initialInviteCode = (searchParams.get('code') || '').trim().toUpperCase();
  const paramMode = searchParams.get('mode');
  const paramGame = searchParams.get('game');
  const paramRounds = Number(searchParams.get('rounds') || '0');
  const validParamGame = MP_GAMES.some((g) => g.slug === paramGame) ? paramGame : MP_GAMES[0]?.slug || 'shabd-guess';
  const validParamRounds = [1, 3, 5].includes(paramRounds) ? paramRounds : validParamGame === 'shabd-guess' ? 5 : 3;

  const [tab, setTab] = useState(initialInviteCode || paramMode === 'friends' ? 'friends' : 'live');
  const [mpStep, setMpStep] = useState(paramGame && paramMode ? 3 : paramGame ? 2 : 1);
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
  const [allowSpectators, setAllowSpectators] = useState(true);
  const [publicRooms, setPublicRooms] = useState([]);
  const [spectating, setSpectating] = useState(false);
  const [nextGameSlug, setNextGameSlug] = useState(validParamGame);
  const [roundSecsLeft, setRoundSecsLeft] = useState(null);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [botName] = useState(() => BOT_OPPONENTS[Math.floor(Math.random() * BOT_OPPONENTS.length)]);

  // Live Gameplay state
  const [guessInput, setGuessInput] = useState('');
  const [mpSecretInput, setMpSecretInput] = useState('');
  const [mpLockVariant, setMpLockVariant] = useState('4digit');
  const [npatInputs, setNpatInputs] = useState({ name: '', place: '', animal: '', thing: '' });
  const [imposterHintInput, setImposterHintInput] = useState('');
  const [flIndustry, setFlIndustry] = useState('bollywood');
  const [flStart, setFlStart] = useState({ id: 20453, title: '3 Idiots', year: '2009', posterUrl: null });
  const [flTarget, setFlTarget] = useState({ id: 64473, title: 'Zindagi Na Milegi Dobara', year: '2011', posterUrl: null });
  const [flSlot, setFlSlot] = useState('start');
  const [flQuery, setFlQuery] = useState('');
  const [flResults, setFlResults] = useState([]);
  const [flCast, setFlCast] = useState([]);
  const [flDirectors, setFlDirectors] = useState([]);
  const [flProducers, setFlProducers] = useState([]);
  const [flMusic, setFlMusic] = useState([]);
  const [flGenres, setFlGenres] = useState([]);
  const [flCreditTab, setFlCreditTab] = useState('cast');
  const [flCredits, setFlCredits] = useState([]);
  const [flFilter, setFlFilter] = useState('');
  const [flLoading, setFlLoading] = useState(false);
  const [mpGuesses, setMpGuesses] = useState([]);
  const [liveTyping, setLiveTyping] = useState(null);
  const [moveSeq, setMoveSeq] = useState(1);
  const [roundFeedback, setRoundFeedback] = useState('');
  const [roundSummaryModal, setRoundSummaryModal] = useState(null);
  const roundSummaryTimerRef = useRef(null);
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
      if (roundSummaryTimerRef.current) clearTimeout(roundSummaryTimerRef.current);
    };
  }, [cleanupChannel]);

  const showRoundSummary = useCallback((summary) => {
    if (!summary) return;
    setRoundSummaryModal(summary);
    if (roundSummaryTimerRef.current) clearTimeout(roundSummaryTimerRef.current);
    roundSummaryTimerRef.current = setTimeout(() => {
      setRoundSummaryModal(null);
    }, 4500);
  }, []);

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

  const refreshRoom = useCallback(async (code, accessToken, isSpec = false) => {
    try {
      const qs = isSpec ? '?spectate=1' : '';
      const data = await apiFetch(`/api/multiplayer/rooms/${code}${qs}`, { token: accessToken });
      setRoomState(data);
      if (Array.isArray(data?.moves)) {
        setMpGuesses(
          data.moves
            .filter((m) => m.guess)
            .map((m) => ({ guess: String(m.guess), marks: m.marks || [], exact: m.exact }))
        );
        const maxSeq = data.moves.reduce((mx, m) => Math.max(mx, Number(m.seqNumber || 0)), 0);
        setMoveSeq(maxSeq + 1);
      }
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
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_players', ...roomFilter }, () => refreshRoom(code, accessToken, spectating))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'multiplayer_rooms', ...selfFilter }, () => refreshRoom(code, accessToken, spectating))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'game_moves', ...roomFilter }, () => {
        setLiveTyping(null);
        refreshRoom(code, accessToken, spectating);
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (!payload || payload.uid === uid) return;
        setLiveTyping({ uid: payload.uid, text: String(payload.text || '') });
      })
      .on('broadcast', { event: 'reaction' }, ({ payload }) => {
        if (!payload?.emoji && !payload?.icon) return;
        const rid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setFloatingReactions((prev) => [...prev.slice(-7), { id: rid, emoji: payload.emoji, icon: payload.icon, sender: payload.sender }]);
        setTimeout(() => {
          setFloatingReactions((prev) => prev.filter((item) => item.id !== rid));
        }, 2500);
      })
      .on('broadcast', { event: 'round_summary' }, ({ payload }) => {
        if (payload) showRoundSummary(payload);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') await channel.track({ joinedAt: Date.now() });
      });
    channelRef.current = channel;
    // Lightweight reconnect safety poll (every 5s while inside active lobby/match)
    pollRef.current = setInterval(() => refreshRoom(code, accessToken, spectating), 5000);
  }, [cleanupChannel, refreshRoom, spectating]);

  useEffect(() => {
    const exp = roomState?.currentRound?.prompt_payload?.expiresAt;
    if (!exp || roomState?.room?.status !== 'active') {
      setRoundSecsLeft(null);
      return undefined;
    }
    const update = () => setRoundSecsLeft(Math.max(0, Math.floor((new Date(exp).getTime() - Date.now()) / 1000)));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [roomState?.currentRound?.prompt_payload?.expiresAt, roomState?.room?.status]);

  const timeoutSentKeyRef = useRef('');
  useEffect(() => {
    if (roundSecsLeft !== 0 || spectating || !roomCode || !token || roomState?.room?.status !== 'active') return;
    const roundNum = roomState?.currentRound?.round_number;
    const prompt = roomState?.currentRound?.prompt_payload;
    if (!roundNum || !prompt?.expiresAt) return;
    const key = `${roomCode}:${roundNum}:${prompt.phase || ''}:${prompt.expiresAt}`;
    if (timeoutSentKeyRef.current === key) return;
    timeoutSentKeyRef.current = key;
    const action = prompt.type === 'npat' || prompt.type === 'imposter' ? 'advance_phase' : 'timeout';
    apiFetch(`/api/multiplayer/rooms/${roomCode}/move`, {
      token,
      method: 'POST',
      body: { roundNumber: roundNum, seqNumber: moveSeq + 100, move: { action } }
    })
      .then((res) => {
        if (res?.roundSummary && !res?.matchFinished) {
          showRoundSummary(res.roundSummary);
          channelRef.current?.send({ type: 'broadcast', event: 'round_summary', payload: res.roundSummary });
        }
        return refreshRoom(roomCode, token, false);
      })
      .catch(() => {});
  }, [roundSecsLeft, spectating, roomCode, token, roomState, moveSeq, refreshRoom]);

  const flPrompt = roomState?.currentRound?.prompt_payload;
  const flLastNode = flPrompt?.type === 'film-link' && flPrompt?.secretReady ? flPrompt.path?.[flPrompt.path.length - 1] : null;
  useEffect(() => {
    if (!flLastNode) return;
    let active = true;
    setFlLoading(true);
    setFlFilter('');
    if (flLastNode.type === 'movie') {
      apiFetch(`/api/tmdb/search?type=credits&id=${flLastNode.id}`)
        .then((d) => {
          if (!active) return;
          setFlCast(d?.cast || []);
          setFlDirectors(d?.directors || []);
          setFlProducers(d?.producers || []);
          setFlMusic(d?.music || []);
          setFlGenres(d?.movie?.genres || []);
          setFlCreditTab('cast');
        })
        .catch(() => {
          if (!active) return;
          setFlCast([]);
          setFlDirectors([]);
          setFlProducers([]);
          setFlMusic([]);
          setFlGenres([]);
        })
        .finally(() => { if (active) setFlLoading(false); });
    } else {
      apiFetch(`/api/tmdb/search?type=person_credits&id=${flLastNode.id}`)
        .then((d) => { if (active) setFlCredits(d?.credits || []); })
        .catch(() => { if (active) setFlCredits([]); })
        .finally(() => { if (active) setFlLoading(false); });
    }
    return () => { active = false; };
  }, [flLastNode?.type, flLastNode?.id]);

  const enterRoom = useCallback(async (code, sb, uid, accessToken) => {
    setRoomCode(code);
    setMoveSeq(1);
    setRoundFeedback('');
    const state = await refreshRoom(code, accessToken);
    subscribeRoom(sb, code, uid, accessToken, state?.room?.id || null);
  }, [refreshRoom, subscribeRoom]);

  useEffect(() => {
    if (!initialInviteCode || !/^[A-Z0-9]{6}$/.test(initialInviteCode) || roomCode) return;
    let active = true;
    (async () => {
      setBusy(true);
      try {
        const { sb, accessToken, uid } = await ensureSession();
        await apiFetch(`/api/multiplayer/rooms/${initialInviteCode}/join`, { token: accessToken, method: 'POST' });
        if (active) {
          await enterRoom(initialInviteCode, sb, uid, accessToken);
          setMessage(`Joined room ${initialInviteCode}! Tap Mark Ready when set.`);
        }
      } catch (err) {
        if (active) setMessage(err.message);
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => { active = false; };
  }, [initialInviteCode, roomCode, ensureSession, enterRoom]);

  useEffect(() => {
    if (roomCode) return;
    apiFetch('/api/multiplayer/rooms')
      .then((res) => { if (Array.isArray(res?.rooms)) setPublicRooms(res.rooms); })
      .catch(() => {});
  }, [roomCode, tab]);

  async function handleSpectateRoom(code) {
    setBusy(true);
    setMessage('');
    try {
      const { sb, accessToken, uid } = await ensureSession();
      setSpectating(true);
      setRoomCode(code);
      const data = await refreshRoom(code, accessToken, true);
      subscribeRoom(sb, code, uid, accessToken, data?.room?.id || null);
      setMessage(`Spectating live room ${code}.`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSwitchGame() {
    if (!roomCode || !token) return;
    setBusy(true);
    try {
      await apiFetch(`/api/multiplayer/rooms/${roomCode}`, {
        token,
        method: 'PATCH',
        body: { gameSlug: nextGameSlug, totalRounds }
      });
      setMpGuesses([]);
      await refreshRoom(roomCode, token, false);
      setMessage(`Switched Game Room to ${nextGameSlug}! Ready up to start.`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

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
        body: { gameSlug, maxPlayers, totalRounds, isPrivate: !allowSpectators }
      });
      setSpectating(false);
      await enterRoom(res.room.room_code, sb, uid, accessToken);
      setMessage(`Game room ${res.room.room_code} created. Share the invite link below.`);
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
      setLiveTyping(null);
      channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { uid: userId, text: '' } });
      if (res.secretSet) {
        setMpSecretInput('');
        setRoundFeedback('Secret locked! Waiting for opponent to guess...');
        await refreshRoom(roomCode, token);
        return;
      }
      const ev = res.evaluation;
      if (ev?.marks && typeof ev?.exact !== 'number') {
        setRoundFeedback(`+${res.scoreDelta} pts`);
      } else if (typeof ev?.exact === 'number') {
        setRoundFeedback(`${ev.exact}/4 right spot (+${res.scoreDelta} pts)`);
      } else if (ev?.reactionMs) setRoundFeedback(`Recorded ${ev.reactionMs} ms (+${res.scoreDelta} pts)`);
      else setRoundFeedback(res.roundWon ? `Round Won! (+${res.scoreDelta} pts)` : 'Not a match — keep trying!');
      if (res.roundAdvanced) {
        setMpGuesses([]);
        if (res.roundSummary && !res.matchFinished) {
          showRoundSummary(res.roundSummary);
          channelRef.current?.send({ type: 'broadcast', event: 'round_summary', payload: res.roundSummary });
        }
      }
      await refreshRoom(roomCode, token, spectating);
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

  // Physical keyboard support for Multiplayer Word & Lock Code rounds
  useEffect(() => {
    if (room?.status !== 'active' || !roundPrompt || roundSummaryModal || spectating) return undefined;
    if (roundPrompt.type !== 'word' && roundPrompt.type !== 'lock-code') return undefined;
    if (roundPrompt.setterId === userId || (roundPrompt.setterId && !roundPrompt.secretReady)) return undefined;

    const targetLen = roundPrompt.type === 'lock-code' ? (roundPrompt.length === 3 || roundPrompt.variant === '3digit' ? 3 : 4) : 5;
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = String(e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Enter') {
        e.preventDefault();
        if (guessInput.length === targetLen && !busy) {
          handleSubmitMove({ guess: guessInput });
        }
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        setGuessInput((prev) => {
          const next = prev.slice(0, -1);
          channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { uid: userId, text: next } });
          return next;
        });
        return;
      }
      if (roundPrompt.type === 'word' && /^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        setGuessInput((prev) => {
          if (prev.length >= targetLen) return prev;
          const next = prev + e.key.toUpperCase();
          channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { uid: userId, text: next } });
          return next;
        });
      } else if (roundPrompt.type === 'lock-code' && /^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setGuessInput((prev) => {
          if (prev.length >= targetLen) return prev;
          const next = prev + e.key;
          channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { uid: userId, text: next } });
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.status, roundPrompt, roundSummaryModal, spectating, userId, guessInput, busy]);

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
          <div className="tp-mp-layout">
            <div className="tp-mp-main">
              {/* Stepper Bar */}
              <div className="tp-mp-stepper" role="tablist" aria-label="Multiplayer setup steps">
                {[
                  { n: 1, label: '1. Pick a Game' },
                  { n: 2, label: '2. Pick Mode' },
                  { n: 3, label: '3. Players & Rounds' }
                ].map((s) => (
                  <button
                    key={s.n}
                    type="button"
                    role="tab"
                    aria-selected={mpStep === s.n}
                    className={`pill${mpStep === s.n ? ' active' : ''}`}
                    style={{ minHeight: 36, fontSize: '0.82rem' }}
                    onClick={() => setMpStep(s.n)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {mpStep === 1 && (
                <div className="panel">
                  <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>Step 1 · Pick a Multiplayer Game</h2>
                  <div className="tp-mp-games-grid">
                    {MP_GAMES.map((g) => {
                      const active = gameSlug === g.slug;
                      return (
                        <button
                          key={g.slug}
                          type="button"
                          className={`tp-mp-game-card${active ? ' active' : ''}`}
                          onClick={() => {
                            setGameSlug(g.slug);
                            setTotalRounds(g.slug === 'shabd-guess' ? 5 : 3);
                            setMpStep(2);
                          }}
                        >
                          <img
                            src={getStorageAssetUrl(`artwork/games/${g.slug}.webp`)}
                            alt={g.title}
                            width="160"
                            height="100"
                            loading="lazy"
                          />
                          <div style={{ padding: '8px 10px', textAlign: 'left' }}>
                            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{g.title}</div>
                            <div className="muted" style={{ fontSize: '0.72rem' }}>2–4 Players</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {mpStep === 2 && (
                <div className="panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h2 style={{ fontSize: '1.2rem', margin: 0 }}>Step 2 · Choose Mode</h2>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMpStep(1)}>← Change Game</button>
                  </div>
                  <div style={{ display: 'grid', gap: 10 }}>
                    <button
                      type="button"
                      className={`tp-lobby-card is-online`}
                      onClick={() => { setTab('live'); setMpStep(3); }}
                    >
                      <div>
                        <div className="tp-lobby-card-title">Quick Match (Live Players)</div>
                        <div className="tp-lobby-card-sub">Match automatically with a live opponent</div>
                      </div>
                      <span className="tp-lobby-play-tag">Select ›</span>
                    </button>
                    <button
                      type="button"
                      className={`tp-lobby-card is-friends`}
                      onClick={() => { setTab('friends'); setMpStep(3); }}
                    >
                      <div>
                        <div className="tp-lobby-card-title">Play with Friends (Private Room)</div>
                        <div className="tp-lobby-card-sub">Create a 6-letter room code &amp; invite via WhatsApp</div>
                      </div>
                      <span className="tp-lobby-play-tag">Select ›</span>
                    </button>
                  </div>
                </div>
              )}

              {mpStep === 3 && (
                <div className="panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <h2 style={{ fontSize: '1.2rem', margin: 0 }}>
                      Step 3 · {tab === 'live' ? 'Quick Match' : 'Friends Room'} ({MP_GAMES.find((g) => g.slug === gameSlug)?.title})
                    </h2>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMpStep(2)}>← Back</button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                    <div>
                      <label className="muted" style={{ fontSize: '0.82rem', display: 'block', marginBottom: 6 }}>Players</label>
                      <select className="input" value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))}>
                        <option value={2}>2 Players (1v1)</option>
                        <option value={3}>3 Players</option>
                        <option value={4}>4 Players</option>
                      </select>
                    </div>
                    <div>
                      <label className="muted" style={{ fontSize: '0.82rem', display: 'block', marginBottom: 6 }}>Rounds</label>
                      <select className="input" value={totalRounds} onChange={(e) => setTotalRounds(Number(e.target.value))}>
                        <option value={1}>1 Round</option>
                        <option value={3}>3 Rounds</option>
                        <option value={5}>5 Rounds</option>
                      </select>
                    </div>
                  </div>

                  {tab === 'friends' && (
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', color: 'var(--muted)', cursor: 'pointer', marginBottom: 14 }}>
                      <input type="checkbox" checked={allowSpectators} onChange={(e) => setAllowSpectators(e.target.checked)} />
                      <span>Allow Spectators (Public Game Room)</span>
                    </label>
                  )}

                  {tab === 'live' ? (
                    mmStatus === 'queued' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <button type="button" className="btn btn-secondary" onClick={handleCancelQueue}>
                          Cancel Queue ({mmWaitSecs}s)
                        </button>
                        {mmWaitSecs >= 6 && (
                          <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg)', border: '1px solid rgba(0, 229, 255, 0.35)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--cyan)' }}>
                              Bot Opponent Ready: {botName}
                            </div>
                            <span className="muted" style={{ fontSize: '0.82rem' }}>
                              No live player matched yet. Jump into a match vs {botName} now or create a Friend Room:
                            </span>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              <Link href={`/games/${gameSlug}`} className="btn btn-primary btn-sm" onClick={() => handleCancelQueue()}>
                                Play vs {botName} →
                              </Link>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => { handleCancelQueue(); setTab('friends'); }}
                              >
                                Create Friend Room
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <button type="button" className="btn btn-primary" onClick={handleEnterQueue} disabled={busy}>
                        {busy ? 'Joining Queue...' : 'Find Live Match'}
                      </button>
                    )
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={handleCreateRoom} disabled={busy}>
                      Create Game Room &amp; Invite Link
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Right Sticky Sidebar */}
            <aside className="tp-mp-side">
              <div className="panel" style={{ padding: '16px 18px' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)', marginBottom: 8 }}>
                  Join with Code
                </div>
                <form onSubmit={handleJoinRoom} style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="AB12CD"
                    aria-label="Room Code"
                    style={{ letterSpacing: '0.16em', fontWeight: 700, flex: 1 }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>Join</button>
                </form>
              </div>

              <div className="panel" style={{ padding: '16px 18px' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--lime)', marginBottom: 8 }}>
                  How It Works
                </div>
                <ol className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', lineHeight: 1.65 }}>
                  <li>Pick any multiplayer game and choose Quick Match or Private Room.</li>
                  <li>Share your 6-letter room code or WhatsApp link with friends.</li>
                  <li>Everyone marks Ready, then battle round-by-round in real time!</li>
                </ol>
              </div>

              {publicRooms.length > 0 && (
                <div className="panel" style={{ padding: '16px 18px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--amber)', marginBottom: 10 }}>
                    Open Live Rooms
                  </div>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {publicRooms.slice(0, 5).map((pr) => (
                      <div key={pr.id} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{pr.games?.title || 'Arena'} · {pr.room_code}</div>
                          <div className="muted" style={{ fontSize: '0.72rem' }}>{pr.status.toUpperCase()} · R{pr.current_round}/{pr.total_rounds}</div>
                        </div>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSpectateRoom(pr.room_code)}>
                          Watch
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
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
                <h2 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Icon name="ui-roomcode" size={22} alt="" />
                  <span>Room</span>
                  <span style={{ color: 'var(--lime)', letterSpacing: '0.14em' }}>{room.room_code}</span>
                </h2>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Join my TRENDPLAY ${room.games?.title || 'Game'} room! Code: ${room.room_code}\nhttps://www.trendplay.online/multiplayer?code=${room.room_code}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                  style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 8, borderColor: 'rgba(37, 211, 102, 0.5)', color: '#4ADE80' }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.82 14.13c-.25.7-1.44 1.34-2.01 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.35-5.15-4.55-.15-.2-1.23-1.64-1.23-3.13s.78-2.22 1.06-2.52c.28-.3.61-.38.81-.38.2 0 .41.01.58.01.19 0 .44-.07.69.53.25.61.85 2.09.92 2.24.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.31-.13.62.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.36 2.46 1.52.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.13.08.73-.17 1.43z" />
                  </svg>
                  <span>Share on WhatsApp</span>
                </a>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 8 }}
                  onClick={handleCopyInvite}
                >
                  <Icon name={copiedInvite ? 'ui-copied' : 'ui-link'} size={18} alt="" />
                  <span>{copiedInvite ? 'Invite Link Copied!' : 'Copy Invite Link'}</span>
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

            {/* Ready Status Prompt Banner */}
            {room.status === 'waiting' && (
              <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 12, background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                {me && !me.is_ready ? (
                  <>
                    <span style={{ color: 'var(--amber)', fontWeight: 700, fontSize: '0.88rem' }}>
                      Tap &ldquo;Mark Ready&rdquo; so the Host can start the match!
                    </span>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleToggleReady(true)}>
                      Mark Ready Now ✓
                    </button>
                  </>
                ) : isHost ? (
                  <span style={{ color: players.every((p) => p.is_ready) && players.length >= 2 ? 'var(--lime)' : 'var(--cyan)', fontWeight: 700, fontSize: '0.88rem' }}>
                    {players.length < 2
                      ? 'Share on WhatsApp or Copy Invite Link — waiting for a friend to join...'
                      : players.every((p) => p.is_ready)
                      ? 'All players are Ready! Tap Start Match →'
                      : `Waiting for ${players.filter((p) => !p.is_ready).map((p) => p.display_name).join(', ')} to tap Ready...`}
                  </span>
                ) : (
                  <span style={{ color: 'var(--lime)', fontWeight: 700, fontSize: '0.88rem' }}>
                    You are Ready! Waiting for Host to start the match...
                  </span>
                )}
              </div>
            )}

            {/* Floating Live Reactions + Reaction Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14, padding: '8px 12px', borderRadius: 12, background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {REACTION_ITEMS.map((item) => (
                  <button
                    key={item.icon}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ minHeight: 36, padding: '0 8px' }}
                    aria-label={item.label}
                    onClick={() => {
                      const rid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                      const myName = players.find((p) => p.user_id === userId)?.display_name || 'Player';
                      setFloatingReactions((prev) => [...prev.slice(-7), { id: rid, emoji: item.emoji, icon: item.icon, sender: myName }]);
                      setTimeout(() => setFloatingReactions((prev) => prev.filter((x) => x.id !== rid)), 2500);
                      channelRef.current?.send({ type: 'broadcast', event: 'reaction', payload: { emoji: item.emoji, icon: item.icon, sender: myName } });
                    }}
                  >
                    <Icon name={item.icon} size={22} alt="" />
                  </button>
                ))}
              </div>
              {floatingReactions.length > 0 && (
                <div
                  aria-live="polite"
                  style={{
                    position: 'fixed',
                    bottom: 88,
                    right: 16,
                    zIndex: 90,
                    pointerEvents: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    alignItems: 'flex-end'
                  }}
                >
                  {floatingReactions.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 10px',
                        borderRadius: 999,
                        background: 'rgba(13, 10, 24, 0.92)',
                        border: '1px solid var(--magenta)',
                        boxShadow: '0 6px 20px rgba(255, 46, 166, 0.35)',
                        color: '#fff',
                        fontSize: '0.8rem',
                        fontWeight: 700
                      }}
                    >
                      {r.icon ? <Icon name={r.icon} size={22} alt="" /> : <span>{r.emoji}</span>}
                      {r.sender && <span>{r.sender}</span>}
                    </div>
                  ))}
                </div>
              )}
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

            {/* ROUND SUMMARY OVERLAY */}
            {roundSummaryModal && room.status === 'active' && (() => {
              const didWinRound = roundSummaryModal.wonBy && roundSummaryModal.wonBy === userId;
              const winnerPlayer = players.find((p) => p.user_id === roundSummaryModal.wonBy);
              return (
                <div className="tp-glass" style={{ padding: 20, marginBottom: 14, textAlign: 'center', border: `2px solid ${didWinRound ? 'var(--lime)' : '#FF5C7A'}`, background: 'rgba(13, 10, 24, 0.94)' }}>
                  <div style={{ fontSize: '1.3rem', fontWeight: 800, color: didWinRound ? 'var(--lime)' : '#FF5C7A' }}>
                    {didWinRound ? `You Win Round ${roundSummaryModal.roundNumber}!` : roundSummaryModal.wonBy ? `You Lost Round ${roundSummaryModal.roundNumber}` : `Round ${roundSummaryModal.roundNumber} Complete`}
                  </div>
                  {winnerPlayer && !didWinRound && (
                    <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.9rem' }}>
                      Winner: <strong>{winnerPlayer.display_name}</strong>
                    </p>
                  )}
                  {roundSummaryModal.secretAnswer && (
                    <div style={{ margin: '10px auto', padding: '8px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.06)', display: 'inline-block', fontSize: '0.95rem' }}>
                      The answer was: <strong style={{ color: 'var(--cyan)', letterSpacing: '0.08em' }}>{String(roundSummaryModal.secretAnswer).toUpperCase()}</strong>
                    </div>
                  )}
                  {typeof roundSummaryModal.pointsDelta === 'number' && roundSummaryModal.pointsDelta > 0 && (
                    <div style={{ fontSize: '0.92rem', color: 'var(--gold)', fontWeight: 700, marginTop: 4 }}>
                      +{roundSummaryModal.pointsDelta} pts awarded
                    </div>
                  )}
                  <div style={{ marginTop: 12 }}>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setRoundSummaryModal(null)}>
                      Next Round →
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* LIVE GAMEPLAY STAGE */}
            {room.status === 'active' && roundPrompt && (
              <div className="result-banner" style={{ marginTop: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  <div className="muted" style={{ fontSize: '0.84rem' }}>
                    Round {room.current_round} of {room.total_rounds} {spectating ? '· 👁 Spectating Live' : ''}
                  </div>
                  {roundSecsLeft !== null && (
                    <span className="badge" style={{ borderColor: roundSecsLeft <= 30 ? '#FF5C7A' : 'var(--cyan)', color: roundSecsLeft <= 30 ? '#FF5C7A' : 'var(--cyan)' }}>
                      ⏱ {String(Math.floor(roundSecsLeft / 60)).padStart(2, '0')}:{String(roundSecsLeft % 60).padStart(2, '0')}
                    </span>
                  )}
                </div>

                {(roundPrompt.type === 'word' || roundPrompt.type === 'lock-code') && (() => {
                  const isSetter = roundPrompt.setterId === userId;
                  const isWatcher = spectating || isSetter;
                  const len = roundPrompt.type === 'lock-code' ? (roundPrompt.length === 3 || roundPrompt.variant === '3digit' ? 3 : 4) : 5;
                  const maxRows = roundPrompt.type === 'lock-code' ? (len === 3 ? Math.max(3, mpGuesses.length + 1) : Math.max(5, mpGuesses.length + 1)) : 5;
                  const activeStr = isWatcher ? String(liveTyping?.text || '') : guessInput;
                  const rank = { absent: 1, present: 2, correct: 3 };
                  const keyColors = {};
                  for (const g of mpGuesses) {
                    const chars = String(g.guess || '').split('');
                    for (let i = 0; i < chars.length; i++) {
                      const ch = chars[i];
                      const m = g.marks?.[i];
                      if (m && (!keyColors[ch] || rank[m] > rank[keyColors[ch]])) keyColors[ch] = m;
                    }
                  }
                  const updateGuess = (fn) => {
                    setGuessInput((prev) => {
                      const next = typeof fn === 'function' ? fn(prev) : fn;
                      channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { uid: userId, text: next } });
                      return next;
                    });
                  };

                  return (
                  <div>
                    {roundFeedback && (
                      <p style={{ margin: '0 0 10px', textAlign: 'center', color: 'var(--lime)', fontWeight: 700, fontSize: '0.9rem' }}>
                        {roundFeedback}
                      </p>
                    )}

                    {roundPrompt.type === 'lock-code' && roundPrompt.secretReady && Array.isArray(roundPrompt.clues) && roundPrompt.clues.length > 0 && (
                      <div style={{ display: 'grid', gap: 6, maxWidth: 440, margin: '0 auto 12px' }}>
                        {roundPrompt.clues.map((c, idx) => (
                          <div key={idx} className="tp-glass" style={{ padding: '8px 10px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {String(c.code || '').split('').map((d, di) => (
                                <span key={di} className="tile" style={{ width: 28, height: 30, fontSize: '0.85rem' }}>{d}</span>
                              ))}
                            </div>
                            <span className="muted" style={{ fontSize: '0.78rem', flex: 1 }}>{c.text}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {(!roundPrompt.setterId || roundPrompt.secretReady) && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14, alignItems: 'center' }}>
                        {Array.from({ length: maxRows }).map((_, rowIdx) => {
                          const submitted = mpGuesses[rowIdx];
                          const isActiveRow = rowIdx === mpGuesses.length;
                          const rowStr = submitted ? submitted.guess : isActiveRow ? activeStr : '';
                          return (
                            <div key={rowIdx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{ display: 'flex', gap: 5 }}>
                                {Array.from({ length: len }).map((__, ci) => {
                                  const ch = rowStr[ci] || '';
                                  const mark = submitted ? (submitted.marks?.[ci] || 'absent') : '';
                                  const cls = mark ? `tile tile-${mark}` : 'tile';
                                  return (
                                    <div
                                      key={ci}
                                      className={cls}
                                      style={{
                                        width: len === 4 ? 44 : 40,
                                        height: len === 4 ? 48 : 44,
                                        fontSize: '1rem',
                                        borderColor: !submitted && isActiveRow && ch ? 'var(--cyan)' : undefined
                                      }}
                                    >
                                      {ch}
                                    </div>
                                  );
                                })}
                              </div>
                              {submitted && typeof submitted.exact === 'number' && (
                                <span className="muted" style={{ fontSize: '0.78rem' }}>{submitted.exact}/{len} right</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {roundPrompt.setterId && !roundPrompt.secretReady ? (
                      !spectating && isSetter ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSubmitMove(
                              roundPrompt.type === 'lock-code'
                                ? { action: 'set_secret', secret: mpSecretInput, variant: mpLockVariant }
                                : { action: 'set_secret', secret: mpSecretInput }
                            );
                          }}
                          style={{ display: 'grid', gap: 10, maxWidth: 420, margin: '0 auto' }}
                        >
                          {roundPrompt.type === 'lock-code' && (
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                              <button type="button" className={`btn btn-sm ${mpLockVariant === '4digit' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setMpLockVariant('4digit'); setMpSecretInput(''); }}>
                                4-Digit Classic
                              </button>
                              <button type="button" className={`btn btn-sm ${mpLockVariant === '3digit' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setMpLockVariant('3digit'); setMpSecretInput(''); }}>
                                3-Digit (Auto Clues, 60s)
                              </button>
                            </div>
                          )}
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            <input
                              className="input"
                              maxLength={roundPrompt.type === 'lock-code' ? (mpLockVariant === '3digit' ? 3 : 4) : roundPrompt.length}
                              value={mpSecretInput}
                              onChange={(e) => setMpSecretInput(roundPrompt.type === 'lock-code' ? e.target.value.replace(/\D/g, '') : e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
                              placeholder={roundPrompt.type === 'lock-code' ? (mpLockVariant === '3digit' ? 'Set 3-digit PIN (e.g. 042)' : 'Set 4-digit PIN for opponent') : 'Set 5-letter word for opponent'}
                            style={{ flex: 1, minWidth: 200, textAlign: 'center', letterSpacing: '0.18em', fontWeight: 700 }}
                          />
                          <button type="submit" className="btn btn-primary" disabled={busy}>Lock Secret</button>
                          </div>
                        </form>
                      ) : (
                        <p className="muted" style={{ margin: 0, textAlign: 'center' }}>Waiting for Player 1 to set the challenge...</p>
                      )
                    ) : isWatcher ? (
                      <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
                        {liveTyping?.text
                          ? 'Opponent is typing live...'
                          : spectating
                            ? 'Watching live guesses...'
                            : 'Your secret is locked! Watching opponent’s live board above.'}
                      </p>
                    ) : roundPrompt.type === 'word' ? (
                      <div>
                        <div className="qwerty-board">
                          {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, rowIdx) => (
                            <div key={row} className="qwerty-row">
                              {rowIdx === 2 && (
                                <button type="button" className="qwerty-key qwerty-key-wide" disabled={busy || guessInput.length !== 5} onClick={() => handleSubmitMove({ guess: guessInput })}>
                                  ENTER
                                </button>
                              )}
                              {row.split('').map((ch) => {
                                const kc = keyColors[ch];
                                return (
                                  <button
                                    key={ch}
                                    type="button"
                                    disabled={kc === 'absent'}
                                    className={`qwerty-key ${kc ? `qwerty-key-${kc}` : ''}`}
                                    style={kc === 'absent' ? { opacity: 0.35 } : undefined}
                                    onClick={() => updateGuess((p) => (p.length < 5 ? p + ch : p))}
                                  >
                                    {ch}
                                  </button>
                                );
                              })}
                              {rowIdx === 2 && (
                                <button type="button" className="qwerty-key qwerty-key-wide" onClick={() => updateGuess((p) => p.slice(0, -1))}>
                                  ⌫
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="qwerty-board" style={{ maxWidth: 300 }}>
                          {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['⌫', '0', 'ENTER']].map((row, ri) => (
                            <div key={ri} className="qwerty-row" style={{ gap: 8 }}>
                              {row.map((key) => (
                                <button
                                  key={key}
                                  type="button"
                                  className={`qwerty-key ${key === 'ENTER' ? 'btn-primary' : ''}`}
                                  style={{ maxWidth: 'none', minHeight: 46, fontSize: key === 'ENTER' ? '0.8rem' : '1.05rem' }}
                                  disabled={key === 'ENTER' && (busy || guessInput.length !== len)}
                                  onClick={() => {
                                    if (key === '⌫') updateGuess((p) => p.slice(0, -1));
                                    else if (key === 'ENTER') handleSubmitMove({ guess: guessInput });
                                    else updateGuess((p) => (p.length < len ? p + key : p));
                                  }}
                                >
                                  {key}
                                </button>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  );
                })()}

                {roundPrompt.type === 'film-link' && (() => {
                  const isSetter = roundPrompt.setterId === userId;
                  const path = roundPrompt.path || [];
                  const lastNode = path[path.length - 1];
                  const hops = Math.floor((Math.max(0, path.length - 1)) / 2);
                  const fq = flFilter.trim().toLowerCase();

                  return (
                    <div style={{ display: 'grid', gap: 14 }}>
                      {roundFeedback && (
                        <p style={{ margin: 0, textAlign: 'center', color: 'var(--lime)', fontWeight: 700, fontSize: '0.9rem' }}>
                          {roundFeedback}
                        </p>
                      )}

                      {!roundPrompt.secretReady ? (
                        !spectating && isSetter ? (
                          <div style={{ display: 'grid', gap: 10 }}>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                              {['bollywood', 'regional', 'hollywood', 'mix'].map((ind) => (
                                <button
                                  key={ind}
                                  type="button"
                                  className={`pill${flIndustry === ind ? ' active' : ''}`}
                                  style={{ minHeight: 32, padding: '0 12px', fontSize: '0.78rem', textTransform: 'capitalize' }}
                                  onClick={() => setFlIndustry(ind)}
                                >
                                  {ind}
                                </button>
                              ))}
                            </div>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              <button type="button" className={`btn btn-sm ${flSlot === 'start' ? 'btn-primary' : 'btn-secondary'}`} style={{ flex: 1 }} onClick={() => setFlSlot('start')}>
                                Start: {flStart.title}
                              </button>
                              <button type="button" className={`btn btn-sm ${flSlot === 'target' ? 'btn-primary' : 'btn-secondary'}`} style={{ flex: 1 }} onClick={() => setFlSlot('target')}>
                                Target: {flTarget.title}
                              </button>
                            </div>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <input
                                className="input"
                                placeholder={`Search ${flSlot} movie (${flIndustry})...`}
                                value={flQuery}
                                onChange={(e) => setFlQuery(e.target.value)}
                              />
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={async () => {
                                  if (flQuery.trim().length < 2) return;
                                  try {
                                    const res = await apiFetch(`/api/tmdb/search?type=movie&q=${encodeURIComponent(flQuery.trim())}`);
                                    setFlResults(res?.results || []);
                                  } catch {
                                    setFlResults([]);
                                  }
                                }}
                              >
                                Search
                              </button>
                            </div>
                            {flResults.length > 0 && (
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {flResults.slice(0, 6).map((m) => (
                                  <button
                                    key={m.id}
                                    type="button"
                                    className="pill"
                                    style={{ minHeight: 32, fontSize: '0.76rem' }}
                                    onClick={() => {
                                      if (flSlot === 'start') setFlStart(m);
                                      else setFlTarget(m);
                                      setFlResults([]);
                                      setFlQuery('');
                                    }}
                                  >
                                    {m.title} ({m.year || '—'})
                                  </button>
                                ))}
                              </div>
                            )}
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={busy || !flStart?.id || !flTarget?.id || flStart.id === flTarget.id}
                              onClick={() => handleSubmitMove({ action: 'set_secret', industry: flIndustry, startMovie: flStart, targetMovie: flTarget })}
                            >
                              Lock 2 Movies for Opponent
                            </button>
                          </div>
                        ) : (
                          <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
                            Waiting for Player 1 to select Start &amp; Target movies...
                          </p>
                        )
                      ) : (
                        <>
                          <div className="grid-2" style={{ gap: 10 }}>
                            <div className="tp-glass" style={{ padding: 10, textAlign: 'center' }}>
                              <div className="muted" style={{ fontSize: '0.72rem', fontWeight: 700 }}>START</div>
                              {roundPrompt.startMovie?.posterUrl && (
                                <img src={roundPrompt.startMovie.posterUrl} alt={roundPrompt.startMovie.title} style={{ width: 84, borderRadius: 8, aspectRatio: '2/3', objectFit: 'cover', margin: '6px auto' }} />
                              )}
                              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{roundPrompt.startMovie?.title}</div>
                            </div>
                            <div className="tp-glass" style={{ padding: 10, textAlign: 'center', borderColor: 'var(--lime)' }}>
                              <div style={{ color: 'var(--lime)', fontSize: '0.72rem', fontWeight: 700 }}>TARGET</div>
                              {roundPrompt.targetMovie?.posterUrl && (
                                <img src={roundPrompt.targetMovie.posterUrl} alt={roundPrompt.targetMovie.title} style={{ width: 84, borderRadius: 8, aspectRatio: '2/3', objectFit: 'cover', margin: '6px auto' }} />
                              )}
                              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{roundPrompt.targetMovie?.title}</div>
                            </div>
                          </div>

                          <div className="tp-glass" style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '0.82rem' }}>
                            <div>
                              <strong>Hops: {hops}</strong> · {path.map((n, i) => (
                                <span key={`${n.type}-${n.id}-${i}`} style={{ color: i === path.length - 1 ? 'var(--cyan)' : undefined }}>
                                  {i > 0 ? ' → ' : ''}{n.title}
                                </span>
                              ))}
                            </div>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {isHost && !roundPrompt.customPicked && !spectating && path.length <= 1 && (
                                <>
                                  {['easy', 'hard'].map((d) => (
                                    <button
                                      key={d}
                                      type="button"
                                      className={`pill${(roundPrompt.difficulty || 'easy') === d ? ' active' : ''}`}
                                      style={{ minHeight: 30, padding: '0 10px', fontSize: '0.74rem', textTransform: 'capitalize' }}
                                      disabled={busy}
                                      onClick={() => handleSubmitMove({ action: 'set_difficulty', difficulty: d })}
                                    >
                                      {d}
                                    </button>
                                  ))}
                                  <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => handleSubmitMove({ action: 'enable_custom_pick' })}>
                                    Pick Custom Movies
                                  </button>
                                </>
                              )}
                              {(!roundPrompt.customPicked || !isSetter) && !spectating && path.length > 1 && (
                                <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => handleSubmitMove({ action: 'step_back' })}>
                                  ← Step Back
                                </button>
                              )}
                            </div>
                          </div>

                          {(roundPrompt.customPicked && isSetter) || spectating ? (
                            <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
                              Watching opponent link movies live above...
                            </p>
                          ) : (
                            <div style={{ display: 'grid', gap: 10 }}>
                              <input
                                className="input"
                                placeholder={lastNode?.type === 'movie' ? `Search in ${lastNode.title} credits...` : `Search ${lastNode?.title}'s films...`}
                                value={flFilter}
                                onChange={(e) => setFlFilter(e.target.value)}
                              />
                              {lastNode?.type === 'movie' && flGenres.length > 0 && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} aria-label="Movie genres">
                                  {flGenres.map((g) => (
                                    <span
                                      key={g}
                                      className="badge"
                                      style={{ fontSize: '0.7rem', padding: '2px 8px', background: 'rgba(51, 225, 255, 0.08)', border: '1px solid rgba(51, 225, 255, 0.25)', color: 'var(--cyan)', cursor: 'default' }}
                                    >
                                      {g}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {flLoading ? (
                                <p className="muted" style={{ margin: 0 }}>Loading...</p>
                              ) : lastNode?.type === 'movie' ? (() => {
                                const mpTabs = [
                                  { key: 'cast', label: 'Cast', items: flCast },
                                  { key: 'director', label: 'Director', items: flDirectors },
                                  { key: 'producer', label: 'Producer', items: flProducers },
                                  { key: 'music', label: 'Music', items: flMusic }
                                ].filter((t) => t.items.length > 0);
                                const curTab = mpTabs.find((t) => t.key === flCreditTab) || mpTabs[0] || null;
                                const list = curTab ? (fq ? curTab.items.filter((a) => a.name.toLowerCase().includes(fq)) : curTab.items) : [];
                                return (
                                  <div style={{ display: 'grid', gap: 8 }}>
                                    {mpTabs.length > 0 && (
                                      <div role="tablist" aria-label="Multiplayer movie credits" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                        {mpTabs.map((t) => {
                                          const active = curTab?.key === t.key;
                                          return (
                                            <button
                                              key={t.key}
                                              type="button"
                                              role="tab"
                                              aria-selected={active}
                                              className={`pill${active ? ' active' : ''}`}
                                              style={{ minHeight: 32, padding: '0 10px', fontSize: '0.76rem' }}
                                              onClick={() => setFlCreditTab(t.key)}
                                            >
                                              {t.label} ({t.items.length})
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                    {curTab && (
                                      <div role="tabpanel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
                                        {list.map((a) => (
                                          <button key={`${curTab.key}-${a.id}`} type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => handleSubmitMove({ action: 'hop', node: { type: 'person', id: a.id, title: a.name } })}>
                                            {a.name}
                                          </button>
                                        ))}
                                        {list.length === 0 && (
                                          <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>No matching {curTab.label.toLowerCase()} credit.</p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })() : (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
                                  {(fq ? flCredits.filter((m) => String(m.title || '').toLowerCase().includes(fq)) : flCredits).map((m) => (
                                    <button key={m.id} type="button" className="panel" disabled={busy} onClick={() => handleSubmitMove({ action: 'hop', node: { type: 'movie', id: m.id, title: m.title } })} style={{ padding: 8, textAlign: 'left', color: '#fff', cursor: 'pointer' }}>
                                      {m.posterUrl && <img src={m.posterUrl} alt={m.title} style={{ width: '100%', borderRadius: 6, aspectRatio: '2/3', objectFit: 'cover', marginBottom: 4 }} />}
                                      <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{m.title}</div>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })()}

                {roundPrompt.type === 'word-blanks' && (() => {
                  const isSetter = roundPrompt.setterId === userId;
                  const blanks = roundPrompt.blanks || [];
                  const guessed = roundPrompt.guessed || [];
                  const wrong = roundPrompt.wrong || [];
                  const pending = roundPrompt.pendingLetter;

                  return (
                    <div style={{ display: 'grid', gap: 14 }}>
                      {roundFeedback && (
                        <p style={{ margin: 0, textAlign: 'center', color: 'var(--lime)', fontWeight: 700, fontSize: '0.9rem' }}>
                          {roundFeedback}
                        </p>
                      )}

                      {!roundPrompt.secretReady ? (
                        !spectating && isSetter ? (
                          <form
                            onSubmit={(e) => { e.preventDefault(); handleSubmitMove({ action: 'set_secret', secret: mpSecretInput }); }}
                            style={{ display: 'flex', gap: 10, flexWrap: 'wrap', maxWidth: 420, margin: '0 auto' }}
                          >
                            <input
                              className="input"
                              maxLength={10}
                              value={mpSecretInput}
                              onChange={(e) => setMpSecretInput(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
                              placeholder="Set 3–10 letter word (e.g. APPLE)"
                              style={{ flex: 1, minWidth: 200, textAlign: 'center', letterSpacing: '0.16em', fontWeight: 700 }}
                            />
                            <button type="submit" className="btn btn-primary" disabled={busy || mpSecretInput.length < 3}>Lock Word</button>
                          </form>
                        ) : (
                          <p className="muted" style={{ margin: 0, textAlign: 'center' }}>Waiting for Player 1 to set the Word Blanks word...</p>
                        )
                      ) : (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                            <span className="muted" style={{ fontSize: '0.84rem' }}>
                              Lives: <strong style={{ color: 'var(--cyan)' }}>{roundPrompt.lives ?? 6} / 6</strong>
                            </span>
                            {wrong.length > 0 && (
                              <span className="muted" style={{ fontSize: '0.82rem' }}>
                                Wrong: <strong style={{ color: 'var(--magenta)' }}>{wrong.join(' ')}</strong>
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                            {blanks.map((ch, idx) => (
                              <div
                                key={idx}
                                className={`tile ${ch ? 'tile-correct' : ''}`}
                                style={{ width: 38, height: 44, fontSize: '1.05rem' }}
                              >
                                {ch || ''}
                              </div>
                            ))}
                          </div>

                          {pending ? (
                            isSetter && !spectating ? (
                              <div className="tp-glass" style={{ padding: 14, textAlign: 'center', display: 'grid', gap: 10 }}>
                                <div style={{ fontWeight: 700 }}>
                                  Opponent guessed: <span style={{ color: 'var(--cyan)', fontSize: '1.2rem' }}>{pending}</span>
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  disabled={busy}
                                  onClick={() => handleSubmitMove({ action: 'resolve_letter' })}
                                >
                                  Check &amp; Approve / Reject Letter
                                </button>
                              </div>
                            ) : (
                              <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
                                Waiting for Player 1 to approve or reject &ldquo;{pending}&rdquo;...
                              </p>
                            )
                          ) : !isSetter && !spectating ? (
                            <div className="qwerty-board">
                              {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row) => (
                                <div key={row} className="qwerty-row">
                                  {row.split('').map((ch) => {
                                    const used = guessed.includes(ch);
                                    const isMiss = wrong.includes(ch);
                                    const isHit = used && !isMiss;
                                    return (
                                      <button
                                        key={ch}
                                        type="button"
                                        disabled={used || busy}
                                        className={`qwerty-key ${isHit ? 'qwerty-key-correct' : isMiss ? 'qwerty-key-absent' : ''}`}
                                        style={isMiss ? { opacity: 0.14 } : undefined}
                                        onClick={() => handleSubmitMove({ action: 'guess_letter', letter: ch })}
                                      >
                                        {ch}
                                      </button>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
                              Watching opponent pick a letter...
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  );
                })()}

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

                {roundPrompt.type === 'board' && (() => {
                  const turnOrder = Array.isArray(roundPrompt.turnOrder) ? roundPrompt.turnOrder : [];
                  const turnUid = turnOrder[Number(roundPrompt.turnIdx || 0)];
                  const isMyTurn = !spectating && turnUid === userId;
                  const turnPlayerName = players.find((p) => p.user_id === turnUid)?.display_name || 'Opponent';
                  const bs = roundPrompt.boardState || {};
                  const gSlug = roundPrompt.gameSlug;

                  return (
                    <div style={{ display: 'grid', gap: 14, textAlign: 'center' }}>
                      <div className="badge" style={{ margin: '0 auto', borderColor: isMyTurn ? 'var(--lime)' : 'var(--border)', color: isMyTurn ? 'var(--lime)' : 'var(--muted)' }}>
                        {isMyTurn ? 'Your Turn!' : `Waiting for ${turnPlayerName}...`}
                      </div>

                      {gSlug === 'tic-tac-toe' && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, maxWidth: 260, margin: '0 auto', width: '100%' }}>
                          {(bs.board || Array(9).fill(null)).map((cell, idx) => (
                            <button
                              key={idx}
                              type="button"
                              disabled={!isMyTurn || Boolean(cell) || busy}
                              onClick={() => handleSubmitMove({ cell })}
                              style={{
                                aspectRatio: '1 / 1',
                                borderRadius: 12,
                                border: '1px solid rgba(168,85,247,0.45)',
                                background: '#0E0B1A',
                                color: cell === 'X' ? '#FF2EA6' : '#00E5FF',
                                fontSize: '1.8rem',
                                fontWeight: 900,
                                cursor: isMyTurn && !cell ? 'pointer' : 'default'
                              }}
                            >
                              {cell || ''}
                            </button>
                          ))}
                        </div>
                      )}

                      {gSlug === 'dots-and-boxes' && (() => {
                        const N = 4;
                        const side = 3;
                        const step = 76;
                        const pad = 26;
                        const svgSize = pad * 2 + (N - 1) * step;
                        const hLines = bs.hLines || Array(12).fill(0);
                        const vLines = bs.vLines || Array(12).fill(0);
                        const boxes = bs.boxes || Array(9).fill(0);
                        return (
                          <svg viewBox={`0 0 ${svgSize} ${svgSize}`} style={{ width: '100%', maxWidth: 300, margin: '0 auto', display: 'block', touchAction: 'manipulation' }}>
                            {boxes.map((owner, bIdx) => {
                              if (!owner) return null;
                              const r = Math.floor(bIdx / side);
                              const c = bIdx % side;
                              return <rect key={`b-${bIdx}`} x={pad + c * step + 6} y={pad + r * step + 6} width={step - 12} height={step - 12} rx={8} fill={owner === 1 ? 'rgba(255,46,166,0.28)' : 'rgba(0,229,255,0.28)'} />;
                            })}
                            {hLines.map((owner, idx) => {
                              const r = Math.floor(idx / side);
                              const c = idx % side;
                              const x1 = pad + c * step;
                              const y = pad + r * step;
                              return (
                                <g key={`h-${idx}`} onClick={() => isMyTurn && !owner && !busy && handleSubmitMove({ lineType: 'h', idx })} style={{ cursor: isMyTurn && !owner ? 'pointer' : 'default' }}>
                                  <line x1={x1} y1={y} x2={x1 + step} y2={y} stroke="transparent" strokeWidth="36" pointerEvents="all" />
                                  <line x1={x1 + 6} y1={y} x2={x1 + step - 6} y2={y} stroke={owner === 1 ? '#FF2EA6' : owner === 2 ? '#00E5FF' : 'rgba(242,240,233,0.2)'} strokeWidth={owner ? 5 : 3} strokeLinecap="round" />
                                </g>
                              );
                            })}
                            {vLines.map((owner, idx) => {
                              const r = Math.floor(idx / N);
                              const c = idx % N;
                              const x = pad + c * step;
                              const y1 = pad + r * step;
                              return (
                                <g key={`v-${idx}`} onClick={() => isMyTurn && !owner && !busy && handleSubmitMove({ lineType: 'v', idx })} style={{ cursor: isMyTurn && !owner ? 'pointer' : 'default' }}>
                                  <line x1={x} y1={y1} x2={x} y2={y1 + step} stroke="transparent" strokeWidth="36" pointerEvents="all" />
                                  <line x1={x} y1={y1 + 6} x2={x} y2={y1 + step - 6} stroke={owner === 1 ? '#FF2EA6' : owner === 2 ? '#00E5FF' : 'rgba(242,240,233,0.2)'} strokeWidth={owner ? 5 : 3} strokeLinecap="round" />
                                </g>
                              );
                            })}
                            {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={pad + (i % 4) * step} cy={pad + Math.floor(i / 4) * step} r="6" fill="#F2F0E9" />)}
                          </svg>
                        );
                      })()}

                      {gSlug === 'jackaroo' && (() => {
                        const myHand = roundPrompt.myHand || [];
                        const oppIds = turnOrder.filter((id) => id !== userId);
                        const discard = bs.discardPile || [];
                        const topCard = discard[discard.length - 1] || null;
                        return (
                          <div style={{ display: 'grid', gap: 14 }}>
                            <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap' }}>
                              {oppIds.map((oid) => {
                                const pName = players.find((p) => p.user_id === oid)?.display_name || 'Opponent';
                                const cnt = bs.handCounts?.[oid] ?? 0;
                                return (
                                  <div key={oid} className="tp-glass" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{pName}:</span>
                                    <div style={{ display: 'flex', gap: 4 }}>
                                      {Array.from({ length: cnt }).map((_, i) => (
                                        <img key={i} src={cardBackSrc()} alt="Face-down card" width={24} height={36} style={{ borderRadius: 4, objectFit: 'cover' }} />
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
                              {topCard ? (
                                <div style={{ width: 84, aspectRatio: '2 / 3', borderRadius: 10, overflow: 'hidden', border: '2px solid var(--cyan)' }}>
                                  <img src={cardImageSrc(topCard)} alt={cardImageAlt(topCard)} width={240} height={360} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                </div>
                              ) : (
                                <div className="muted" style={{ fontSize: '0.84rem', padding: '18px 24px', borderRadius: 12, border: '1px dashed var(--border)' }}>
                                  No card played yet
                                </div>
                              )}
                            </div>

                            {bs.lastAction && <div className="muted" style={{ fontSize: '0.82rem' }}>{bs.lastAction}</div>}

                            {!spectating && (
                              <div>
                                <div className="muted" style={{ fontSize: '0.76rem', marginBottom: 6 }}>Your Hand (Private — only you can see these cards)</div>
                                <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                                  {myHand.map((card) => (
                                    <button
                                      key={card.id}
                                      type="button"
                                      disabled={!isMyTurn || busy}
                                      onClick={() => handleSubmitMove({ cardId: card.id, action: `Played ${card.id}` })}
                                      style={{
                                        width: 78,
                                        aspectRatio: '2 / 3',
                                        padding: 0,
                                        borderRadius: 10,
                                        overflow: 'hidden',
                                        border: isMyTurn ? '2px solid #C5F36A' : '1px solid var(--border)',
                                        opacity: isMyTurn ? 1 : 0.6,
                                        cursor: isMyTurn ? 'pointer' : 'default'
                                      }}
                                    >
                                      <img src={cardImageSrc(card)} alt={cardImageAlt(card)} width={240} height={360} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {(gSlug === 'chess' || gSlug === 'ludo') && (
                        <div style={{ display: 'grid', gap: 10 }}>
                          <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                            Room synced ({(bs.moves || []).length} moves recorded).
                          </p>
                          {isMyTurn && (
                            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => handleSubmitMove({ action: gSlug === 'ludo' ? `Rolled ${1 + Math.floor(Math.random() * 6)}` : 'Made move' })}>
                                {gSlug === 'ludo' ? 'Roll & Send Move' : 'Send Turn Move'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* NAME, PLACE, ANIMAL, THING ONLINE ROOM */}
                {roundPrompt?.type === 'npat' && (() => {
                  const pIds = roundPrompt.playerIds || [];
                  const subs = roundPrompt.submissions || {};
                  const rejs = roundPrompt.rejections || {};
                  const scores = roundPrompt.scores || {};
                  const mySub = subs[userId];
                  const myConfirmed = (roundPrompt.confirmed || []).includes(userId);
                  const isExpired = roundPrompt.expiresAt && Date.now() >= new Date(roundPrompt.expiresAt).getTime();

                  return (
                    <div style={{ display: 'grid', gap: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <span className="pill" style={{ background: 'rgba(0,229,255,0.14)', border: '1px solid var(--cyan)', color: 'var(--cyan)', fontWeight: 800 }}>
                          Letter: {roundPrompt.letter}
                        </span>
                        <span className="muted" style={{ fontSize: '0.84rem' }}>
                          Phase: <strong style={{ color: '#fff', textTransform: 'uppercase' }}>{roundPrompt.phase}</strong>
                        </span>
                      </div>

                      {roundPrompt.phase === 'typing' && (
                        <>
                          {!mySub && !spectating ? (
                            <div style={{ display: 'grid', gap: 10 }}>
                              <div className="grid-2" style={{ gap: 10 }}>
                                {['name', 'place', 'animal', 'thing'].map((cat) => (
                                  <div key={cat}>
                                    <label className="muted" style={{ fontSize: '0.78rem', textTransform: 'capitalize', display: 'block', marginBottom: 4 }}>{cat}</label>
                                    <input
                                      className="input"
                                      placeholder={`${cat} starting with ${roundPrompt.letter}...`}
                                      value={npatInputs[cat]}
                                      onChange={(e) => setNpatInputs((prev) => ({ ...prev, [cat]: e.target.value }))}
                                    />
                                  </div>
                                ))}
                              </div>
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={busy}
                                onClick={() => handleSubmitMove({ action: 'submit_npat', ...npatInputs })}
                              >
                                Submit Answers
                              </button>
                            </div>
                          ) : (
                            <div className="tp-glass" style={{ padding: 14, textAlign: 'center' }}>
                              <p style={{ margin: 0, fontWeight: 700 }}>
                                {spectating ? 'Players are typing...' : `Answers submitted (${Object.keys(subs).length}/${pIds.length})`}
                              </p>
                              {isExpired && !spectating && (
                                <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 10 }} disabled={busy} onClick={() => handleSubmitMove({ action: 'advance_phase' })}>
                                  Time Up — Verify Words
                                </button>
                              )}
                            </div>
                          )}
                        </>
                      )}

                      {(roundPrompt.phase === 'verify' || roundPrompt.phase === 'result') && (
                        <div style={{ display: 'grid', gap: 10 }}>
                          <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                            Verify opponent words (+10 unique, +5 duplicate, 0 rejected). Tap a word to reject/accept it.
                          </p>
                          {pIds.map((uid) => {
                            const pName = players.find((p) => p.user_id === uid)?.display_name || 'Player';
                            const s = subs[uid] || {};
                            const isSelf = uid === userId;
                            return (
                              <div key={uid} className="tp-glass" style={{ padding: 12, display: 'grid', gap: 8 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <strong>{pName} {isSelf ? '(You)' : ''}</strong>
                                  <span style={{ color: 'var(--lime)', fontWeight: 800 }}>{scores[uid] ?? 0} pts</span>
                                </div>
                                <div className="grid-2" style={{ gap: 8 }}>
                                  {['name', 'place', 'animal', 'thing'].map((cat) => {
                                    const val = s[cat] || '—';
                                    const rejCount = (rejs[uid]?.[cat] || []).length;
                                    const iRejected = (rejs[uid]?.[cat] || []).includes(userId);
                                    return (
                                      <button
                                        key={cat}
                                        type="button"
                                        disabled={isSelf || spectating || roundPrompt.phase !== 'verify' || busy}
                                        onClick={() => handleSubmitMove({ action: 'toggle_reject', targetUid: uid, category: cat })}
                                        style={{
                                          textAlign: 'left',
                                          padding: '8px 10px',
                                          borderRadius: 10,
                                          background: rejCount > 0 ? 'rgba(255,46,166,0.14)' : 'rgba(255,255,255,0.04)',
                                          border: `1px solid ${rejCount > 0 ? 'var(--magenta)' : 'var(--border)'}`,
                                          color: '#fff',
                                          cursor: isSelf || roundPrompt.phase !== 'verify' ? 'default' : 'pointer'
                                        }}
                                      >
                                        <div className="muted" style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>{cat}</div>
                                        <div style={{ fontWeight: 700, textDecoration: rejCount > 0 ? 'line-through' : 'none' }}>{val}</div>
                                        {!isSelf && roundPrompt.phase === 'verify' && (
                                          <div style={{ fontSize: '0.7rem', color: iRejected ? 'var(--magenta)' : 'var(--muted)' }}>
                                            {iRejected ? 'Rejected (tap to undo)' : 'Tap to reject'}
                                          </div>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                          {roundPrompt.phase === 'verify' && !spectating && (
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={myConfirmed || busy}
                              onClick={() => handleSubmitMove({ action: 'confirm_npat' })}
                            >
                              {myConfirmed ? `Confirmed (${(roundPrompt.confirmed || []).length}/${pIds.length})` : 'Confirm Scores'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* UNDERCOVER / IMPOSTER ONLINE ROOM */}
                {roundPrompt?.type === 'imposter' && (() => {
                  const pIds = roundPrompt.playerIds || [];
                  const rNum = roundPrompt.hintRound || 1;
                  const myTopicVote = roundPrompt.topicVotes?.[userId];
                  const myHintSent = Boolean(roundPrompt.hints?.[rNum]?.[userId]);
                  const myVote = roundPrompt.votes?.[userId];
                  const isExpired = roundPrompt.expiresAt && Date.now() >= new Date(roundPrompt.expiresAt).getTime();

                  return (
                    <div style={{ display: 'grid', gap: 14 }}>
                      {roundPrompt.phase === 'topic_vote' && (
                        <div style={{ display: 'grid', gap: 10 }}>
                          <p style={{ margin: 0, fontWeight: 700 }}>Vote on the Round Topic (Majority Wins):</p>
                          <div className="grid-2" style={{ gap: 10 }}>
                            {(roundPrompt.topics || []).map((topic) => {
                              const votesFor = Object.values(roundPrompt.topicVotes || {}).filter((t) => t === topic).length;
                              return (
                                <button
                                  key={topic}
                                  type="button"
                                  disabled={spectating || busy}
                                  onClick={() => handleSubmitMove({ action: 'vote_topic', topic })}
                                  className={`btn ${myTopicVote === topic ? 'btn-primary' : 'btn-secondary'}`}
                                >
                                  {topic} ({votesFor})
                                </button>
                              );
                            })}
                          </div>
                          {isExpired && !spectating && (
                            <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => handleSubmitMove({ action: 'advance_phase' })}>
                              Lock Topic Now
                            </button>
                          )}
                        </div>
                      )}

                      {roundPrompt.phase !== 'topic_vote' && !spectating && (
                        <div
                          className="tp-glass"
                          style={{
                            padding: 14,
                            border: `1px solid ${roundPrompt.myRole === 'imposter' ? 'var(--magenta)' : 'var(--cyan)'}`,
                            background: roundPrompt.myRole === 'imposter' ? 'rgba(255,46,166,0.1)' : 'rgba(0,229,255,0.08)'
                          }}
                        >
                          {roundPrompt.myRole === 'imposter' ? (
                            <>
                              <div style={{ fontWeight: 800, color: 'var(--magenta)', fontSize: '1.05rem' }}>🎭 YOU ARE THE IMPOSTER!</div>
                              <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.86rem' }}>
                                Topic: <strong>{roundPrompt.chosenTopic}</strong> · Vague Hint: <strong style={{ color: '#fff' }}>{roundPrompt.topicHint}</strong>. Blend in without knowing the exact word!
                              </p>
                            </>
                          ) : (
                            <>
                              <div style={{ fontWeight: 800, color: 'var(--cyan)', fontSize: '1.05rem' }}>🕵️ CREW MEMBER ({roundPrompt.chosenTopic})</div>
                              <p style={{ margin: '4px 0 0', fontSize: '0.96rem' }}>
                                Secret Word: <strong style={{ color: 'var(--lime)', fontSize: '1.1rem' }}>{roundPrompt.myWord}</strong>
                              </p>
                            </>
                          )}
                        </div>
                      )}

                      {(roundPrompt.phase === 'hints_1' || roundPrompt.phase === 'hints_2') && (
                        <div style={{ display: 'grid', gap: 10 }}>
                          <div style={{ fontWeight: 700 }}>Round {rNum} of 2 — Written Clues (30s)</div>
                          <div style={{ display: 'grid', gap: 6 }}>
                            {pIds.map((uid) => {
                              const pName = players.find((p) => p.user_id === uid)?.display_name || 'Player';
                              const h1 = roundPrompt.hints?.[1]?.[uid];
                              const h2 = roundPrompt.hints?.[2]?.[uid];
                              return (
                                <div key={uid} className="tp-glass" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                                  <strong>{pName}</strong>
                                  <span className="muted" style={{ fontSize: '0.84rem' }}>
                                    R1: <strong style={{ color: '#fff' }}>{h1 || '…'}</strong>
                                    {rNum === 2 && <> · R2: <strong style={{ color: '#fff' }}>{h2 || '…'}</strong></>}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          {!myHintSent && !spectating && (
                            <div style={{ display: 'flex', gap: 8 }}>
                              <input
                                className="input"
                                placeholder="Write a 1–2 word clue..."
                                value={imposterHintInput}
                                maxLength={60}
                                onChange={(e) => setImposterHintInput(e.target.value)}
                              />
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={busy || !imposterHintInput.trim()}
                                onClick={() => {
                                  const txt = imposterHintInput.trim();
                                  setImposterHintInput('');
                                  handleSubmitMove({ action: 'submit_hint', text: txt });
                                }}
                              >
                                Send
                              </button>
                            </div>
                          )}
                          {isExpired && !spectating && (
                            <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => handleSubmitMove({ action: 'advance_phase' })}>
                              Next Phase
                            </button>
                          )}
                        </div>
                      )}

                      {roundPrompt.phase === 'vote' && (
                        <div className="tp-glass" style={{ padding: 16, border: '1px solid var(--amber)', display: 'grid', gap: 12 }}>
                          <div style={{ fontWeight: 800, color: 'var(--amber)', fontSize: '1.05rem' }}>🗳️ GUESS THE IMPOSTER — MAJORITY VOTE</div>
                          <div style={{ display: 'grid', gap: 8 }}>
                            {pIds.map((uid) => {
                              const pName = players.find((p) => p.user_id === uid)?.display_name || 'Player';
                              const h1 = roundPrompt.hints?.[1]?.[uid] || '—';
                              const h2 = roundPrompt.hints?.[2]?.[uid] || '—';
                              const vCount = Object.values(roundPrompt.votes || {}).filter((v) => v === uid).length;
                              return (
                                <button
                                  key={uid}
                                  type="button"
                                  disabled={spectating || busy}
                                  onClick={() => handleSubmitMove({ action: 'vote_imposter', targetUid: uid })}
                                  className={`btn ${myVote === uid ? 'btn-primary' : 'btn-secondary'}`}
                                  style={{ justifyContent: 'space-between', textAlign: 'left', height: 'auto', padding: '10px 14px' }}
                                >
                                  <span>
                                    <strong>{pName}</strong> <span className="muted" style={{ fontSize: '0.78rem' }}>({h1} · {h2})</span>
                                  </span>
                                  <span>{vCount} vote{vCount === 1 ? '' : 's'}</span>
                                </button>
                              );
                            })}
                          </div>
                          {isExpired && !spectating && (
                            <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => handleSubmitMove({ action: 'advance_phase' })}>
                              Tally Votes Now
                            </button>
                          )}
                        </div>
                      )}

                      {roundPrompt.phase === 'result' && (
                        <div className="tp-glass" style={{ padding: 14, border: `1px solid ${roundPrompt.winnerSide === 'crew' ? 'var(--lime)' : 'var(--magenta)'}` }}>
                          <div style={{ fontWeight: 800, fontSize: '1.08rem', color: roundPrompt.winnerSide === 'crew' ? 'var(--lime)' : 'var(--magenta)' }}>
                            {roundPrompt.winnerSide === 'crew' ? '🎉 CREW WINS! Imposter Caught!' : '😈 IMPOSTER WINS!'}
                          </div>
                          <p style={{ margin: '6px 0 0', fontSize: '0.88rem' }}>
                            Imposter: <strong>{players.find((p) => p.user_id === roundPrompt.imposterUid)?.display_name || 'Unknown'}</strong> · Secret Word: <strong>{roundPrompt.secretWord}</strong>
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}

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
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 14 }}>
                  {!spectating && room.host_user_id === userId && (
                    <>
                      <select className="input" style={{ width: 'auto', minWidth: 160 }} value={nextGameSlug} onChange={(e) => setNextGameSlug(e.target.value)}>
                        {MP_GAMES.map((g) => <option key={g.slug} value={g.slug}>{g.title}</option>)}
                      </select>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={handleSwitchGame} disabled={busy}>
                        Switch Game in Room
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => { cleanupChannel(); setSpectating(false); setRoomCode(''); setRoomState(null); setMmStatus('idle'); }}
                  >
                    Back to Lobby
                  </button>
                </div>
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

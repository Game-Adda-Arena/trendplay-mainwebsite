import { awardWinCoins, recordDailyTaskProgress } from './economy.js';
import { evaluateAndUnlockAchievements } from './achievements.js';
import { getBrowserSupabase } from './supabase.js';
import { apiFetch } from './api.js';
import { trackEvent } from './analytics.js';

const STORAGE_KEY = 'trendplay_local_v1';
const LEGACY_STORAGE_KEY = 'gameadda_arena_local_v1';

export const PRESET_AVATARS = [
  { id: 'neon-fox', emoji: '🦊', label: 'Neon Fox', image: 'avatar-neon-fox' },
  { id: 'cyber-bolt', emoji: '⚡', label: 'Cyber Bolt', image: 'avatar-cyber-bolt' },
  { id: 'arena-crown', emoji: '👑', label: 'Arena Crown', image: 'avatar-arena-crown' },
  { id: 'pixel-dragon', emoji: '🐉', label: 'Pixel Dragon', image: 'avatar-pixel-dragon' },
  { id: 'rocket-ace', emoji: '🚀', label: 'Rocket Ace', image: 'avatar-rocket-ace' },
  { id: 'shadow-ninja', emoji: '🥷', label: 'Shadow Ninja', image: 'avatar-shadow-ninja' },
  { id: 'cosmic-star', emoji: '🌟', label: 'Cosmic Star', image: 'avatar-cosmic-star' },
  { id: 'game-pad', emoji: '🎮', label: 'Arcade Pro', image: 'avatar-game-pad' }
];

export function generateRandomGuestUsername() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `player_${num}`;
}

const DEFAULT_STATE = {
  displayName: 'Guest Player',
  username: '',
  age: '',
  gender: '',
  avatar: '🎮',
  onboarded: false,
  totalGames: 0,
  totalWins: 0,
  totalScore: 0,
  byGame: {},
  history: []
};

export function readLocalProgress() {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_STATE, ...parsed };
  } catch {
    return DEFAULT_STATE;
  }
}

export function recordLocalGameResult({ slug, won, score, meta = {} }) {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  const current = readLocalProgress();
  const prevGame = current.byGame[slug] || { played: 0, won: 0, bestScore: 0, streak: 0 };
  const nextStreak = won ? prevGame.streak + 1 : 0;

  const updated = {
    ...current,
    totalGames: current.totalGames + 1,
    totalWins: current.totalWins + (won ? 1 : 0),
    totalScore: current.totalScore + Math.max(0, Math.round(score || 0)),
    byGame: {
      ...current.byGame,
      [slug]: {
        played: prevGame.played + 1,
        won: prevGame.won + (won ? 1 : 0),
        bestScore: Math.max(prevGame.bestScore, Math.round(score || 0)),
        streak: nextStreak,
        lastPlayedAt: new Date().toISOString()
      }
    },
    history: [
      { slug, won, score: Math.round(score || 0), at: new Date().toISOString(), ...meta },
      ...current.history
    ].slice(0, 100)
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota failures gracefully
  }
  if (won) {
    const coinRes = awardWinCoins(25);
    if (coinRes?.capped && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('trendplay:win-coins-capped'));
    }
  }
  recordDailyTaskProgress({ slug, won });
  evaluateAndUnlockAchievements({ progress: updated, slug, won, meta });
  trackEvent('game_finish', { game_slug: meta?.analyticsSlug || slug, won: Boolean(won), mode: meta?.mode || 'solo' });
  syncResultToLeaderboard({ slug, won, score, meta });
  return updated;
}

async function syncResultToLeaderboard({ slug, won, score, meta }) {
  if (typeof window === 'undefined') return;
  if (!slug || meta?.mode === 'daily' || meta?.coins === false) return;
  try {
    const sb = getBrowserSupabase();
    if (!sb) return;
    let { data: { session } } = await sb.auth.getSession();
    if (!session?.access_token) {
      const { data } = await sb.auth.signInAnonymously();
      session = data?.session || null;
    }
    if (!session?.access_token) return;
    await apiFetch('/api/results', {
      token: session.access_token,
      method: 'POST',
      body: {
        gameSlug: slug,
        mode: meta?.mode === 'pass_and_play' ? 'pass_and_play' : 'solo',
        won: Boolean(won),
        score: Math.max(0, Math.round(score || 0)),
        metadata: meta || {}
      }
    });
  } catch {
    // Non-blocking leaderboard sync
  }
}

export function updateLocalDisplayName(name) {
  return updateLocalProfileDetails({ displayName: name });
}

export function updateLocalProfileDetails({ displayName, username, age, gender, avatar, onboarded }) {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  const current = readLocalProgress();
  const next = {
    ...current,
    ...(displayName !== undefined ? { displayName: String(displayName || '').trim().slice(0, 32) || 'Guest Player' } : {}),
    ...(username !== undefined ? { username: String(username || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) } : {}),
    ...(age !== undefined ? { age: String(age || '').replace(/\D/g, '').slice(0, 3) } : {}),
    ...(gender !== undefined ? { gender: String(gender || '').slice(0, 24) } : {}),
    ...(avatar !== undefined ? { avatar: String(avatar || '🎮') } : {}),
    ...(onboarded !== undefined ? { onboarded: Boolean(onboarded) } : {})
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('trendplay:profile-updated'));
  } catch {
    // ignore
  }
  return next;
}

export function clearLocalProgress() {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    window.dispatchEvent(new Event('trendplay:profile-updated'));
  } catch {
    // ignore
  }
  return DEFAULT_STATE;
}

const STORAGE_KEY = 'trendplay_local_v1';
const LEGACY_STORAGE_KEY = 'gameadda_arena_local_v1';

const DEFAULT_STATE = {
  displayName: 'Guest Player',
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
    ].slice(0, 30)
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota failures gracefully
  }
  return updated;
}

export function updateLocalDisplayName(name) {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  const current = readLocalProgress();
  const cleaned = String(name || '').trim().slice(0, 32) || 'Guest Player';
  const next = { ...current, displayName: cleaned };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

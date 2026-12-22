import { getGameBySlug } from './games.js';

const ACH_STORAGE_KEY = 'trendplay_achievements_v1';

export const ACHIEVEMENT_CATALOG = [
  {
    code: 'first_victory',
    title: 'First Blood',
    description: 'Win your first verified game in the Arena.',
    icon: 'ach-first-blood',
    points: 50
  },
  {
    code: 'streak_3',
    title: 'On Fire',
    description: 'Maintain a 3-day daily streak.',
    icon: 'ach-on-fire',
    points: 100
  },
  {
    code: 'reflex_elite',
    title: 'Trigger Discipline',
    description: 'Record an average reaction under 240 ms.',
    icon: 'ach-trigger-discipline',
    points: 150
  },
  {
    code: 'multiplayer_win',
    title: 'Room Champion',
    description: 'Win a verified multiplayer room match.',
    icon: 'ach-room-champion',
    points: 200
  },
  {
    code: 'streak_7',
    title: 'Unstoppable',
    description: 'Maintain a 7-day daily streak.',
    icon: 'ach-unstoppable',
    points: 250
  },
  {
    code: 'arena_specialist',
    title: 'Arena Specialist',
    description: 'Play games across all 5 categories.',
    icon: 'ach-arena-specialist',
    points: 300
  }
];

export function readAchievementsState() {
  if (typeof window === 'undefined') return { unlocked: [], equippedCode: '' };
  try {
    const raw = window.localStorage.getItem(ACH_STORAGE_KEY);
    if (!raw) return { unlocked: [], equippedCode: '' };
    const parsed = JSON.parse(raw);
    return {
      unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked : [],
      equippedCode: typeof parsed.equippedCode === 'string' ? parsed.equippedCode : ''
    };
  } catch {
    return { unlocked: [], equippedCode: '' };
  }
}

function saveAchievementsState(next) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACH_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('trendplay:achievements-updated', { detail: next }));
  } catch {
    // ignore storage errors
  }
}

export function equipAchievementTitle(code) {
  const cur = readAchievementsState();
  if (code && !cur.unlocked.includes(code)) return cur;
  const next = { ...cur, equippedCode: cur.equippedCode === code ? '' : code };
  saveAchievementsState(next);
  return next;
}

export function getEquippedAchievementLabel() {
  const cur = readAchievementsState();
  if (!cur.equippedCode) return null;
  return ACHIEVEMENT_CATALOG.find((a) => a.code === cur.equippedCode) || null;
}

export function evaluateAndUnlockAchievements({ progress, slug, won, meta = {} } = {}) {
  if (typeof window === 'undefined' || !progress) return [];
  const cur = readAchievementsState();
  const unlockedSet = new Set(cur.unlocked);
  const newlyUnlocked = [];

  const grant = (code) => {
    if (unlockedSet.has(code)) return;
    unlockedSet.add(code);
    const item = ACHIEVEMENT_CATALOG.find((a) => a.code === code);
    if (item) newlyUnlocked.push(item);
  };

  if ((progress.totalWins || 0) >= 1 || won) {
    grant('first_victory');
  }

  const maxStreak = Object.values(progress.byGame || {}).reduce(
    (mx, g) => Math.max(mx, g?.streak || 0),
    0
  );
  if (maxStreak >= 3) grant('streak_3');
  if (maxStreak >= 7) grant('streak_7');

  if (slug === 'reaction-speed' && won && Number(meta?.avgMs) > 0 && Number(meta.avgMs) < 240) {
    grant('reflex_elite');
  }

  if (won && (meta?.mode === 'multiplayer' || meta?.mode === 'friends' || meta?.mode === 'live')) {
    grant('multiplayer_win');
  }

  const cats = new Set();
  for (const s of Object.keys(progress.byGame || {})) {
    const g = getGameBySlug(s);
    if (g?.category) cats.add(g.category);
  }
  if (cats.size >= 5) grant('arena_specialist');

  if (newlyUnlocked.length > 0) {
    const next = {
      unlocked: Array.from(unlockedSet),
      equippedCode: cur.equippedCode || newlyUnlocked[0].code
    };
    saveAchievementsState(next);
    window.dispatchEvent(new CustomEvent('trendplay:achievement-unlocked', { detail: newlyUnlocked }));
  }

  return newlyUnlocked;
}

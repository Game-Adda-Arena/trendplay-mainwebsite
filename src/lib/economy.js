/* NOTE: Coins and unlocks are client-side play-money in localStorage and can be edited by the user. */
import { getIstDateString } from './games.js';

const LEGACY_ECONOMY_KEY = 'trendplay_economy_v1';
const ACTIVE_ACCOUNT_KEY = 'trendplay_active_account_v1';
const COSMETICS_QUEUE_KEY = 'trendplay_cosmetics_queue_v1';
export const DAILY_WIN_COIN_CAP = 8;
export const DEFAULT_MARBLE = 'marble-neon';
export const DEFAULT_BOARD = 'board-dark';
export const VALID_MARBLES = new Set(['marble-neon', 'marble-gold', 'marble-fire', 'marble-emoji']);
export const VALID_BOARDS = new Set(['board-dark', 'board-cyber', 'board-wood']);

let activeAccountId = 'guest';
let activeSupabaseClient = null;
let syncTimer = null;

export function getEconomyStorageKey(userId = activeAccountId) {
  return `trendplay_economy_v2:${userId || 'guest'}`;
}

export function resolveEquipped(eco) {
  const rawMarble = eco?.equippedMarble;
  const rawBoard = eco?.equippedBoard;
  return {
    marble: VALID_MARBLES.has(rawMarble) ? rawMarble : DEFAULT_MARBLE,
    board: VALID_BOARDS.has(rawBoard) ? rawBoard : DEFAULT_BOARD
  };
}

export const SHOP_ITEMS = [
  // Balls / Marbles
  { id: 'marble-neon', category: 'marble', name: 'Neon Pulse', price: 0, preview: '🟣', desc: 'Default TRENDPLAY neon glow style.', featured: false },
  { id: 'marble-gold', category: 'marble', name: 'Royal Gold', price: 150, preview: '🟡', desc: '24K metallic gold marble skin.', badge: 'Hot', featured: true },
  { id: 'marble-fire', category: 'marble', name: 'Blaze Fire', price: 250, preview: '🔥', desc: 'Sunset flame trail marble skin.', badge: 'New', featured: true },
  { id: 'marble-emoji', category: 'marble', name: 'Arena Emoji', price: 300, preview: '😎', desc: 'Playful emoji-style tokens.' },
  // Board Themes
  { id: 'board-dark', category: 'board', name: 'Void Dark', price: 0, preview: '🌑', desc: 'Signature deep black arena surface.' },
  { id: 'board-cyber', category: 'board', name: 'Cyber Neon', price: 200, preview: '⚡', desc: 'High-contrast cyan & magenta grid glow.', badge: 'Hot', featured: true },
  { id: 'board-wood', category: 'board', name: 'Classic Wood', price: 250, preview: '🪵', desc: 'Warm tournament walnut accent.' },
  // Hint Tokens
  { id: 'hint-shabd-guess', category: 'hint', slug: 'shabd-guess', name: 'Shabd Guess Hint', price: 40, preview: '🔤', desc: '+1 Hint token for Shabd Guess.', badge: 'Popular' },
  { id: 'hint-lock-code', category: 'hint', slug: 'lock-code', name: 'Lock Code Hint', price: 40, preview: '🔢', desc: '+1 Hint token for Lock Code.' },
  { id: 'hint-emoji-film', category: 'hint', slug: 'emoji-film', name: 'Emoji Film Hint', price: 40, preview: '🎬', desc: '+1 Hint token for Emoji Film.' }
];

const DEFAULT_ECONOMY = {
  coins: 100,
  lastDailyClaimIst: '',
  lastDailyClaimAmount: 0,
  welcomeBonusClaimed: false,
  welcomeBonusClaimedFor: '',
  unlockedItems: ['marble-neon', 'board-dark'],
  equippedMarble: 'marble-neon',
  equippedBoard: 'board-dark',
  hints: {
    'shabd-guess': 1,
    'lock-code': 1,
    'emoji-film': 1
  },
  dailyWins: {
    dateIst: '',
    count: 0
  },
  dailyAds: {
    dateIst: '',
    count: 0,
    lastAt: 0
  },
  dailyTasks: {
    dateIst: '',
    claimedTasks: [],
    claimedChests: [],
    gamesPlayedToday: 0,
    winsToday: 0,
    uniqueSlugsToday: []
  }
};

export const DAILY_TASKS_LIST = [
  { id: 'daily_checkin', title: 'Daily Check-in', desc: 'Visit TRENDPLAY today and claim your starter boost.', points: 10, coins: 15, target: 1, href: null },
  { id: 'play_1_game', title: 'Play Any Game', desc: 'Finish at least 1 round in any game.', points: 20, coins: 20, target: 1, href: '/games' },
  { id: 'win_1_game', title: 'Win a Match', desc: 'Score a victory in any solo, bot, or PvP match.', points: 25, coins: 30, target: 1, href: '/games/shabd-guess' },
  { id: 'try_2_categories', title: 'Explore 2 Games', desc: 'Play 2 different games today.', points: 20, coins: 35, target: 2, href: '/games' },
  { id: 'play_3_games', title: 'Arena Hat-Trick', desc: 'Complete 3 games in a single IST day.', points: 25, coins: 40, target: 3, href: '/daily' }
];

export const MILESTONE_CHESTS = [
  { points: 10, coins: 20, label: 'Bronze' },
  { points: 40, coins: 40, label: 'Silver' },
  { points: 70, coins: 60, label: 'Gold' },
  { points: 100, coins: 100, label: 'Grand' }
];

function notifyEconomy() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('trendplay:economy-updated'));
  }
}

export function applyBoardThemeToDom(eco) {
  if (typeof document === 'undefined') return;
  const board = eco?.equippedBoard || 'board-dark';
  const theme = board.replace(/^board-/, '');
  document.documentElement.setAttribute('data-board-theme', theme);
}

function readByKey(key) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_ECONOMY,
      ...parsed,
      hints: { ...DEFAULT_ECONOMY.hints, ...(parsed.hints || {}) }
    };
  } catch {
    return null;
  }
}

export function mergeGuestIntoAccount(guestEco, accountEco, userId) {
  const g = guestEco || DEFAULT_ECONOMY;
  const a = accountEco || DEFAULT_ECONOMY;
  if (g.mergedInto === userId) return a;
  const unlocked = Array.from(new Set([...(a.unlockedItems || ['marble-neon', 'board-dark']), ...(g.unlockedItems || [])]));
  const eqAccount = resolveEquipped(a);
  const eqGuest = resolveEquipped(g);
  return {
    ...DEFAULT_ECONOMY,
    ...a,
    coins: Math.max(a.coins || 0, g.coins || 0),
    unlockedItems: unlocked,
    equippedMarble: accountEco?.equippedMarble && VALID_MARBLES.has(accountEco.equippedMarble) ? eqAccount.marble : eqGuest.marble,
    equippedBoard: accountEco?.equippedBoard && VALID_BOARDS.has(accountEco.equippedBoard) ? eqAccount.board : eqGuest.board,
    hints: {
      'shabd-guess': Math.max(a.hints?.['shabd-guess'] || 0, g.hints?.['shabd-guess'] || 0),
      'lock-code': Math.max(a.hints?.['lock-code'] || 0, g.hints?.['lock-code'] || 0),
      'emoji-film': Math.max(a.hints?.['emoji-film'] || 0, g.hints?.['emoji-film'] || 0)
    }
  };
}

export function setActiveEconomyAccount(userId) {
  const nextId = userId || 'guest';
  if (typeof window === 'undefined') {
    activeAccountId = nextId;
    return DEFAULT_ECONOMY;
  }
  try {
    window.localStorage.setItem(ACTIVE_ACCOUNT_KEY, nextId);
    const guestKey = getEconomyStorageKey('guest');
    let guestEco = readByKey(guestKey);
    if (!guestEco) {
      const legacy = readByKey(LEGACY_ECONOMY_KEY);
      if (legacy) {
        guestEco = legacy;
        window.localStorage.setItem(guestKey, JSON.stringify(legacy));
      }
    }

    if (nextId !== 'guest') {
      const accKey = getEconomyStorageKey(nextId);
      const accEco = readByKey(accKey);
      if (guestEco && guestEco.mergedInto !== nextId) {
        const merged = mergeGuestIntoAccount(guestEco, accEco, nextId);
        window.localStorage.setItem(accKey, JSON.stringify(merged));
        window.localStorage.setItem(guestKey, JSON.stringify({ ...guestEco, mergedInto: nextId }));
      } else if (!accEco) {
        window.localStorage.setItem(accKey, JSON.stringify(DEFAULT_ECONOMY));
      }
    } else if (guestEco && guestEco.mergedInto) {
      // Logout after guest was merged into a user: isolate next guest session
      window.localStorage.setItem(guestKey, JSON.stringify(DEFAULT_ECONOMY));
    }
  } catch {
    // ignore storage errors
  }
  activeAccountId = nextId;
  const current = readEconomy();
  applyBoardThemeToDom(current);
  notifyEconomy();
  return current;
}

export function readEconomy() {
  if (typeof window === 'undefined') return DEFAULT_ECONOMY;
  try {
    const storedAcc = window.localStorage.getItem(ACTIVE_ACCOUNT_KEY);
    if (storedAcc && activeAccountId === 'guest') {
      activeAccountId = storedAcc;
    }
    const key = getEconomyStorageKey(activeAccountId);
    const found = readByKey(key);
    if (found) return found;
    if (activeAccountId === 'guest') {
      const legacy = readByKey(LEGACY_ECONOMY_KEY);
      if (legacy) {
        window.localStorage.setItem(key, JSON.stringify(legacy));
        return legacy;
      }
    }
    return DEFAULT_ECONOMY;
  } catch {
    return DEFAULT_ECONOMY;
  }
}

function scheduleCosmeticsUpsert(eco) {
  if (typeof window === 'undefined' || !activeSupabaseClient || !activeAccountId || activeAccountId === 'guest') {
    return;
  }
  const userId = activeAccountId;
  const payload = {
    user_id: userId,
    owned: eco.unlockedItems || ['marble-neon', 'board-dark'],
    equipped: resolveEquipped(eco),
    hints: eco.hints || {}
  };
  try {
    window.localStorage.setItem(COSMETICS_QUEUE_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      const { error } = await activeSupabaseClient.from('user_cosmetics').upsert(payload, { onConflict: 'user_id' });
      if (!error) window.localStorage.removeItem(COSMETICS_QUEUE_KEY);
    } catch {
      // keep queued for retry
    }
  }, 500);
}

export async function syncCosmeticsWithSupabase(supabase, userId) {
  if (!supabase || !userId) return;
  activeSupabaseClient = supabase;
  setActiveEconomyAccount(userId);
  try {
    const { data, error } = await supabase
      .from('user_cosmetics')
      .select('owned, equipped, hints')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) return;
    const local = readEconomy();
    if (data) {
      const mergedOwned = Array.from(new Set([...(local.unlockedItems || []), ...(data.owned || [])]));
      const serverEq = resolveEquipped({
        equippedMarble: data.equipped?.marble,
        equippedBoard: data.equipped?.board
      });
      const next = saveEconomy({
        ...local,
        unlockedItems: mergedOwned,
        equippedMarble: serverEq.marble,
        equippedBoard: serverEq.board,
        hints: { ...local.hints, ...(data.hints || {}) }
      });
      await supabase.from('user_cosmetics').upsert({
        user_id: userId,
        owned: next.unlockedItems,
        equipped: resolveEquipped(next),
        hints: next.hints
      }, { onConflict: 'user_id' });
    } else {
      await supabase.from('user_cosmetics').upsert({
        user_id: userId,
        owned: local.unlockedItems || ['marble-neon', 'board-dark'],
        equipped: resolveEquipped(local),
        hints: local.hints || {}
      }, { onConflict: 'user_id' });
    }
  } catch {
    // non-blocking
  }
}

function saveEconomy(next) {
  if (typeof window === 'undefined') return next;
  try {
    window.localStorage.setItem(getEconomyStorageKey(activeAccountId), JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  applyBoardThemeToDom(next);
  notifyEconomy();
  scheduleCosmeticsUpsert(next);
  return next;
}

export function claimDailyCoins(isLoggedIn = false, userId = '') {
  const today = getIstDateString();
  const cur = readEconomy();
  let added = 0;
  let welcomeAdded = 0;
  let nextDailyAmt = cur.lastDailyClaimIst === today ? (cur.lastDailyClaimAmount || 0) : 0;

  if (cur.lastDailyClaimIst !== today) {
    added = isLoggedIn ? 100 : 50;
    nextDailyAmt = added;
  } else if (isLoggedIn && nextDailyAmt < 100) {
    // Guest claimed +50 earlier today, then signed in -> grant +50 difference once
    added = 100 - nextDailyAmt;
    nextDailyAmt = 100;
  }

  const alreadyWelcomed = userId
    ? cur.welcomeBonusClaimedFor === userId
    : cur.welcomeBonusClaimed;
  if (isLoggedIn && !alreadyWelcomed) {
    welcomeAdded = 500;
  }

  if (added === 0 && welcomeAdded === 0) {
    return { claimed: false, added: 0, welcomeAdded: 0, economy: cur };
  }

  const next = saveEconomy({
    ...cur,
    coins: cur.coins + added + welcomeAdded,
    lastDailyClaimIst: today,
    lastDailyClaimAmount: nextDailyAmt,
    welcomeBonusClaimed: cur.welcomeBonusClaimed || isLoggedIn,
    welcomeBonusClaimedFor: userId || cur.welcomeBonusClaimedFor
  });
  return { claimed: true, added, welcomeAdded, economy: next };
}

export function awardWinCoins(amount = 25) {
  const today = getIstDateString();
  const cur = readEconomy();
  const dw = cur.dailyWins?.dateIst === today ? cur.dailyWins : { dateIst: today, count: 0 };
  if (dw.count >= DAILY_WIN_COIN_CAP) {
    return { capped: true, added: 0, economy: cur };
  }
  const add = Math.max(0, Math.round(amount));
  const next = saveEconomy({
    ...cur,
    coins: cur.coins + add,
    dailyWins: { dateIst: today, count: dw.count + 1 }
  });
  return { capped: false, added: add, economy: next };
}

export function consumeHint(slug) {
  const cur = readEconomy();
  const count = cur.hints?.[slug] || 0;
  if (count <= 0) return { ok: false, remaining: 0, economy: cur };
  const next = saveEconomy({
    ...cur,
    hints: { ...cur.hints, [slug]: count - 1 }
  });
  return { ok: true, remaining: count - 1, economy: next };
}

export function getAdStatus(dailyLimit = 5, cooldownSec = 60, nowMs = Date.now()) {
  const today = getIstDateString();
  const cur = readEconomy();
  const da = cur.dailyAds?.dateIst === today ? cur.dailyAds : { dateIst: today, count: 0, lastAt: 0 };
  if (da.count >= dailyLimit) {
    return { limitReached: true, cooldownLeft: 0, count: da.count };
  }
  const elapsedSec = da.lastAt ? Math.floor((nowMs - da.lastAt) / 1000) : cooldownSec;
  const cooldownLeft = Math.max(0, cooldownSec - elapsedSec);
  return { limitReached: false, cooldownLeft, count: da.count };
}

export function recordRewardedAdCoin(amount = 20) {
  const today = getIstDateString();
  const cur = readEconomy();
  const da = cur.dailyAds?.dateIst === today ? cur.dailyAds : { dateIst: today, count: 0, lastAt: 0 };
  const add = Math.max(1, Math.min(100, Math.round(amount)));
  const next = saveEconomy({
    ...cur,
    coins: cur.coins + add,
    dailyAds: { dateIst: today, count: da.count + 1, lastAt: Date.now() }
  });
  return { ok: true, added: add, economy: next };
}

export function buyOrEquipShopItem(itemId) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Item not found.' };

  const cur = readEconomy();
  if (item.category === 'hint') {
    if (cur.coins < item.price) return { ok: false, error: 'Not enough coins.' };
    const next = saveEconomy({
      ...cur,
      coins: cur.coins - item.price,
      hints: {
        ...cur.hints,
        [item.slug]: (cur.hints[item.slug] || 0) + 1
      }
    });
    return { ok: true, action: 'bought_hint', economy: next };
  }

  const unlocked = new Set(cur.unlockedItems || []);
  let coins = cur.coins;
  if (!unlocked.has(item.id)) {
    if (coins < item.price) return { ok: false, error: 'Not enough coins.' };
    coins -= item.price;
    unlocked.add(item.id);
  }

  const next = saveEconomy({
    ...cur,
    coins,
    unlockedItems: Array.from(unlocked),
    equippedMarble: item.category === 'marble' ? item.id : cur.equippedMarble,
    equippedBoard: item.category === 'board' ? item.id : cur.equippedBoard
  });
  return { ok: true, action: 'equipped', economy: next };
}

export function equipItem(itemId) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item || (item.category !== 'marble' && item.category !== 'board')) {
    return { ok: false, error: 'Item not found.' };
  }
  const cur = readEconomy();
  const unlocked = new Set(cur.unlockedItems || []);
  if (!unlocked.has(itemId)) {
    return { ok: false, error: 'Item not owned.' };
  }
  const next = saveEconomy({
    ...cur,
    equippedMarble: item.category === 'marble' ? item.id : cur.equippedMarble,
    equippedBoard: item.category === 'board' ? item.id : cur.equippedBoard
  });
  return { ok: true, action: 'equipped', economy: next };
}

function normalizeDailyTasks(cur) {
  const today = getIstDateString();
  const dt = cur.dailyTasks || DEFAULT_ECONOMY.dailyTasks;
  if (dt.dateIst === today) return dt;
  return {
    dateIst: today,
    claimedTasks: [],
    claimedChests: [],
    gamesPlayedToday: 0,
    winsToday: 0,
    uniqueSlugsToday: []
  };
}

export function getDailyTasksState() {
  const cur = readEconomy();
  const dt = normalizeDailyTasks(cur);
  const progressMap = {
    daily_checkin: 1,
    play_1_game: Math.min(1, dt.gamesPlayedToday),
    win_1_game: Math.min(1, dt.winsToday),
    try_2_categories: Math.min(2, (dt.uniqueSlugsToday || []).length),
    play_3_games: Math.min(3, dt.gamesPlayedToday)
  };
  const points = DAILY_TASKS_LIST.reduce(
    (sum, t) => (dt.claimedTasks.includes(t.id) ? sum + t.points : sum),
    0
  );
  return { ...dt, progressMap, points, coins: cur.coins };
}

export function recordDailyTaskProgress({ slug, won }) {
  if (typeof window === 'undefined') return;
  const cur = readEconomy();
  const dt = normalizeDailyTasks(cur);
  const slugs = new Set(dt.uniqueSlugsToday || []);
  if (slug) slugs.add(slug);
  saveEconomy({
    ...cur,
    dailyTasks: {
      ...dt,
      gamesPlayedToday: dt.gamesPlayedToday + 1,
      winsToday: dt.winsToday + (won ? 1 : 0),
      uniqueSlugsToday: Array.from(slugs)
    }
  });
}

export function claimDailyTask(taskId) {
  const task = DAILY_TASKS_LIST.find((t) => t.id === taskId);
  if (!task) return { ok: false, error: 'Task not found.' };
  const cur = readEconomy();
  const dt = normalizeDailyTasks(cur);
  if (dt.claimedTasks.includes(taskId)) return { ok: false, error: 'Already claimed.' };
  const state = getDailyTasksState();
  if ((state.progressMap[taskId] || 0) < task.target) {
    return { ok: false, error: 'Complete the task first.' };
  }
  const next = saveEconomy({
    ...cur,
    coins: cur.coins + task.coins,
    dailyTasks: {
      ...dt,
      claimedTasks: [...dt.claimedTasks, taskId]
    }
  });
  return { ok: true, added: task.coins, economy: next };
}

export function claimMilestoneChest(pointsThreshold) {
  const chest = MILESTONE_CHESTS.find((c) => c.points === pointsThreshold);
  if (!chest) return { ok: false, error: 'Chest not found.' };
  const cur = readEconomy();
  const dt = normalizeDailyTasks(cur);
  if (dt.claimedChests.includes(pointsThreshold)) return { ok: false, error: 'Chest already claimed.' };
  const state = getDailyTasksState();
  if (state.points < pointsThreshold) return { ok: false, error: `Need ${pointsThreshold} task points.` };
  const next = saveEconomy({
    ...cur,
    coins: cur.coins + chest.coins,
    dailyTasks: {
      ...dt,
      claimedChests: [...dt.claimedChests, pointsThreshold]
    }
  });
  return { ok: true, added: chest.coins, economy: next };
}

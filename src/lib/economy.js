/* NOTE: Coins and unlocks are client-side play-money in localStorage and can be edited by the user. */
import { getIstDateString } from './games.js';

const LEGACY_ECONOMY_KEY = 'trendplay_economy_v1';
const ACTIVE_ACCOUNT_KEY = 'trendplay_active_account_v1';
const COSMETICS_QUEUE_KEY = 'trendplay_cosmetics_queue_v1';
export const DAILY_WIN_COIN_CAP = 8;
export const DEFAULT_MARBLE = 'marble-neon';
export const DEFAULT_BOARD = 'board-dark';
export const DEFAULT_CARDBACK = 'jk-back-neon';
export const VALID_MARBLES = new Set(['marble-neon', 'marble-gold', 'marble-fire', 'marble-emoji']);
export const VALID_BOARDS = new Set(['board-dark', 'board-cyber', 'board-wood']);

let activeAccountId = 'guest';
let activeSupabaseClient = null;
let syncTimer = null;

export function getEconomyStorageKey(userId = activeAccountId) {
  return `trendplay_economy_v2:${userId || 'guest'}`;
}

export function getServerNowMs(eco) {
  return Date.now() + (Number(eco?.serverDeltaMs) || 0);
}

export function resolveEquipped(eco, validIds = null) {
  const rawMarble = eco?.equippedMarble;
  const rawBoard = eco?.equippedBoard;
  const rawCardback = eco?.equippedCardback;
  return {
    marble: VALID_MARBLES.has(rawMarble) || validIds?.has(rawMarble) ? rawMarble : DEFAULT_MARBLE,
    board: VALID_BOARDS.has(rawBoard) || validIds?.has(rawBoard) ? rawBoard : DEFAULT_BOARD,
    cardback: rawCardback === DEFAULT_CARDBACK || validIds?.has(rawCardback) ? rawCardback : DEFAULT_CARDBACK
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
  { id: 'hint-emoji-film', category: 'hint', slug: 'emoji-film', name: 'Emoji Film Hint', price: 40, preview: '🎬', desc: '+1 Hint token for Emoji Film.' },
  { id: 'hint-word-ladder', category: 'hint', slug: 'word-ladder', name: 'Word Ladder Hint', price: 40, preview: '🪜', desc: '+1 Hint token for Word Ladder.' },
  { id: 'hint-universal', category: 'hint', slug: 'universal', name: 'Universal Game Hint', price: 50, preview: '💡', desc: '+1 Hint token usable in all 14 puzzle & quiz games.', badge: 'Best Value', featured: true },
  { id: 'jk-back-neon', category: 'cardback', name: 'Neon Deck Back', price: 0, badge: 'New', preview: '🃏', desc: 'Signature TRENDPLAY neon card back for Jackaroo.' },
  { id: 'avatar-neon-fox', category: 'avatar', name: 'Neon Fox', price: 0, badge: 'New', preview: '🦊', desc: 'Cyber-neon fox profile avatar.' },
  { id: 'avatar-cyber-bolt', category: 'avatar', name: 'Cyber Bolt', price: 120, badge: 'Hot', preview: '⚡', desc: 'High-voltage cyber bolt avatar.' },
  { id: 'avatar-arena-crown', category: 'avatar', name: 'Arena Crown', price: 200, badge: 'Popular', preview: '👑', desc: 'Royal neon crown for arena champions.' },
  { id: 'avatar-pixel-dragon', category: 'avatar', name: 'Pixel Dragon', price: 180, badge: 'New', preview: '🐉', desc: 'Retro arcade dragon profile avatar.' },
  { id: 'avatar-rocket-ace', category: 'avatar', name: 'Rocket Ace', price: 140, preview: '🚀', desc: 'Supersonic neon rocket avatar.' },
  { id: 'avatar-shadow-ninja', category: 'avatar', name: 'Shadow Ninja', price: 160, preview: '🥷', desc: 'Stealth cyber ninja profile avatar.' },
  { id: 'avatar-cosmic-star', category: 'avatar', name: 'Cosmic Star', price: 150, preview: '🌟', desc: 'Glowing galaxy star profile avatar.' },
  { id: 'avatar-game-pad', category: 'avatar', name: 'Arcade Pad', price: 100, preview: '🎮', desc: 'Classic neon gamepad profile avatar.' }
];

const DEFAULT_ECONOMY = {
  coins: 100,
  lastDailyClaimIst: '',
  lastDailyClaimAmount: 0,
  welcomeBonusClaimed: false,
  welcomeBonusClaimedFor: '',
  unlockedItems: ['marble-neon', 'board-dark', 'jk-back-neon', 'avatar-neon-fox'],
  equippedMarble: 'marble-neon',
  equippedBoard: 'board-dark',
  equippedCardback: 'jk-back-neon',
  equippedAvatar: 'avatar-neon-fox',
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
    const rpcRes = await supabase.rpc('cosmetics_get');
    if (!rpcRes.error && rpcRes.data) {
      const local = readEconomy();
      const d = rpcRes.data;
      const serverNowMs = d.serverNow ? new Date(d.serverNow).getTime() : Date.now();
      const serverDeltaMs = Number.isFinite(serverNowMs) ? serverNowMs - Date.now() : 0;
      const mergedOwned = Array.from(new Set([...(local.unlockedItems || []), ...(d.owned || [])]));
      const eq = d.equipped || {};
      saveEconomy({
        ...local,
        unlockedItems: mergedOwned,
        equippedMarble: eq.marble || local.equippedMarble || DEFAULT_MARBLE,
        equippedBoard: eq.board || local.equippedBoard || DEFAULT_BOARD,
        equippedCardback: eq.cardback || local.equippedCardback || DEFAULT_CARDBACK,
        grants: Array.isArray(d.grants) ? d.grants : [],
        notices: Array.isArray(d.notices) ? d.notices : [],
        serverDeltaMs
      });
      return;
    }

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
        equippedBoard: data.equipped?.board,
        equippedCardback: data.equipped?.cardback
      });
      const next = saveEconomy({
        ...local,
        unlockedItems: mergedOwned,
        equippedMarble: serverEq.marble,
        equippedBoard: serverEq.board,
        equippedCardback: serverEq.cardback,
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

const DAILY_CLAIM_LOCK_KEY = 'trendplay_daily_claim_lock_v1';

function readDailyClaimLock(today) {
  if (typeof window === 'undefined') return { dateIst: today, guestClaimed: false, guestAmount: 0, users: {} };
  try {
    const raw = window.localStorage.getItem(DAILY_CLAIM_LOCK_KEY);
    if (!raw) return { dateIst: today, guestClaimed: false, guestAmount: 0, users: {} };
    const parsed = JSON.parse(raw);
    if (parsed?.dateIst !== today) return { dateIst: today, guestClaimed: false, guestAmount: 0, users: {} };
    return {
      dateIst: today,
      guestClaimed: Boolean(parsed.guestClaimed),
      guestAmount: Number(parsed.guestAmount || 0),
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
      claimedTasks: Array.isArray(parsed.claimedTasks) ? parsed.claimedTasks : [],
      claimedChests: Array.isArray(parsed.claimedChests) ? parsed.claimedChests : []
    };
  } catch {
    return { dateIst: today, guestClaimed: false, guestAmount: 0, users: {}, claimedTasks: [], claimedChests: [] };
  }
}

function writeDailyClaimLock(lock) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_CLAIM_LOCK_KEY, JSON.stringify(lock));
  } catch {
    // ignore storage errors
  }
}

export function isDailyCoinsClaimedToday(isLoggedIn = false, userId = '') {
  const today = getIstDateString();
  const cur = readEconomy();
  const lock = readDailyClaimLock(today);
  if (!isLoggedIn) {
    return cur.lastDailyClaimIst === today || lock.guestClaimed;
  }
  const userAmt = userId ? (lock.users[userId] || 0) : (lock.guestAmount || 0);
  const effectiveAmt = Math.max(cur.lastDailyClaimIst === today ? (cur.lastDailyClaimAmount || 0) : 0, userAmt);
  return effectiveAmt >= 100;
}

export function claimDailyCoins(isLoggedIn = false, userId = '') {
  const today = getIstDateString();
  const cur = readEconomy();
  const lock = readDailyClaimLock(today);
  let added = 0;
  let welcomeAdded = 0;
  const curAmt = cur.lastDailyClaimIst === today ? (cur.lastDailyClaimAmount || 0) : 0;
  const lockAmt = isLoggedIn
    ? Math.max(userId ? (lock.users[userId] || 0) : 0, lock.guestAmount || 0)
    : (lock.guestClaimed ? Math.max(50, lock.guestAmount || 50) : 0);
  let nextDailyAmt = Math.max(curAmt, lockAmt);

  if (nextDailyAmt === 0) {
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

  writeDailyClaimLock({
    ...lock,
    dateIst: today,
    guestClaimed: lock.guestClaimed || !isLoggedIn || nextDailyAmt > 0,
    guestAmount: Math.max(lock.guestAmount || 0, nextDailyAmt),
    users: userId ? { ...lock.users, [userId]: Math.max(lock.users[userId] || 0, nextDailyAmt) } : lock.users
  });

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
  const specific = cur.hints?.[slug] || 0;
  if (specific > 0) {
    const next = saveEconomy({
      ...cur,
      hints: { ...cur.hints, [slug]: specific - 1 }
    });
    return { ok: true, remaining: (specific - 1) + (cur.hints?.universal || 0), economy: next };
  }
  const uni = cur.hints?.universal || 0;
  if (uni > 0) {
    const next = saveEconomy({
      ...cur,
      hints: { ...cur.hints, universal: uni - 1 }
    });
    return { ok: true, remaining: uni - 1, economy: next };
  }
  return { ok: false, remaining: 0, economy: cur };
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

export function normalizeExpiredGrants(nowMs = Date.now()) {
  const cur = readEconomy();
  const grants = Array.isArray(cur.grants) ? cur.grants : [];
  if (grants.length === 0) return cur;
  const active = grants.filter((g) => new Date(g.expires_at).getTime() > nowMs);
  const activeIds = new Set(active.map((g) => g.item_id));
  const unlocked = new Set(cur.unlockedItems || []);
  let nextMarble = cur.equippedMarble || DEFAULT_MARBLE;
  let nextBoard = cur.equippedBoard || DEFAULT_BOARD;
  let nextCardback = cur.equippedCardback || DEFAULT_CARDBACK;
  let changed = active.length !== grants.length;

  if (nextMarble !== DEFAULT_MARBLE && !unlocked.has(nextMarble) && !activeIds.has(nextMarble)) {
    nextMarble = DEFAULT_MARBLE;
    changed = true;
  }
  if (nextBoard !== DEFAULT_BOARD && !unlocked.has(nextBoard) && !activeIds.has(nextBoard)) {
    nextBoard = DEFAULT_BOARD;
    changed = true;
  }
  if (nextCardback !== DEFAULT_CARDBACK && !unlocked.has(nextCardback) && !activeIds.has(nextCardback)) {
    nextCardback = DEFAULT_CARDBACK;
    changed = true;
  }
  if (!changed) return cur;
  return saveEconomy({
    ...cur,
    grants: active,
    equippedMarble: nextMarble,
    equippedBoard: nextBoard,
    equippedCardback: nextCardback
  });
}

export function buyOrEquipShopItem(itemId, opts = {}) {
  const list = Array.isArray(opts.catalogItems) && opts.catalogItems.length ? opts.catalogItems : SHOP_ITEMS;
  const item = list.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Item not found.' };

  const cur = readEconomy();
  const nowMs = getServerNowMs(cur);
  const effectivePrice =
    item.freeUntil && new Date(item.freeUntil).getTime() > nowMs
      ? 0
      : typeof item.salePrice === 'number' && item.salePrice < item.price && (!item.saleEndsAt || new Date(item.saleEndsAt).getTime() > nowMs)
        ? item.salePrice
        : Number(item.price || 0);

  if (typeof opts.expectedPrice === 'number' && effectivePrice !== opts.expectedPrice) {
    return { ok: false, error: 'Price updated, tap again.', priceChanged: true };
  }

  if (item.category === 'hint') {
    if (item.retired || (item.endsAt && new Date(item.endsAt).getTime() <= nowMs)) {
      return { ok: false, error: 'This hint is no longer available.' };
    }
    if (cur.coins < effectivePrice) return { ok: false, error: 'Not enough coins.' };
    const hintKey = item.hintSlug || item.slug;
    const next = saveEconomy({
      ...cur,
      coins: cur.coins - effectivePrice,
      hints: {
        ...cur.hints,
        [hintKey]: (cur.hints[hintKey] || 0) + 1
      }
    });
    return { ok: true, action: 'bought_hint', economy: next };
  }

  const unlocked = new Set(cur.unlockedItems || []);
  const activeGrant = (cur.grants || []).some((g) => g.item_id === item.id && new Date(g.expires_at).getTime() > nowMs);
  const isGlobalFree = Boolean(item.freeUntil && new Date(item.freeUntil).getTime() > nowMs);
  let coins = cur.coins;

  if (!unlocked.has(item.id) && !activeGrant && !isGlobalFree) {
    if (item.retired || (item.endsAt && new Date(item.endsAt).getTime() <= nowMs)) {
      return { ok: false, error: 'This item is no longer for sale.' };
    }
    if (coins < effectivePrice) return { ok: false, error: 'Not enough coins.' };
    coins -= effectivePrice;
    unlocked.add(item.id);
  }

  const next = saveEconomy({
    ...cur,
    coins,
    unlockedItems: Array.from(unlocked),
    equippedMarble: item.category === 'marble' ? item.id : cur.equippedMarble,
    equippedBoard: item.category === 'board' ? item.id : cur.equippedBoard,
    equippedCardback: item.category === 'cardback' ? item.id : cur.equippedCardback,
    equippedAvatar: item.category === 'avatar' ? item.id : cur.equippedAvatar
  });
  return { ok: true, action: 'equipped', economy: next };
}

export function equipItem(itemId, catalogItems = null) {
  const list = Array.isArray(catalogItems) && catalogItems.length ? catalogItems : SHOP_ITEMS;
  const item = list.find((i) => i.id === itemId);
  if (!item || !['marble', 'board', 'cardback', 'avatar'].includes(item.category)) {
    return { ok: false, error: 'Item not found.' };
  }
  const cur = readEconomy();
  const nowMs = getServerNowMs(cur);
  const unlocked = new Set(cur.unlockedItems || []);
  const activeGrant = (cur.grants || []).some((g) => g.item_id === itemId && new Date(g.expires_at).getTime() > nowMs);
  const isGlobalFree = Boolean(item.freeUntil && new Date(item.freeUntil).getTime() > nowMs);
  if (!unlocked.has(itemId) && !activeGrant && !isGlobalFree) {
    return { ok: false, error: 'Item not owned.' };
  }
  const next = saveEconomy({
    ...cur,
    equippedMarble: item.category === 'marble' ? item.id : cur.equippedMarble,
    equippedBoard: item.category === 'board' ? item.id : cur.equippedBoard,
    equippedCardback: item.category === 'cardback' ? item.id : cur.equippedCardback,
    equippedAvatar: item.category === 'avatar' ? item.id : cur.equippedAvatar
  });
  return { ok: true, action: 'equipped', economy: next };
}

function normalizeDailyTasks(cur) {
  const today = getIstDateString();
  const lock = readDailyClaimLock(today);
  const dt = cur.dailyTasks || DEFAULT_ECONOMY.dailyTasks;
  if (dt.dateIst === today) {
    return {
      ...dt,
      claimedTasks: Array.from(new Set([...(dt.claimedTasks || []), ...(lock.claimedTasks || [])])),
      claimedChests: Array.from(new Set([...(dt.claimedChests || []), ...(lock.claimedChests || [])]))
    };
  }
  return {
    dateIst: today,
    claimedTasks: [...(lock.claimedTasks || [])],
    claimedChests: [...(lock.claimedChests || [])],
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
  const nextTasks = Array.from(new Set([...dt.claimedTasks, taskId]));
  const lock = readDailyClaimLock(dt.dateIst);
  writeDailyClaimLock({ ...lock, claimedTasks: Array.from(new Set([...(lock.claimedTasks || []), taskId])) });
  const next = saveEconomy({
    ...cur,
    coins: cur.coins + task.coins,
    dailyTasks: {
      ...dt,
      claimedTasks: nextTasks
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
  const nextChests = Array.from(new Set([...dt.claimedChests, pointsThreshold]));
  const lock = readDailyClaimLock(dt.dateIst);
  writeDailyClaimLock({ ...lock, claimedChests: Array.from(new Set([...(lock.claimedChests || []), pointsThreshold])) });
  const next = saveEconomy({
    ...cur,
    coins: cur.coins + chest.coins,
    dailyTasks: {
      ...dt,
      claimedChests: nextChests
    }
  });
  return { ok: true, added: chest.coins, economy: next };
}

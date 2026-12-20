import { getIstDateString } from './games.js';

const ECONOMY_KEY = 'trendplay_economy_v1';

export const SHOP_ITEMS = [
  // Balls / Marbles
  { id: 'marble-neon', category: 'marble', name: 'Neon Pulse', price: 0, preview: '🟣', desc: 'Default TRENDPLAY neon glow style.' },
  { id: 'marble-gold', category: 'marble', name: 'Royal Gold', price: 150, preview: '🟡', desc: '24K metallic gold marble skin.' },
  { id: 'marble-fire', category: 'marble', name: 'Blaze Fire', price: 250, preview: '🔥', desc: 'Sunset flame trail marble skin.' },
  { id: 'marble-emoji', category: 'marble', name: 'Arena Emoji', price: 300, preview: '😎', desc: 'Playful emoji-style tokens.' },
  // Board Themes
  { id: 'board-dark', category: 'board', name: 'Void Dark', price: 0, preview: '🌑', desc: 'Signature deep black arena surface.' },
  { id: 'board-cyber', category: 'board', name: 'Cyber Neon', price: 200, preview: '⚡', desc: 'High-contrast cyan & magenta grid glow.' },
  { id: 'board-wood', category: 'board', name: 'Classic Wood', price: 250, preview: '🪵', desc: 'Warm tournament walnut accent.' },
  // Hint Tokens
  { id: 'hint-shabd-guess', category: 'hint', slug: 'shabd-guess', name: 'Shabd Guess Hint', price: 40, preview: '🔤', desc: '+1 Hint token for Shabd Guess.' },
  { id: 'hint-lock-code', category: 'hint', slug: 'lock-code', name: 'Lock Code Hint', price: 40, preview: '🔢', desc: '+1 Hint token for Lock Code.' },
  { id: 'hint-emoji-film', category: 'hint', slug: 'emoji-film', name: 'Emoji Film Hint', price: 40, preview: '🎬', desc: '+1 Hint token for Emoji Film.' }
];

const DEFAULT_ECONOMY = {
  coins: 100,
  lastDailyClaimIst: '',
  welcomeBonusClaimed: false,
  unlockedItems: ['marble-neon', 'board-dark'],
  equippedMarble: 'marble-neon',
  equippedBoard: 'board-dark',
  hints: {
    'shabd-guess': 1,
    'lock-code': 1,
    'emoji-film': 1
  }
};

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

export function readEconomy() {
  if (typeof window === 'undefined') return DEFAULT_ECONOMY;
  try {
    const raw = window.localStorage.getItem(ECONOMY_KEY);
    if (!raw) return DEFAULT_ECONOMY;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_ECONOMY,
      ...parsed,
      hints: { ...DEFAULT_ECONOMY.hints, ...(parsed.hints || {}) }
    };
  } catch {
    return DEFAULT_ECONOMY;
  }
}

function saveEconomy(next) {
  if (typeof window === 'undefined') return next;
  try {
    window.localStorage.setItem(ECONOMY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  applyBoardThemeToDom(next);
  notifyEconomy();
  return next;
}

export function claimDailyCoins(isLoggedIn = false) {
  const today = getIstDateString();
  const cur = readEconomy();
  let added = 0;
  let welcomeAdded = 0;

  if (cur.lastDailyClaimIst !== today) {
    added = isLoggedIn ? 100 : 50;
  }
  if (isLoggedIn && !cur.welcomeBonusClaimed) {
    welcomeAdded = 500;
  }

  if (added === 0 && welcomeAdded === 0) {
    return { claimed: false, added: 0, welcomeAdded: 0, economy: cur };
  }

  const next = saveEconomy({
    ...cur,
    coins: cur.coins + added + welcomeAdded,
    lastDailyClaimIst: today,
    welcomeBonusClaimed: cur.welcomeBonusClaimed || isLoggedIn
  });
  return { claimed: true, added, welcomeAdded, economy: next };
}

export function awardWinCoins(amount = 25) {
  const cur = readEconomy();
  const next = saveEconomy({
    ...cur,
    coins: cur.coins + Math.max(0, Math.round(amount))
  });
  return next;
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

export function grantRewardedAdBonus(type = 'coins') {
  const cur = readEconomy();
  if (type === 'hint') {
    const next = saveEconomy({
      ...cur,
      hints: {
        ...cur.hints,
        'shabd-guess': (cur.hints['shabd-guess'] || 0) + 1
      }
    });
    return { ok: true, economy: next };
  }
  const next = saveEconomy({ ...cur, coins: cur.coins + 100 });
  return { ok: true, economy: next };
}

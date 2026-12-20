import { SHOP_ITEMS } from './economy.js';

const CATALOG_CACHE_KEY = 'trendplay_shop_catalog_v1';
const CACHE_TTL_MS = 10 * 60 * 1000;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

let memCache = null;

export function getBuiltinCatalogItems() {
  return SHOP_ITEMS.map((item) => ({
    ...item,
    description: item.desc || '',
    salePrice: null,
    saleEndsAt: null,
    imageUrl: null,
    badge: item.badge || null,
    featured: Boolean(item.featured),
    dailyOffer: item.id === 'marble-gold' || item.id === 'board-cyber',
    games: item.slug ? [item.slug] : ['all'],
    hintSlug: item.slug || null,
    style: {},
    startsAt: null,
    endsAt: null,
    freeUntil: null,
    retired: false
  }));
}

export function resolveMarbleStyle(item) {
  const s = item?.style || {};
  return {
    base: HEX_RE.test(s.base || '') ? s.base : '#FF2EA6',
    glow: HEX_RE.test(s.glow || '') ? s.glow : '#00E5FF',
    ring: HEX_RE.test(s.ring || '') ? s.ring : '#FFFFFF',
    shine: typeof s.shine === 'number' ? Math.max(0, Math.min(1, s.shine)) : 0.6,
    pattern: ['none', 'stripes', 'dots', 'swirl'].includes(s.pattern) ? s.pattern : 'none',
    emoji: typeof s.emoji === 'string' && [...s.emoji].length <= 1 ? s.emoji : ''
  };
}

export function resolveBoardStyle(item) {
  const s = item?.style || {};
  return {
    surface: HEX_RE.test(s.surface || '') ? s.surface : '#0D0A18',
    line: HEX_RE.test(s.line || '') ? s.line : '#7C3AED',
    frame: HEX_RE.test(s.frame || '') ? s.frame : '#FF2EA6',
    accent: HEX_RE.test(s.accent || '') ? s.accent : '#00E5FF',
    squareA: HEX_RE.test(s.squareA || '') ? s.squareA : '#1A1230',
    squareB: HEX_RE.test(s.squareB || '') ? s.squareB : '#241A45'
  };
}

export function getEffectivePrice(item, nowMs = Date.now()) {
  if (!item) return 0;
  if (item.freeUntil && new Date(item.freeUntil).getTime() > nowMs) return 0;
  if (
    typeof item.salePrice === 'number' &&
    item.salePrice < item.price &&
    (!item.saleEndsAt || new Date(item.saleEndsAt).getTime() > nowMs)
  ) {
    return item.salePrice;
  }
  return Number(item.price || 0);
}

export function isItemActiveNow(item, nowMs = Date.now()) {
  if (!item || item.retired) return false;
  if (item.startsAt && new Date(item.startsAt).getTime() > nowMs) return false;
  if (item.endsAt && new Date(item.endsAt).getTime() <= nowMs) return false;
  return true;
}

export function getCachedCatalog() {
  if (memCache && Date.now() - memCache.ts < CACHE_TTL_MS) {
    return memCache;
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(CATALOG_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && Date.now() - parsed.ts < CACHE_TTL_MS) {
          memCache = parsed;
          return parsed;
        }
      }
    } catch {
      // ignore
    }
  }
  return { items: getBuiltinCatalogItems(), banners: [], fallback: true, ts: 0 };
}

export async function getCatalog({ force = false } = {}) {
  if (!force) {
    const cached = getCachedCatalog();
    if (cached.ts && Date.now() - cached.ts < CACHE_TTL_MS) return cached;
  }

  const base = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  if (!base) {
    const fb = { items: getBuiltinCatalogItems(), banners: [], fallback: true, ts: Date.now() };
    memCache = fb;
    return fb;
  }

  try {
    const [itemsRes, bannersRes] = await Promise.all([
      fetch(`${base}/api/shop/items`, { cache: 'no-store' }),
      fetch(`${base}/api/shop/banners`, { cache: 'no-store' })
    ]);
    const itemsJson = itemsRes.ok ? await itemsRes.json() : { fallback: true };
    const bannersJson = bannersRes.ok ? await bannersRes.json() : { banners: [] };

    if (itemsJson.fallback || !Array.isArray(itemsJson.items) || itemsJson.items.length === 0) {
      const fb = { items: getBuiltinCatalogItems(), banners: bannersJson.banners || [], fallback: true, ts: Date.now() };
      memCache = fb;
      return fb;
    }

    const result = {
      items: itemsJson.items,
      banners: Array.isArray(bannersJson.banners) ? bannersJson.banners : [],
      fallback: false,
      ts: Date.now()
    };
    memCache = result;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(result));
      } catch {
        // ignore
      }
    }
    return result;
  } catch {
    const fb = { items: getBuiltinCatalogItems(), banners: [], fallback: true, ts: Date.now() };
    memCache = fb;
    return fb;
  }
}

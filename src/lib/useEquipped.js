'use client';

import { useState, useEffect } from 'react';
import {
  DEFAULT_MARBLE,
  DEFAULT_BOARD,
  DEFAULT_CARDBACK,
  readEconomy,
  resolveEquipped,
  getServerNowMs,
  normalizeExpiredGrants
} from './economy.js';
import { getCachedCatalog, resolveMarbleStyle, resolveBoardStyle } from './shopCatalog.js';

export { DEFAULT_MARBLE, DEFAULT_BOARD, DEFAULT_CARDBACK, resolveEquipped };

export function resolveEquippedForGame(eco, gameSlug, catalogItems = [], nowMs = Date.now()) {
  const byId = new Map((catalogItems || []).map((i) => [i.id, i]));
  const base = resolveEquipped(eco, new Set(byId.keys()));

  const appliesToGame = (item) => {
    if (!item || !gameSlug) return true;
    const g = item.games;
    if (!Array.isArray(g) || g.length === 0) return true;
    return g.includes('all') || g.includes(gameSlug);
  };

  const mItem = byId.get(base.marble);
  const bItem = byId.get(base.board);
  const cItem = byId.get(base.cardback);

  const activeMarble = appliesToGame(mItem) ? base.marble : DEFAULT_MARBLE;
  const activeBoard = appliesToGame(bItem) ? base.board : DEFAULT_BOARD;
  const activeCardback = appliesToGame(cItem) ? base.cardback : DEFAULT_CARDBACK;

  return {
    marble: activeMarble,
    board: activeBoard,
    cardback: activeCardback,
    marbleStyle: resolveMarbleStyle(byId.get(activeMarble)),
    boardStyle: resolveBoardStyle(byId.get(activeBoard)),
    cardbackUrl: byId.get(activeCardback)?.imageUrl || null,
    grants: (eco?.grants || []).filter((g) => new Date(g.expires_at).getTime() > nowMs)
  };
}

export function useEquipped(gameSlug = null) {
  const [state, setState] = useState(() => {
    const eco = readEconomy();
    const cat = getCachedCatalog();
    return resolveEquippedForGame(eco, gameSlug, cat.items, getServerNowMs(eco));
  });

  useEffect(() => {
    const refresh = () => {
      const eco = readEconomy();
      const nowMs = getServerNowMs(eco);
      normalizeExpiredGrants(nowMs);
      const cat = getCachedCatalog();
      setState(resolveEquippedForGame(readEconomy(), gameSlug, cat.items, nowMs));
    };

    refresh();
    window.addEventListener('trendplay:economy-updated', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);

    // Schedule re-check at earliest active grant expiry
    const eco = readEconomy();
    const nowMs = getServerNowMs(eco);
    const soonest = (eco.grants || [])
      .map((g) => new Date(g.expires_at).getTime() - nowMs)
      .filter((ms) => ms > 0)
      .sort((a, b) => a - b)[0];
    const timer = soonest ? setTimeout(refresh, Math.min(soonest + 250, 2147483647)) : null;

    return () => {
      window.removeEventListener('trendplay:economy-updated', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
      if (timer) clearTimeout(timer);
    };
  }, [gameSlug]);

  return state;
}

'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getStatusApiBase, resolveGameStatus } from '@/lib/gameStatus';

const GameStatusContext = createContext({});

export function GameStatusProvider({ initialStatuses = {}, children }) {
  const pathname = usePathname();
  const [statuses, setStatuses] = useState(initialStatuses);

  useEffect(() => {
    const base = getStatusApiBase();
    if (!base) return undefined;

    const isGamePage = pathname?.startsWith('/games/');
    const intervalMs = isGamePage ? 60_000 : 300_000;

    let cancelled = false;
    async function poll() {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => ctrl.abort(), 2000) : null;
      try {
        const res = await fetch(`${base}/api/games/status`, {
          cache: 'no-store',
          signal: ctrl ? ctrl.signal : undefined
        });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const map = {};
        for (const row of data?.games || []) {
          if (row?.slug) map[row.slug] = row;
        }
        setStatuses(map);
      } catch {
        // Fail-open: keep existing state
      } finally {
        if (tid) clearTimeout(tid);
      }
    }

    const onMaint = (e) => {
      const detail = e?.detail;
      if (detail?.slug) {
        setStatuses((prev) => ({
          ...prev,
          [detail.slug]: {
            slug: detail.slug,
            status: 'maintenance',
            message: detail.message || null,
            until: detail.until || null
          }
        }));
      }
    };

    window.addEventListener('trendplay:game-maintenance', onMaint);
    const id = setInterval(poll, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener('trendplay:game-maintenance', onMaint);
    };
  }, [pathname]);

  return (
    <GameStatusContext.Provider value={statuses}>
      {children}
    </GameStatusContext.Provider>
  );
}

export function useGameStatuses() {
  return useContext(GameStatusContext);
}

export function useGameStatus(slug) {
  const map = useContext(GameStatusContext);
  return resolveGameStatus(map, slug);
}

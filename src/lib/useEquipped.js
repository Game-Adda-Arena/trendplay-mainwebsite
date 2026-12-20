'use client';

import { useState, useEffect } from 'react';
import {
  DEFAULT_MARBLE,
  DEFAULT_BOARD,
  VALID_MARBLES,
  VALID_BOARDS,
  readEconomy,
  resolveEquipped
} from './economy.js';

export { DEFAULT_MARBLE, DEFAULT_BOARD, VALID_MARBLES, VALID_BOARDS, resolveEquipped };

export function useEquipped() {
  const [equipped, setEquipped] = useState(() => resolveEquipped(readEconomy()));

  useEffect(() => {
    const refresh = () => setEquipped(resolveEquipped(readEconomy()));
    refresh();
    window.addEventListener('trendplay:economy-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('trendplay:economy-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return equipped;
}

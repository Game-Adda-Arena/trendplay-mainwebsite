export function getStatusApiBase() {
  return (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/$/, '');
}

export function resolveGameStatus(statusMap, slug, nowMs = Date.now()) {
  const entry = statusMap && typeof statusMap === 'object' ? statusMap[slug] : null;
  if (!entry) return { slug, status: 'live', message: null, until: null };

  let status = entry.status || 'live';
  let message = entry.message || null;
  let until = entry.until || null;

  if (status === 'maintenance' && until) {
    const ms = new Date(until).getTime();
    if (Number.isFinite(ms) && ms <= nowMs) {
      status = 'live';
      message = null;
      until = null;
    }
  }

  return { slug, status, message, until };
}

export function filterVisibleGames(games, statusMap) {
  if (!Array.isArray(games)) return [];
  return games.filter((g) => resolveGameStatus(statusMap, g.slug).status !== 'hidden');
}

export async function getGameStatuses({ timeoutMs = 2000, fetchImpl = fetch } = {}) {
  const base = getStatusApiBase();
  if (!base) return {};

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const tid = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;

  try {
    const res = await fetchImpl(`${base}/api/games/status`, {
      next: { revalidate: 30 },
      signal: ctrl ? ctrl.signal : undefined
    });
    if (!res || !res.ok) return {};
    const data = await res.json();
    const map = {};
    for (const row of data?.games || []) {
      if (row?.slug) map[row.slug] = row;
    }
    return map;
  } catch {
    return {};
  } finally {
    if (tid) clearTimeout(tid);
  }
}

export function formatIstBackBy(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }) + ' IST';
  } catch {
    return '';
  }
}

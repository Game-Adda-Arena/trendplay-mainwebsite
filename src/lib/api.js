export function getApiBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/$/, '');
}

export async function apiFetch(path, { token, method = 'GET', body, timeoutMs = 15000, retries } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const maxRetries = typeof retries === 'number' ? retries : (method === 'GET' ? 1 : 0);

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort('Request timed out'), timeoutMs) : null;

    try {
      const res = await fetch(`${getApiBaseUrl()}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
        signal: controller?.signal
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 503 && data?.code === 'GAME_UNDER_MAINTENANCE' && typeof window !== 'undefined') {
          const m = window.location.pathname.match(/\/games\/([^/]+)/);
          window.dispatchEvent(
            new CustomEvent('trendplay:game-maintenance', {
              detail: { slug: m?.[1] || '', message: data?.message, until: data?.until }
            })
          );
        }
        const err = new Error(data?.error?.message || data?.message || `Request failed (${res.status})`);
        err.status = res.status;
        err.code = data?.error?.code || data?.code;
        if (attempt < maxRetries && (res.status === 502 || res.status === 503 || res.status === 504) && data?.code !== 'GAME_UNDER_MAINTENANCE') {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        throw err;
      }
      return data;
    } catch (err) {
      const isTimeout = err?.name === 'AbortError' || String(err).includes('timed out');
      if (attempt < maxRetries && (isTimeout || err?.name === 'TypeError')) {
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      if (isTimeout) {
        const timeoutErr = new Error('Connection is slow — please try again.');
        timeoutErr.code = 'TIMEOUT';
        throw timeoutErr;
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}

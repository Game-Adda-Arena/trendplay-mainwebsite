export function getApiBaseUrl() {
  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/$/, '');
}

export async function apiFetch(path, { token, method = 'GET', body, timeoutMs = 8000 } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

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
      throw err;
    }
    return data;
  } catch (err) {
    if (err?.name === 'AbortError' || String(err).includes('timed out')) {
      const timeoutErr = new Error('Connection is slow — please try again.');
      timeoutErr.code = 'TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');

const LOCAL_PUBLIC_ASSETS = new Set(['artwork/games/word-blanks.webp']);

export function getStorageAssetUrl(relativePath) {
  const clean = String(relativePath || '').replace(/^\/+/, '');
  if (!clean) return '/';
  if (LOCAL_PUBLIC_ASSETS.has(clean)) {
    return `/${clean}`;
  }
  if (SUPABASE_URL) {
    return `${SUPABASE_URL}/storage/v1/object/public/game-assets/${clean}`;
  }
  return `/${clean}`;
}

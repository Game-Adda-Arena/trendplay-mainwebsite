const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');

const ASSET_ALIASES = {
  'artwork/games/word-groups.webp': 'artwork/games/connections.webp'
};

export function getStorageAssetUrl(relativePath) {
  const rawClean = String(relativePath || '').replace(/^\/+/, '');
  const clean = ASSET_ALIASES[rawClean] || rawClean;
  if (!clean) return '/';
  if (SUPABASE_URL) {
    return `${SUPABASE_URL}/storage/v1/object/public/game-assets/${clean}`;
  }
  return `/${clean}`;
}

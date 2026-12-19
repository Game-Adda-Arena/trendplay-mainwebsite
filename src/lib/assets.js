const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');

export function getStorageAssetUrl(relativePath) {
  const clean = String(relativePath || '').replace(/^\/+/, '');
  if (!clean) return '/';
  if (SUPABASE_URL) {
    return `${SUPABASE_URL}/storage/v1/object/public/game-assets/${clean}`;
  }
  return `/${clean}`;
}

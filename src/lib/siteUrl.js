export function getCanonicalSiteUrl() {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').trim().replace(/\/$/, '');
  if (!raw || /^https?:\/\/(www\.)?trendplay\.online$/i.test(raw)) {
    return 'https://www.trendplay.online';
  }
  return raw;
}

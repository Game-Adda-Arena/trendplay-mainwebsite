export default function robots() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');
  if (process.env.VERCEL_ENV === 'preview') {
    return {
      rules: [{ userAgent: '*', disallow: '/' }]
    };
  }
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/offline', '/profile']
      }
    ],
    sitemap: `${baseUrl}/sitemap.xml`
  };
}

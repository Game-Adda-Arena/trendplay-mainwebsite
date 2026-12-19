export default function robots() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://trendplay.online').replace(/\/$/, '');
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

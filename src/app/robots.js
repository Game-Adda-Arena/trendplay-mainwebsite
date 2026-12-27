import { getCanonicalSiteUrl } from '@/lib/siteUrl';

export default function robots() {
  const baseUrl = getCanonicalSiteUrl();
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

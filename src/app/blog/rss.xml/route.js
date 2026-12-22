import { getLiveBlogPosts } from '@/content/blog';

export const revalidate = 300;

export async function GET() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');
  const posts = await getLiveBlogPosts();
  const items = posts.map(
    (p) => `
    <item>
      <title><![CDATA[${p.title}]]></title>
      <link>${siteUrl}/blog/${p.slug}</link>
      <guid>${siteUrl}/blog/${p.slug}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      <description><![CDATA[${p.description}]]></description>
    </item>`
  ).join('');

  const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>TRENDPLAY Blog — Strategy, Rules &amp; Guides</title>
    <link>${siteUrl}/blog</link>
    <description>Tips, guides, and official rules for TRENDPLAY browser mini-games.</description>
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400'
    }
  });
}

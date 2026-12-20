import { GAMES } from '@/lib/games';
import { BLOG_POSTS } from '@/content/blog';

export default function sitemap() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');
  const now = new Date();

  const staticRoutes = ['', '/games', '/daily', '/shop', '/blog', '/faq', '/how-to-play', '/leaderboards', '/multiplayer', '/about', '/contact', '/privacy', '/terms'].map(
    (route) => ({
      url: `${baseUrl}${route}`,
      lastModified: now,
      changeFrequency: route === '' || route === '/games' ? 'daily' : 'weekly',
      priority: route === '' ? 1.0 : 0.8
    })
  );

  const gameRoutes = GAMES.map((game) => ({
    url: `${baseUrl}/games/${game.slug}`,
    lastModified: now,
    changeFrequency: game.hasDaily ? 'daily' : 'weekly',
    priority: 0.9
  }));

  const blogRoutes = BLOG_POSTS.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.75
  }));

  return [...staticRoutes, ...gameRoutes, ...blogRoutes];
}

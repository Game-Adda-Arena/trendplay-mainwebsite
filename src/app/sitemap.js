import { CATEGORIES, GAMES } from '@/lib/games';
import { getLiveBlogPosts } from '@/content/blog';
import { getGameStatuses, resolveGameStatus } from '@/lib/gameStatus';
import { getCanonicalSiteUrl } from '@/lib/siteUrl';

export default async function sitemap() {
  const baseUrl = getCanonicalSiteUrl();
  const now = new Date();
  const statusMap = await getGameStatuses();

  const staticRoutes = [
    '',
    '/games',
    '/games/multiplayer',
    '/games/2-player',
    '/daily',
    '/tasks',
    '/shop',
    '/blog',
    '/faq',
    '/how-to-play',
    '/leaderboards',
    '/multiplayer',
    '/about',
    '/why-trendplay',
    '/contact',
    '/privacy',
    '/cookies',
    '/terms'
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === '' || route === '/games' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : 0.8
  }));

  const categoryRoutes = CATEGORIES.filter((c) => c.id !== 'all').map((c) => ({
    url: `${baseUrl}/games/category/${c.id}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85
  }));

  const gameRoutes = GAMES.filter((game) => resolveGameStatus(statusMap, game.slug).status === 'live').map((game) => ({
    url: `${baseUrl}/games/${game.slug}`,
    lastModified: now,
    changeFrequency: game.hasDaily ? 'daily' : 'weekly',
    priority: 0.9
  }));

  const livePosts = await getLiveBlogPosts();
  const blogRoutes = livePosts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.75
  }));

  return [...staticRoutes, ...categoryRoutes, ...gameRoutes, ...blogRoutes];
}

import shabd from './how-to-win-shabd-guess-strategy';
import lockCode from './lock-code-4-digit-elimination-guide';
import wordLadder from './word-ladder-shortest-path-tips';
import ludo from './ludo-rules-and-winning-tips';
import jackaroo from './jackaroo-card-rules-beginners';
import daily from './daily-challenges-streaks-and-coins';
import { getApiBaseUrl } from '@/lib/api';

export const BLOG_POSTS = [daily, jackaroo, ludo, wordLadder, lockCode, shabd];

export const BLOG_CATEGORIES = ['All', 'Strategy', 'How to Play', 'Guides'];

export function getBlogPostBySlug(slug) {
  return BLOG_POSTS.find((p) => p.slug === slug) || null;
}

function normalizeBlogPost(row) {
  if (!row) return null;
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category || 'Guides',
    coverSlug: row.coverSlug || row.cover_slug || 'shabd-guess',
    readMinutes: row.readMinutes || row.read_minutes || 4,
    relatedGames: Array.isArray(row.relatedGames) ? row.relatedGames : Array.isArray(row.related_games) ? row.related_games : [],
    body: Array.isArray(row.body) ? row.body : [],
    date: row.date || (row.published_at ? String(row.published_at).slice(0, 10) : '2026-12-20')
  };
}

export async function getLiveBlogPosts() {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/blog`, { next: { revalidate: 60 } });
    if (!res.ok) return BLOG_POSTS;
    const data = await res.json();
    const posts = Array.isArray(data?.posts) ? data.posts.map(normalizeBlogPost).filter(Boolean) : [];
    return posts.length > 0 ? posts : BLOG_POSTS;
  } catch {
    return BLOG_POSTS;
  }
}

export async function getLiveBlogPostBySlug(slug) {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/blog/${encodeURIComponent(slug)}`, { next: { revalidate: 60 } });
    if (res.ok) {
      const data = await res.json();
      if (data?.post) return normalizeBlogPost(data.post);
    }
  } catch {
    // Fallback to static posts
  }
  return getBlogPostBySlug(slug);
}

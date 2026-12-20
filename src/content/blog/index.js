import shabd from './how-to-win-shabd-guess-strategy';
import lockCode from './lock-code-4-digit-elimination-guide';
import wordLadder from './word-ladder-shortest-path-tips';
import ludo from './ludo-rules-and-winning-tips';
import jackaroo from './jackaroo-card-rules-beginners';
import daily from './daily-challenges-streaks-and-coins';

export const BLOG_POSTS = [daily, jackaroo, ludo, wordLadder, lockCode, shabd];

export const BLOG_CATEGORIES = ['All', 'Strategy', 'How to Play', 'Guides'];

export function getBlogPostBySlug(slug) {
  return BLOG_POSTS.find((p) => p.slug === slug) || null;
}

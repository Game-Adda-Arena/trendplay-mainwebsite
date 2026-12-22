import { getLiveBlogPosts } from '@/content/blog';
import BlogIndexClient from '@/components/BlogIndexClient';

export const revalidate = 60;

export const metadata = {
  title: 'Blog — Game Strategies, Rules & Guides',
  description: 'Read original strategies, rules, and beginner guides for Shabd Guess, Lock Code, Word Ladder, Ludo, Jackaroo, and TRENDPLAY Daily Challenges.',
  alternates: { canonical: '/blog' }
};

export default async function BlogPage() {
  const posts = await getLiveBlogPosts();
  return (
    <section className="section">
      <div className="container">
        <span className="eyebrow">TRENDPLAY Journal</span>
        <h1 className="hero-title" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.7rem)', margin: '10px 0 8px' }}>
          Game Strategies &amp; Guides
        </h1>
        <p className="muted" style={{ margin: '0 0 22px', maxWidth: 620, lineHeight: 1.6 }}>
          Tips, rules, and step-by-step walkthroughs written for TRENDPLAY daily puzzles and multiplayer board games.
        </p>

        <BlogIndexClient posts={posts} />
      </div>
    </section>
  );
}

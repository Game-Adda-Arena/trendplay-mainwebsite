import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BLOG_POSTS, getLiveBlogPostBySlug, getLiveBlogPosts } from '@/content/blog';
import { getGameBySlug } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';
import GameCard from '@/components/GameCard';

export const revalidate = 60;

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getLiveBlogPostBySlug(slug);
  if (!post) return { title: 'Article Not Found' };
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');
  const image = getStorageAssetUrl(`artwork/games/${post.coverSlug}.webp`);
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: `${post.title} | TRENDPLAY Blog`,
      description: post.description,
      url: `${siteUrl}/blog/${post.slug}`,
      type: 'article',
      images: [{ url: image, alt: post.title }]
    }
  };
}

export default async function BlogArticlePage({ params }) {
  const { slug } = await params;
  const post = await getLiveBlogPostBySlug(slug);
  if (!post) notFound();

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');
  const coverUrl = getStorageAssetUrl(`artwork/games/${post.coverSlug}.webp`);
  const relatedGameObjs = (post.relatedGames || []).map((s) => getGameBySlug(s)).filter(Boolean);
  const allPosts = await getLiveBlogPosts();
  const morePosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);
  const showToc = post.body.length > 4;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    image: coverUrl,
    author: { '@type': 'Organization', name: 'TRENDPLAY Team' },
    publisher: { '@type': 'Organization', name: 'TRENDPLAY', url: siteUrl }
  };

  return (
    <section className="section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="container" style={{ maxWidth: 760 }}>
        <Link href="/blog" className="muted" style={{ fontSize: '0.86rem' }}>← Back to TRENDPLAY Blog</Link>

        <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge badge-lime">{post.category}</span>
          <span className="muted" style={{ fontSize: '0.82rem' }}>
            {post.date} · {post.readMinutes} min read · by TRENDPLAY Team
          </span>
        </div>

        <h1 style={{ fontSize: 'clamp(1.75rem, 3.8vw, 2.5rem)', margin: '10px 0 16px', lineHeight: 1.15 }}>
          {post.title}
        </h1>

        <div style={{ borderRadius: 18, overflow: 'hidden', border: '1px solid var(--border-strong)', marginBottom: 22, aspectRatio: '16 / 9' }}>
          <img
            src={coverUrl}
            alt={post.title}
            width="760"
            height="428"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>

        {showToc && (
          <nav className="panel" aria-label="Table of Contents" style={{ marginBottom: 22, padding: '14px 18px' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--cyan)', marginBottom: 8 }}>
              In This Guide
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7, fontSize: '0.88rem' }} className="muted">
              {post.body.map((sec, idx) => (
                <li key={sec.heading}>
                  <a href={`#sec-${idx + 1}`}>{sec.heading}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <article style={{ display: 'flex', flexDirection: 'column', gap: 22, lineHeight: 1.75 }}>
          {post.body.map((sec, idx) => (
            <div key={sec.heading} id={`sec-${idx + 1}`}>
              <h2 style={{ fontSize: '1.3rem', margin: '0 0 8px', color: 'var(--text)' }}>{sec.heading}</h2>
              {sec.paragraphs.map((para) => (
                <p key={para.slice(0, 24)} className="muted" style={{ margin: '0 0 12px', fontSize: '0.96rem' }}>
                  {para}
                </p>
              ))}
            </div>
          ))}
        </article>

        {/* Play It Now CTA */}
        {relatedGameObjs.length > 0 && (
          <div className="panel" style={{ marginTop: 28, padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ fontSize: '1.2rem', margin: 0 }}>Play It Now</h2>
              <Link href={`/games/${relatedGameObjs[0].slug}`} className="btn btn-primary btn-sm">
                Launch {relatedGameObjs[0].title} →
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              {relatedGameObjs.map((g) => (
                <GameCard key={g.slug} game={g} variant="tile" />
              ))}
            </div>
          </div>
        )}

        {/* More Articles */}
        <div style={{ marginTop: 32 }}>
          <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>More Articles</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {morePosts.map((mp) => (
              <Link key={mp.slug} href={`/blog/${mp.slug}`} className="panel" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>{mp.title}</span>
                <span className="muted" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{mp.readMinutes} min →</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

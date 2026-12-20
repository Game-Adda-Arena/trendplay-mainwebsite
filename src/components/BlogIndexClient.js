'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BLOG_CATEGORIES } from '@/content/blog';
import { getStorageAssetUrl } from '@/lib/assets';

export default function BlogIndexClient({ posts }) {
  const [cat, setCat] = useState('All');
  const filtered = cat === 'All' ? posts : posts.filter((p) => p.category === cat);
  const [featured, ...rest] = filtered;

  return (
    <div>
      <div className="pills" style={{ marginBottom: 22 }} role="tablist" aria-label="Blog categories">
        {BLOG_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={cat === c}
            className={`pill${cat === c ? ' active' : ''}`}
            onClick={() => setCat(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {featured && (
        <Link href={`/blog/${featured.slug}`} className="tp-blog-featured">
          <div className="tp-blog-featured-img">
            <img
              src={getStorageAssetUrl(`artwork/games/${featured.coverSlug}.webp`)}
              alt={featured.title}
              width="640"
              height="360"
            />
          </div>
          <div className="tp-blog-featured-body">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <span className="badge badge-lime">{featured.category}</span>
              <span className="muted" style={{ fontSize: '0.78rem' }}>{featured.readMinutes} min read · {featured.date}</span>
            </div>
            <h2 style={{ fontSize: 'clamp(1.3rem, 2.5vw, 1.8rem)', margin: '0 0 10px' }}>{featured.title}</h2>
            <p className="muted" style={{ margin: '0 0 14px', lineHeight: 1.6 }}>{featured.description}</p>
            <span style={{ color: 'var(--cyan)', fontWeight: 700, fontSize: '0.88rem' }}>Read article →</span>
          </div>
        </Link>
      )}

      <div className="tp-blog-grid">
        {rest.map((post) => (
          <Link key={post.slug} href={`/blog/${post.slug}`} className="tp-blog-card">
            <div className="tp-blog-card-img">
              <img
                src={getStorageAssetUrl(`artwork/games/${post.coverSlug}.webp`)}
                alt={post.title}
                width="380"
                height="220"
                loading="lazy"
              />
            </div>
            <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem' }}>
                <span className="badge">{post.category}</span>
                <span className="muted">{post.readMinutes} min read</span>
              </div>
              <h3 style={{ fontSize: '1.02rem', margin: 0, lineHeight: 1.35 }}>{post.title}</h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.5 }}>{post.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

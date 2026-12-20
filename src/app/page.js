import Link from 'next/link';
import { GAME_COUNT } from '@/lib/games';
import { BLOG_POSTS } from '@/content/blog';
import { getStorageAssetUrl } from '@/lib/assets';
import HomeHubClient from '@/components/HomeHubClient';

const HOME_FAQS = [
  {
    q: 'Are all games on TRENDPLAY free without downloading?',
    a: `Yes! All ${GAME_COUNT} browser games on TRENDPLAY load directly in your mobile or desktop browser with zero downloads or sign-ups required.`
  },
  {
    q: 'How does Guest Mode work?',
    a: 'You can start any game immediately as a Guest. Your scores, coins, and unlocked shop items are saved on your device, and you can link Google anytime.'
  },
  {
    q: 'When do Daily Challenges reset?',
    a: 'Daily Challenges and Daily Missions reset worldwide every day at midnight IST (00:00 Asia/Kolkata).'
  },
  {
    q: 'Can I play multiplayer with friends on TRENDPLAY?',
    a: 'Yes! Supported games offer Private Friend Rooms with a 6-character code, WhatsApp invite links, Live PvP matchmaking, and Pass & Play on one phone.'
  }
];

export default function HomePage() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'TRENDPLAY',
      url: siteUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/games?q={search_term_string}`,
        'query-input': 'required name=search_term_string'
      }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: HOME_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a }
      }))
    }
  ];

  return (
    <div className="tp-home-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <HomeHubClient />

      {/* FROM THE TRENDPLAY BLOG (3 latest articles) */}
      <section className="tp-home-section" style={{ marginTop: 28 }}>
        <div className="tp-section-head">
          <h2 className="tp-section-heading">
            <span aria-hidden="true">📝</span>
            <span>From the TRENDPLAY Blog</span>
          </h2>
          <Link href="/blog" className="tp-see-all">All Articles →</Link>
        </div>
        <div className="tp-blog-grid">
          {BLOG_POSTS.slice(0, 3).map((post) => (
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
                <h3 style={{ fontSize: '1rem', margin: 0, lineHeight: 1.35 }}>{post.title}</h3>
                <p className="muted" style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.5 }}>{post.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 10. WHAT IS TRENDPLAY? SEO CONTENT & FAQ */}
      <section className="tp-home-section" style={{ marginTop: 18 }}>
        <div className="panel tp-about-block">
          <h2 style={{ fontSize: '1.35rem', marginBottom: 10 }}>What is TRENDPLAY?</h2>
          <p className="muted" style={{ lineHeight: 1.7, margin: '0 0 12px' }}>
            TRENDPLAY is a free, guest-first browser gaming arena built for fast daily puzzles, classic board strategy, and instant multiplayer battles with friends. Every title runs smoothly on mobile and desktop with zero app downloads or mandatory sign-up barriers. Jump straight in as a Guest, earn virtual coins from wins and daily check-ins, and compete on global leaderboards or share 9:16 score cards with friends. Official Daily Challenges reset globally at midnight IST (00:00 Asia/Kolkata) so everyone solves the exact same puzzle each day.
          </p>
          <p className="muted" style={{ lineHeight: 1.7, margin: '0 0 14px' }}>
            Explore {GAME_COUNT} curated arcade &amp; puzzle experiences across every mood:
          </p>
          <ul className="muted" style={{ margin: '0 0 20px', paddingLeft: 20, lineHeight: 1.75 }}>
            <li>
              <strong style={{ color: 'var(--text)' }}>Word games:</strong> Crack 5-letter Hindi-English words in Shabd Guess, connect clues in Word Groups, bridge words in Word Ladder, or race Name, Place, Animal, Thing — <Link href="/games?category=word" style={{ color: 'var(--cyan)' }}>browse Word Games</Link>.
            </li>
            <li>
              <strong style={{ color: 'var(--text)' }}>Logic games:</strong> Deduce 4-digit PINs in Lock Code, solve Sudoku Mini grids, and crack Number Wordle — <Link href="/games?category=logic" style={{ color: 'var(--cyan)' }}>browse Logic Games</Link>.
            </li>
            <li>
              <strong style={{ color: 'var(--text)' }}>Movie games:</strong> Decode Emoji Film clues, link cinema paths in Film Link, guess Dialogue &amp; Song titles, and play Bollywood &amp; Cricket Trivia — <Link href="/games?category=movies" style={{ color: 'var(--cyan)' }}>browse Movie Games</Link>.
            </li>
            <li>
              <strong style={{ color: 'var(--text)' }}>Board &amp; Quick games:</strong> Challenge Chess, Ludo, 52-card Jackaroo, Tic-Tac-Toe, Dots &amp; Boxes, Undercover Imposter, and 1-minute reflex games — <Link href="/games?category=board" style={{ color: 'var(--cyan)' }}>browse Board Games</Link>.
            </li>
          </ul>

          <h3 style={{ fontSize: '1.05rem', marginBottom: 10 }}>Quick Answers</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {HOME_FAQS.map((f) => (
              <details key={f.q} style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                <summary style={{ fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' }}>{f.q}</summary>
                <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.86rem', lineHeight: 1.6 }}>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

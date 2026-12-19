import Link from 'next/link';
import { GAME_COUNT } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';
import DailyCountdown from '@/components/DailyCountdown';
import DailyMissionsStrip from '@/components/DailyMissionsStrip';
import RecentlyPlayedStrip from '@/components/RecentlyPlayedStrip';
import TrendingGamesStrip from '@/components/TrendingGamesStrip';
import GameCatalog from '@/components/GameCatalog';
import HomeStatsSidebar from '@/components/HomeStatsSidebar';

export default function HomePage() {
  const heroMobileUrl = getStorageAssetUrl('artwork/hero-banner-mobile.webp');
  const heroDesktopUrl = getStorageAssetUrl('artwork/hero-banner.webp');
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');
  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'TRENDPLAY',
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/games?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }} />
      <section className="hero-v2 hero-v2-with-art">
        <picture>
          <source media="(max-width: 768px)" srcSet={heroMobileUrl} />
          <img
            src={heroDesktopUrl}
            alt="TRENDPLAY neon sunset hero artwork"
            width="1280"
            height="721"
            className="hero-bg-img"
            loading="eager"
            decoding="sync"
            fetchPriority="high"
          />
        </picture>
        <div className="hero-bg-scrim" aria-hidden="true" />
        <div className="container hero-v2-inner" style={{ position: 'relative', zIndex: 2 }}>
          <div className="hero-v2-copy">
            <div className="section-eyebrow">THE DAILY GAMING DESTINATION</div>
            <h1 className="hero-v2-title">
              THINK FAST.<br />
              <span className="hero-accent">PLAY SMART.</span><br />
              OWN THE GAME.
            </h1>
            <p className="hero-v2-sub">
              {GAME_COUNT} games. Daily challenges.<br />
              One place to prove yourself.
            </p>
            <div className="hero-actions">
              <Link href="/games" className="btn btn-primary">
                EXPLORE GAMES →
              </Link>
              <Link href="/daily" className="btn btn-secondary">
                TODAY’S CHALLENGE
              </Link>
            </div>
            <div className="hero-footnote">
              <span>New daily puzzles every midnight IST.</span>
              <span className="muted">· Resets in <DailyCountdown /></span>
            </div>
          </div>
          <div aria-hidden="true" />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 28, paddingBottom: 24 }}>
        <div className="container">
          <DailyMissionsStrip />
          <div style={{ marginTop: 24 }}>
            <RecentlyPlayedStrip />
            <TrendingGamesStrip />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container universe-layout">
          <GameCatalog showHeader compactGrid />
          <HomeStatsSidebar />
        </div>
      </section>

      <section id="how-to-play" className="section" style={{ paddingTop: 8 }}>
        <div className="container">
          <div className="panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
            <div>
              <div className="section-eyebrow">01 · Guest First</div>
              <h3 style={{ margin: '8px 0 4px' }}>Jump straight in</h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5 }}>
                Play every single-player and Practice game immediately. Link an account only when you want cloud progress.
              </p>
            </div>
            <div>
              <div className="section-eyebrow">02 · Daily Reset (IST)</div>
              <h3 style={{ margin: '8px 0 4px' }}>Shared midnight puzzle</h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5 }}>
                Official Daily Challenges reset worldwide at 00:00 Asia/Kolkata with server-side answer validation.
              </p>
            </div>
            <div>
              <div className="section-eyebrow">03 · Multiple Modes</div>
              <h3 style={{ margin: '8px 0 4px' }}>Bot, Friend PvP & Live</h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5 }}>
                Challenge Easy/Medium/Hard bots on flagship games, or invite friends via code/link on desktop & mobile.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

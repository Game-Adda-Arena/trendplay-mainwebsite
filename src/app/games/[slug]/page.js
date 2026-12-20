import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GAMES, getGameBySlug, getRelatedGames } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';
import { GAME_GUIDES } from '@/lib/gameGuides';
import GamePlayFrame from '@/components/games/GamePlayFrame';
import GameMaintenancePanel from '@/components/games/GameMaintenancePanel';
import GameDetailTabs from '@/components/games/GameDetailTabs';
import GameSidebarWidgets from '@/components/games/GameSidebarWidgets';
import { getGameStatuses, resolveGameStatus, filterVisibleGames } from '@/lib/gameStatus';

export function generateStaticParams() {
  return GAMES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) return { title: 'Game Not Found' };
  const image = getStorageAssetUrl(`artwork/games/${slug}.webp`);
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');
  const desc = `Play ${game.title} free online on TRENDPLAY — ${game.description} No download or sign-up required.`;
  const statusMap = await getGameStatuses();
  const statusInfo = resolveGameStatus(statusMap, slug);
  return {
    title: `${game.title} — Play Free Online`,
    description: desc.slice(0, 160),
    robots: statusInfo.status === 'maintenance' ? { index: false, follow: true } : undefined,
    alternates: { canonical: `/games/${slug}` },
    openGraph: {
      title: `${game.title} | TRENDPLAY`,
      description: desc.slice(0, 160),
      url: `${siteUrl}/games/${slug}`,
      type: 'website',
      images: [{ url: image, alt: `${game.title} game artwork` }]
    },
    twitter: {
      card: 'summary_large_image',
      title: `${game.title} | TRENDPLAY`,
      description: desc.slice(0, 160),
      images: [image]
    }
  };
}

function getPointsBreakdown(game) {
  if (game.slug === 'would-you-rather') {
    return ['Party Poll — non-competitive (no ranked points awarded).'];
  }
  if (game.slug === 'higher-or-lower') {
    return ['+250 pts per correct streak pick (ties count as correct).'];
  }
  if (game.slug === 'reaction-speed') {
    return ['Average over 5 rounds: up to 1,000 pts (faster ms = higher score).'];
  }
  if (game.slug === 'memory-match') {
    return ['Base 1,400 pts for 8 moves, minus 80 pts per extra move (min 200 pts).'];
  }
  if (game.slug === 'sudoku-mini') {
    return ['600 base pts + up to 400 speed bonus (faster completion = higher score).'];
  }
  if (game.slug === 'word-ladder' || game.slug === 'film-link') {
    return ['Solve at or under Par for maximum points (up to 1,400 pts); each extra step reduces the bonus.'];
  }
  const max = game.maxAttempts || 5;
  const lines = [];
  for (let i = 1; i <= Math.min(max, 5); i++) {
    const pts = Math.min(2000, 300 + Math.max(0, max - i) * 150 + 200);
    lines.push(`Try ${i}: up to ${pts} pts`);
  }
  return lines;
}

export default async function GameDetailPage({ params }) {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) notFound();

  const statusMap = await getGameStatuses();
  const statusInfo = resolveGameStatus(statusMap, slug);
  if (statusInfo.status === 'hidden') notFound();

  const related = filterVisibleGames(getRelatedGames(game.slug, 10), statusMap);
  const leftRailGames = filterVisibleGames(GAMES.filter((g) => g.slug !== game.slug), statusMap).slice(0, 8);
  const playNextGames = related.slice(0, 5);
  const guide = GAME_GUIDES[game.slug];
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: game.title,
    description: game.description,
    genre: game.categoryLabel,
    playMode: game.multiplayer ? 'MultiPlayer' : 'SinglePlayer',
    applicationCategory: 'Game',
    operatingSystem: 'Web',
    url: `${siteUrl}/games/${game.slug}`,
    publisher: {
      '@type': 'Organization',
      name: 'TRENDPLAY'
    }
  };

  return (
    <section className="section tp-game-page-section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="tp-game-shell">
        {/* Left Thumbnail Rail (~120px desktop, sticky) */}
        <aside className="tp-game-left-rail" aria-label="Quick Switch Games">
          {leftRailGames.map((g) => (
            <Link key={g.slug} href={`/games/${g.slug}`} className="tp-left-thumb" title={g.title}>
              <img
                src={getStorageAssetUrl(`artwork/games/${g.slug}.webp`)}
                alt={g.title}
                width="84"
                height="84"
                loading="lazy"
              />
            </Link>
          ))}
        </aside>

        {/* Center Play Area */}
        <div className="tp-game-center">
          {statusInfo.status === 'maintenance' ? (
            <GameMaintenancePanel game={game} statusInfo={statusInfo} statusMap={statusMap} />
          ) : (
            <GamePlayFrame game={game} />
          )}
          <GameDetailTabs
            game={game}
            guide={guide}
            pointsBreakdown={getPointsBreakdown(game)}
            relatedGames={related}
          />
        </div>

        {/* Right Sticky Column (~300px desktop) */}
        <GameSidebarWidgets slug={game.slug} playNextGames={playNextGames} />
      </div>
    </section>
  );
}

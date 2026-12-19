import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GAMES, getGameBySlug, getRelatedGames } from '@/lib/games';
import { getStorageAssetUrl } from '@/lib/assets';
import { GAME_GUIDES } from '@/lib/gameGuides';
import GameRunner from '@/components/games/GameRunner';
import HowToPlayVisual from '@/components/games/HowToPlayVisual';
import GameCard from '@/components/GameCard';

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
  return {
    title: `${game.title} — Play Free Online`,
    description: desc.slice(0, 160),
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

  const related = getRelatedGames(game.slug, 3);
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
    <section className="section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="container">
        <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <Link href="/games" className="muted" style={{ fontSize: '0.88rem' }}>← Back to All Games</Link>
            <div className="game-badges" style={{ marginTop: 12 }}>
              <span className="badge" style={{ borderColor: game.accent, color: game.accent }}>{game.categoryLabel}</span>
              {game.multiplayer && <span className="badge">Multiplayer</span>}
            </div>
            <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.8rem)', marginTop: 4 }}>{game.title}</h1>
            <p className="muted" style={{ margin: '6px 0 0', maxWidth: 640 }}>{game.description}</p>
          </div>
          <Link href="/leaderboards" className="btn btn-secondary btn-sm">Rankings</Link>
        </div>

        <GameRunner slug={game.slug} />

        <div className="panel game-stage" style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>How to Play {game.title}</h2>
          <HowToPlayVisual slug={game.slug} />
          {guide ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, lineHeight: 1.7 }}>
              <p style={{ color: 'var(--text)', margin: 0 }}>{guide.overview}</p>
              <div>
                <h3 style={{ fontSize: '0.96rem', color: 'var(--cyan)', marginBottom: 6 }}>Step-by-Step Gameplay</h3>
                <ol style={{ margin: 0, paddingLeft: 20, color: 'var(--muted)' }}>
                  {guide.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 style={{ fontSize: '0.96rem', color: 'var(--lime)', marginBottom: 6 }}>Rules, Scoring &amp; Tips</h3>
                <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--muted)' }}>
                  {guide.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
              <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px' }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--cyan)', marginBottom: 4 }}>Points by Attempt</div>
                <div className="muted" style={{ fontSize: '0.84rem', display: 'flex', flexWrap: 'wrap', gap: '6px 14px' }}>
                  {getPointsBreakdown(game).map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </div>
              </div>
              <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                <strong style={{ color: 'var(--text)' }}>Replay &amp; Share:</strong> {guide.replay}
              </p>
              <div>
                <h3 style={{ fontSize: '0.96rem', color: 'var(--amber)', marginBottom: 6 }}>3 Quick Tips to Score Higher</h3>
                <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--muted)' }}>
                  <li>Start strong with high-information moves to narrow down possibilities early.</li>
                  <li>Use Practice Mode to warm up before locking in your official Daily Challenge attempt.</li>
                  <li>{game.slug === 'shabd-guess' ? 'Hinglish words like SHABD, PYAAR, and MASAL bhi valid hain — keep them in mind!' : 'Watch your remaining attempts and pace each move carefully.'}</li>
                </ul>
              </div>
              <div>
                <h3 style={{ fontSize: '0.96rem', color: 'var(--cyan)', marginBottom: 6 }}>Frequently Asked Questions</h3>
                <dl style={{ margin: 0, display: 'grid', gap: 8, fontSize: '0.88rem' }}>
                  <div>
                    <dt style={{ fontWeight: 700, color: 'var(--text)' }}>Do I need an account to play {game.title}?</dt>
                    <dd className="muted" style={{ margin: '2px 0 0' }}>No. {game.title} works free in guest mode with zero sign-up required.</dd>
                  </div>
                  <div>
                    <dt style={{ fontWeight: 700, color: 'var(--text)' }}>When do daily puzzles reset?</dt>
                    <dd className="muted" style={{ margin: '2px 0 0' }}>Official daily challenges reset every midnight at 00:00 IST (Asia/Kolkata).</dd>
                  </div>
                  <div>
                    <dt style={{ fontWeight: 700, color: 'var(--text)' }}>Can I share my {game.title} score on Instagram?</dt>
                    <dd className="muted" style={{ margin: '2px 0 0' }}>Yes! Tap Share to IG Story after any round to generate a 9:16 score card without spoiling the answer.</dd>
                  </div>
                </dl>
              </div>
            </div>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--muted)', lineHeight: 1.7 }}>
              {game.instructions.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          )}
          <p className="muted" style={{ fontSize: '0.82rem', marginTop: 14, marginBottom: 0 }}>
            Local guest rounds save automatically in this browser. Verified daily leaderboard scores require syncing with the Arena backend.
          </p>
        </div>

        <div style={{ marginTop: 44 }}>
          <h2 className="section-title" style={{ marginBottom: 18 }}>More Arena Challenges</h2>
          <div className="games-grid">
            {related.map((g) => (
              <GameCard key={g.slug} game={g} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

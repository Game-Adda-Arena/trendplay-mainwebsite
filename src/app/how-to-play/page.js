import Link from 'next/link';
import { GAME_COUNT, GAMES, CATEGORIES } from '@/lib/games';
import { GAME_GUIDES } from '@/lib/gameGuides';
import HowToPlayVisual from '@/components/games/HowToPlayVisual';

export const metadata = {
  title: `How to Play All ${GAME_COUNT} Games — Rules & Tips`,
  description: `Learn rules, tips, and scoring for all ${GAME_COUNT} free TRENDPLAY games including Shabd Guess, Lock Code, Emoji Film, Film Link, and Word Blanks.`,
  alternates: { canonical: '/how-to-play' },
  openGraph: {
    title: `How to Play All ${GAME_COUNT} Games | TRENDPLAY`,
    description: `Learn rules, tips, and scoring for all ${GAME_COUNT} free TRENDPLAY games including Shabd Guess, Lock Code, Emoji Film, Film Link, and Word Blanks.`,
    url: 'https://www.trendplay.online/how-to-play'
  }
};

function getPointsNote(game) {
  if (game.slug === 'would-you-rather') return 'Party Poll — non-competitive (no ranked score).';
  if (game.slug === 'higher-or-lower') return '+250 pts per correct streak pick (ties count).';
  if (game.slug === 'reaction-speed') return 'Up to 1,000 pts based on 5-round average ms.';
  if (game.slug === 'memory-match') return '1,400 base pts minus 80 pts per extra move.';
  if (game.slug === 'sudoku-mini') return '600 base pts + up to 400 speed bonus.';
  if (game.slug === 'word-ladder' || game.slug === 'film-link') return 'Up to 1,400 pts at or under Par.';
  const max = game.maxAttempts || 5;
  return `Try 1: up to ${Math.min(2000, 300 + (max - 1) * 150 + 200)} pts · Fewer tries = higher score.`;
}

export default function HowToPlayPage() {
  return (
    <section className="section">
      <div className="container">
        <span className="eyebrow">Official Rules &amp; Scoring</span>
        <h1 className="hero-title" style={{ fontSize: 'clamp(2rem, 3.8vw, 3rem)', marginTop: 12 }}>
          How to Play TRENDPLAY
        </h1>
        <p className="hero-sub" style={{ maxWidth: 680 }}>
          Master every daily puzzle, trending movie quiz, logic vault, and multiplayer duel. Pick any game below to read its exact rules and points breakdown.
        </p>

        <div className="pills" style={{ marginTop: 18, marginBottom: 26 }}>
          {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
            <a key={cat.id} href={`#cat-${cat.id}`} className="pill" style={{ display: 'inline-flex', alignItems: 'center' }}>
              {cat.label}
            </a>
          ))}
        </div>

        {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
          const catGames = cat.id === 'trending' ? GAMES.filter((g) => g.trending) : GAMES.filter((g) => g.category === cat.id);
          return (
            <div key={cat.id} id={`cat-${cat.id}`} style={{ marginBottom: 36 }}>
              <h2 className="section-title" style={{ marginBottom: 14, fontSize: '1.35rem', color: 'var(--cyan)' }}>
                {cat.label}
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
                {catGames.map((game) => {
                  const guide = GAME_GUIDES[game.slug];
                  return (
                    <article key={game.slug} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{game.title}</h3>
                        <Link href={`/games/${game.slug}`} className="btn btn-primary btn-sm">
                          Play →
                        </Link>
                      </div>
                      <HowToPlayVisual slug={game.slug} />
                      <p className="muted" style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.55 }}>
                        {guide?.overview || game.description}
                      </p>
                      {guide?.steps && (
                        <ol style={{ margin: '4px 0', paddingLeft: 18, color: 'var(--text)', fontSize: '0.84rem', lineHeight: 1.55 }}>
                          {guide.steps.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ol>
                      )}
                      <div style={{ marginTop: 'auto', paddingTop: 8, borderTop: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--lime)' }}>
                        Points: {getPointsNote(game)}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

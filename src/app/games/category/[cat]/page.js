import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CATEGORIES, GAMES } from '@/lib/games';
import GameCard from '@/components/GameCard';

const CATEGORY_INFO = {
  trending: {
    h1: 'Trending Browser Mini-Games',
    intro: 'Play the most viral Instagram-style and trending browser mini-games on TRENDPLAY. Jump into Shabd Guess, Lock Code, Word Ladder, Film Link, Chess, Ludo, Jackaroo, and Don’t Touch The Color with zero downloads and instant guest play.',
    faqs: [
      { q: 'Which games are trending on TRENDPLAY?', a: 'Shabd Guess, Lock Code, Film Link, Ludo, Jackaroo, and Don’t Touch The Color are among the top picks.' },
      { q: 'Can I play trending games on mobile?', a: 'Yes, every trending game is mobile-first and works smoothly in any browser.' }
    ]
  },
  word: {
    h1: 'Free Online Word Games',
    intro: 'Sharpen your vocabulary with TRENDPLAY’s free browser word games. Solve daily 5-letter Hindi-English fusion puzzles in Shabd Guess, group hidden themes in Word Groups, bridge words step-by-step in Word Ladder, or race friends in Name, Place, Animal, Thing and Word Blanks. Every word game runs instantly on mobile and desktop with zero downloads or sign-up required.',
    faqs: [
      { q: 'Are TRENDPLAY word games free to play?', a: 'Yes, all word games are 100% free in your browser with guest mode.' },
      { q: 'Do word games include Hinglish words?', a: 'Shabd Guess supports popular Hindi-English Romanized words alongside English.' }
    ]
  },
  logic: {
    h1: 'Free Logic & Number Puzzle Games',
    intro: 'Test your deduction and math speed with TRENDPLAY’s logic games. Crack the 4-digit vault cipher in Lock Code, complete fast 4×4 speed grids in Sudoku Mini, and deduce hidden arithmetic equations in Number Wordle. Each daily puzzle resets at midnight IST so you can compare scores on the leaderboard.',
    faqs: [
      { q: 'Can I play Sudoku Mini and Lock Code as a guest?', a: 'Yes, you can play immediately without creating an account.' },
      { q: 'When do new daily logic puzzles unlock?', a: 'Every day at 00:00 IST (Asia/Kolkata).' }
    ]
  },
  movies: {
    h1: 'Bollywood, Cinema & Music Quiz Games',
    intro: 'Love Bollywood, Hollywood, and iconic soundtracks? Decode blockbuster movies from clues in Emoji Film, trace actor-to-film paths in Film Link, identify famous lines in Dialogue Guess, spot hit songs in Song Guess, and test your desi trivia in Bollywood & Cricket Trivia.',
    faqs: [
      { q: 'Do movie games include both Bollywood and Hollywood?', a: 'Yes, TRENDPLAY covers Hindi cinema, regional hits, and global blockbusters.' },
      { q: 'Can I play Emoji Film with friends?', a: 'Yes, Emoji Film supports solo daily mode, vs Bot, and online multiplayer.' }
    ]
  },
  world: {
    h1: 'Geography, Flag & World Trivia Games',
    intro: 'Explore the globe right from your browser with TRENDPLAY’s world and geography games. Call nations from crisp SVG flags in Flag Guess, deduce countries using region and capital hints in Country Guess, and build streaks comparing populations and records in Higher or Lower.',
    faqs: [
      { q: 'How many countries are in Flag Guess and Country Guess?', a: 'Dozens of countries across every continent with daily and endless modes.' },
      { q: 'How are ties handled in Higher or Lower?', a: 'Ties count as correct so your streak continues fairly.' }
    ]
  },
  quick: {
    h1: 'Quick Reflex & Party Mini-Games',
    intro: 'Got 60 seconds? Jump into TRENDPLAY’s fast reflex and party games. Survive 3 minutes in Don’t Touch The Color, test millisecond timing in Reaction Speed, clear Memory Match in minimal flips, debate Would You Rather polls, or host Undercover / Imposter with friends.',
    faqs: [
      { q: 'Which quick games can I play in under a minute?', a: 'Reaction Speed, Memory Match, and Would You Rather finish in under 60 seconds.' },
      { q: 'Can I play Undercover / Imposter on one phone?', a: 'Yes, it is built for pass-and-play group parties on a single device.' }
    ]
  },
  board: {
    h1: 'Free Classic Board Games Online',
    intro: 'Play timeless tabletop classics rebuilt for mobile and desktop browsers. Roll 3D dice in Ludo, master 52-card strategy in Jackaroo, challenge the AI or a friend in Chess, connect squares in Dots & Boxes, and duel in 3×3 or 5×5 Tic-Tac-Toe.',
    faqs: [
      { q: 'Can I play Ludo and Jackaroo against bots or friends?', a: 'Yes, use the pre-game lobby to choose vs Bot, Pass & Play, or online rooms.' },
      { q: 'Do board games cost real money?', a: 'Never. TRENDPLAY is 100% free-to-play with play-money coins only.' }
    ]
  }
};

export function generateStaticParams() {
  return CATEGORIES.filter((c) => c.id !== 'all').map((c) => ({ cat: c.id }));
}

export async function generateMetadata({ params }) {
  const { cat } = await params;
  const info = CATEGORY_INFO[cat];
  const catObj = CATEGORIES.find((c) => c.id === cat);
  if (!info || !catObj) return { title: 'Category Not Found' };
  const desc = info.intro.slice(0, 158);
  return {
    title: `${info.h1} — TRENDPLAY`,
    description: desc,
    alternates: { canonical: `/games/category/${cat}` }
  };
}

export default async function CategoryGamesPage({ params }) {
  const { cat } = await params;
  const info = CATEGORY_INFO[cat];
  const catObj = CATEGORIES.find((c) => c.id === cat);
  if (!info || !catObj) notFound();

  const games = cat === 'trending' ? GAMES.filter((g) => g.trending) : GAMES.filter((g) => g.category === cat);
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.trendplay.online').replace(/\/$/, '');

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Games', item: `${siteUrl}/games` },
        { '@type': 'ListItem', position: 3, name: catObj.label, item: `${siteUrl}/games/category/${cat}` }
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: info.h1,
      itemListElement: games.map((g, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${siteUrl}/games/${g.slug}`,
        name: g.title
      }))
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: info.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a }
      }))
    }
  ];

  return (
    <section className="section">
      <div className="container">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <nav aria-label="Breadcrumb" className="muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>
          <Link href="/">Home</Link> / <Link href="/games">Games</Link> / <span>{catObj.label}</span>
        </nav>
        <h1 className="hero-title" style={{ fontSize: 'clamp(1.7rem, 3.6vw, 2.5rem)', marginBottom: 10 }}>
          {info.h1} ({games.length})
        </h1>
        <p className="muted" style={{ maxWidth: 760, lineHeight: 1.65, marginBottom: 22 }}>
          {info.intro}
        </p>

        <div className="games-grid-6" style={{ marginBottom: 32 }}>
          {games.map((g) => (
            <GameCard key={g.slug} game={g} />
          ))}
        </div>

        <div className="glass-card" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>Frequently Asked Questions</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {info.faqs.map((f) => (
              <div key={f.q}>
                <strong style={{ fontSize: '0.92rem' }}>{f.q}</strong>
                <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.86rem' }}>{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useState } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { apiFetch } from '@/lib/api';
import GameResultBanner from './GameResultBanner';

const EMOJI_MOVIES = [
  { emojis: '🦁👑🌅', answer: 'The Lion King', hint: 'Animated Disney classic in the Pride Lands.', options: ['The Lion King', 'Madagascar', 'Jungle Book', 'Tarzan'] },
  { emojis: '🚢🧊💔', answer: 'Titanic', hint: '1997 James Cameron disaster romance.', options: ['Cast Away', 'Titanic', 'Life of Pi', 'Dunkirk'] },
  { emojis: '3️⃣🎓🤪', answer: '3 Idiots', hint: 'Engineering college friendships & All Is Well.', options: ['Chhichhore', '3 Idiots', 'Taare Zameen Par', 'Munna Bhai'] },
  { emojis: '🕷️🧑🏙️', answer: 'Spider-Man', hint: 'Queens teenager bitten in a lab.', options: ['Batman', 'Spider-Man', 'Ant-Man', 'Iron Man'] }
];

export function EmojiFilmGame() {
  const [idx, setIdx] = useState(0);
  const item = EMOJI_MOVIES[idx % EMOJI_MOVIES.length];
  const [tries, setTries] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(null);

  function pick(choice) {
    if (finished) return;
    const nextTries = tries + 1;
    setTries(nextTries);
    if (choice === item.answer) {
      const score = Math.max(250, 1000 - (nextTries - 1) * 200 - (showHint ? 150 : 0));
      recordLocalGameResult({ slug: 'emoji-film', won: true, score });
      setFinished({ won: true, score });
    } else if (nextTries >= 2) {
      recordLocalGameResult({ slug: 'emoji-film', won: false, score: 0 });
      setFinished({ won: false, score: 0 });
    } else {
      setShowHint(true);
    }
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '3.2rem', letterSpacing: '0.18em', padding: '20px 0' }}>{item.emojis}</div>
      {showHint && <p style={{ color: 'var(--lime)', marginBottom: 16 }}>Hint: {item.hint}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        {item.options.map((opt) => (
          <button key={opt} type="button" className="btn btn-secondary" onClick={() => pick(opt)} disabled={Boolean(finished)}>
            {opt}
          </button>
        ))}
      </div>
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={item.answer}
          onRestart={() => { setIdx((i) => i + 1); setTries(0); setShowHint(false); setFinished(null); }}
        />
      )}
    </div>
  );
}

const FILM_LINKS = [
  {
    start: 'Zindagi Na Milegi Dobara',
    target: 'Don 2',
    steps: [
      { prompt: 'Which actor starred in Zindagi Na Milegi Dobara AND directed Don 2?', options: ['Farhan Akhtar', 'Ranbir Kapoor', 'Saif Ali Khan', 'John Abraham'], correct: 'Farhan Akhtar' },
      { prompt: 'Who played the lead in Don 2?', options: ['Shah Rukh Khan', 'Aamir Khan', 'Ajay Devgn', 'Akshay Kumar'], correct: 'Shah Rukh Khan' }
    ]
  },
  {
    start: 'Inception',
    target: 'Interstellar',
    steps: [
      { prompt: 'Who directed both Inception and Interstellar?', options: ['Christopher Nolan', 'Denis Villeneuve', 'David Fincher', 'Ridley Scott'], correct: 'Christopher Nolan' },
      { prompt: 'Who played Murph’s father in Interstellar?', options: ['Matthew McConaughey', 'Matt Damon', 'Tom Hardy', 'Cillian Murphy'], correct: 'Matthew McConaughey' }
    ]
  }
];

export function FilmLinkGame() {
  const [idx, setIdx] = useState(0);
  const puzzle = FILM_LINKS[idx % FILM_LINKS.length];
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [tmdbQuery, setTmdbQuery] = useState('');
  const [tmdbNote, setTmdbNote] = useState('');
  const [finished, setFinished] = useState(null);

  function answer(opt) {
    const cur = puzzle.steps[step];
    const ok = opt === cur.correct;
    const nextScore = ok ? score + 500 : score;
    setScore(nextScore);
    if (step + 1 >= puzzle.steps.length) {
      const won = nextScore >= 500;
      recordLocalGameResult({ slug: 'film-link', won, score: nextScore });
      setFinished({ won, score: nextScore });
    } else {
      setStep((s) => s + 1);
    }
  }

  async function searchTmdb(e) {
    e.preventDefault();
    if (tmdbQuery.trim().length < 2) return;
    try {
      const data = await apiFetch(`/api/tmdb/search?q=${encodeURIComponent(tmdbQuery)}`);
      setTmdbNote(`TMDB connected: ${data.results.slice(0, 3).map((m) => m.title).join(', ') || 'no results'}`);
    } catch (err) {
      setTmdbNote(err.message);
    }
  }

  return (
    <div className="panel game-stage">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 8, flexWrap: 'wrap' }}>
        <span className="badge">{puzzle.start}</span>
        <span style={{ color: 'var(--lime)' }}>── HOP {step + 1}/{puzzle.steps.length} ──▶</span>
        <span className="badge badge-lime">{puzzle.target}</span>
      </div>
      {!finished && (
        <>
          <h3 style={{ marginBottom: 14 }}>{puzzle.steps[step].prompt}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            {puzzle.steps[step].options.map((opt) => (
              <button key={opt} type="button" className="btn btn-secondary" onClick={() => answer(opt)}>
                {opt}
              </button>
            ))}
          </div>
        </>
      )}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          onRestart={() => { setIdx((i) => i + 1); setStep(0); setScore(0); setFinished(null); }}
        />
      )}
      <form onSubmit={searchTmdb} style={{ display: 'flex', gap: 8, marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
        <input className="input" value={tmdbQuery} onChange={(e) => setTmdbQuery(e.target.value)} placeholder="Optional: lookup movie via backend TMDB API" />
        <button type="submit" className="btn btn-secondary btn-sm">Lookup</button>
      </form>
      {tmdbNote && <p className="muted" style={{ fontSize: '0.84rem', marginTop: 8 }}>{tmdbNote}</p>}
    </div>
  );
}

const DIALOGUES = [
  { quote: '“Mogambo khush hua.”', answer: 'Mr. India', clue: '1987 sci-fi classic starring Anil Kapoor.', options: ['Mr. India', 'Sholay', 'Deewaar', 'Don'] },
  { quote: '“Why so serious?”', answer: 'The Dark Knight', clue: '2008 Gotham crime epic.', options: ['Joker', 'The Dark Knight', 'Batman Begins', 'Se7en'] },
  { quote: '“Picture abhi baaki hai mere dost.”', answer: 'Om Shanti Om', clue: '2007 Bollywood reincarnation drama.', options: ['Kal Ho Naa Ho', 'Om Shanti Om', 'Dil Chahta Hai', 'Swades'] }
];

export function DialogueGuessGame() {
  const [idx, setIdx] = useState(0);
  const item = DIALOGUES[idx % DIALOGUES.length];
  const [clueShown, setClueShown] = useState(false);
  const [finished, setFinished] = useState(null);

  function pick(choice) {
    const won = choice === item.answer;
    const score = won ? (clueShown ? 600 : 1000) : 0;
    recordLocalGameResult({ slug: 'dialogue-guess', won, score });
    setFinished({ won, score });
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <blockquote style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.5rem', margin: '12px 0 18px', color: 'var(--lime)' }}>
        {item.quote}
      </blockquote>
      {clueShown ? (
        <p className="muted" style={{ marginBottom: 16 }}>Clue: {item.clue}</p>
      ) : (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setClueShown(true)} style={{ marginBottom: 16 }}>
          Reveal Clue (-400 pts)
        </button>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        {item.options.map((opt) => (
          <button key={opt} type="button" className="btn btn-secondary" onClick={() => pick(opt)} disabled={Boolean(finished)}>
            {opt}
          </button>
        ))}
      </div>
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={item.answer}
          onRestart={() => { setIdx((i) => i + 1); setClueShown(false); setFinished(null); }}
        />
      )}
    </div>
  );
}

const SONGS = [
  { lines: ['“Dancing through neon rain on midnight streets...”', 'Mood: Synth-pop comeback anthem · 2020s'], answer: 'Blinding Lights', options: ['Blinding Lights', 'Starboy', 'Levitating', 'Midnight City'] },
  { lines: ['“Chaiyya chaiyya on top of a moving train...”', 'Mood: Iconic A. R. Rahman classic · 1998'], answer: 'Chaiyya Chaiyya', options: ['Chaiyya Chaiyya', 'Jai Ho', 'Kun Faya Kun', 'Vande Mataram'] },
  { lines: ['“Is this the real life, is this just fantasy...”', 'Mood: Operatic rock masterpiece · 1975'], answer: 'Bohemian Rhapsody', options: ['Hotel California', 'Bohemian Rhapsody', 'Stairway to Heaven', 'We Will Rock You'] }
];

export function SongGuessGame() {
  const [idx, setIdx] = useState(0);
  const item = SONGS[idx % SONGS.length];
  const [extra, setExtra] = useState(false);
  const [finished, setFinished] = useState(null);

  function pick(choice) {
    const won = choice === item.answer;
    const score = won ? (extra ? 650 : 1000) : 0;
    recordLocalGameResult({ slug: 'song-guess', won, score });
    setFinished({ won, score });
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <p style={{ fontSize: '1.25rem', fontStyle: 'italic', marginBottom: 10 }}>{item.lines[0]}</p>
      {extra ? (
        <p className="muted" style={{ marginBottom: 16 }}>{item.lines[1]}</p>
      ) : (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setExtra(true)} style={{ marginBottom: 16 }}>
          Reveal Era & Mood (-350 pts)
        </button>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        {item.options.map((opt) => (
          <button key={opt} type="button" className="btn btn-secondary" onClick={() => pick(opt)} disabled={Boolean(finished)}>
            {opt}
          </button>
        ))}
      </div>
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={item.answer}
          onRestart={() => { setIdx((i) => i + 1); setExtra(false); setFinished(null); }}
        />
      )}
    </div>
  );
}

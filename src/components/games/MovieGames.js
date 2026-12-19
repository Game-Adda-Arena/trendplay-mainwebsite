'use client';

import { useState, useEffect } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { apiFetch } from '@/lib/api';
import { fetchLiveDailyPuzzle, submitLiveDailyAttempt } from '@/lib/dailyClient';
import GameResultBanner from './GameResultBanner';

const EMOJI_MOVIES = [
  { emojis: '🦁👑🌅', answer: 'The Lion King', hint: 'Animated Disney classic in the Pride Lands.', options: ['The Lion King', 'Madagascar', 'Jungle Book', 'Tarzan'] },
  { emojis: '🚢🧊💔', answer: 'Titanic', hint: '1997 James Cameron disaster romance.', options: ['Cast Away', 'Titanic', 'Life of Pi', 'Dunkirk'] },
  { emojis: '3️⃣🎓🤪', answer: '3 Idiots', hint: 'Engineering college friendships & All Is Well.', options: ['Chhichhore', '3 Idiots', 'Taare Zameen Par', 'Munna Bhai'] },
  { emojis: '🕷️🧑🏙️', answer: 'Spider-Man', hint: 'Queens teenager bitten in a lab.', options: ['Batman', 'Spider-Man', 'Ant-Man', 'Iron Man'] }
];

export function EmojiFilmGame() {
  const [idx, setIdx] = useState(0);
  const localItem = EMOJI_MOVIES[idx % EMOJI_MOVIES.length];
  const [liveDaily, setLiveDaily] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [tries, setTries] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(null);

  const isLive = Boolean(liveDaily && idx === 0 && liveDaily.puzzle?.public_payload?.emojis);
  const emojis = isLive ? liveDaily.puzzle.public_payload.emojis : localItem.emojis;
  const options = isLive ? (liveDaily.puzzle.public_payload.options || []) : localItem.options;
  const hint = isLive ? (liveDaily.puzzle.public_payload.hint || '') : localItem.hint;

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('emoji-film').then((res) => {
      if (!mounted || !res?.puzzle?.public_payload?.emojis) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        setTries(res.session.attemptsUsed || 0);
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer });
      }
    });
    return () => { mounted = false; };
  }, []);

  async function pick(choice) {
    if (finished || submitting) return;
    if (isLive) {
      setSubmitting(true);
      setFeedback('');
      try {
        const res = await submitLiveDailyAttempt('emoji-film', choice, sessionId, { guestAttemptsUsed: tries });
        setSessionId(res.sessionId);
        setTries(res.attemptNumber);
        if (res.completed) {
          recordLocalGameResult({ slug: 'emoji-film', won: res.won, score: res.score || 0 });
          setFinished({ won: res.won, score: res.score || 0, answer: res.answer });
        } else {
          setShowHint(true);
          setFeedback(`Not quite (${res.attemptsRemaining} tries left).`);
        }
      } catch (err) {
        setFeedback(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const nextTries = tries + 1;
    setTries(nextTries);
    if (choice === localItem.answer) {
      const score = Math.max(250, 1000 - (nextTries - 1) * 200 - (showHint ? 150 : 0));
      recordLocalGameResult({ slug: 'emoji-film', won: true, score });
      setFinished({ won: true, score, answer: localItem.answer });
    } else if (nextTries >= 2) {
      recordLocalGameResult({ slug: 'emoji-film', won: false, score: 0 });
      setFinished({ won: false, score: 0, answer: localItem.answer });
    } else {
      setShowHint(true);
    }
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem' }}>
        <span className="badge badge-lime">{isLive ? `Live Daily · ${liveDaily.puzzleDate} IST` : 'Local Practice Mode'}</span>
      </div>
      <div style={{ fontSize: '3.2rem', letterSpacing: '0.18em', padding: '20px 0' }}>{emojis}</div>
      {showHint && hint && <p style={{ color: 'var(--lime)', marginBottom: 16 }}>Hint: {hint}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        {options.map((opt) => (
          <button key={opt} type="button" className="btn btn-secondary" onClick={() => pick(opt)} disabled={Boolean(finished) || submitting}>
            {opt}
          </button>
        ))}
      </div>
      {feedback && <p style={{ color: 'var(--amber)', marginTop: 10 }}>{feedback}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          onRestart={() => { setIdx((i) => i + 1); setTries(0); setShowHint(false); setFeedback(''); setFinished(null); }}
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
  const [tmdbResults, setTmdbResults] = useState([]);
  const [tmdbCredits, setTmdbCredits] = useState(null);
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
    setTmdbCredits(null);
    setTmdbNote('Searching TMDB...');
    try {
      const data = await apiFetch(`/api/tmdb/search?q=${encodeURIComponent(tmdbQuery)}`);
      setTmdbResults(data.results || []);
      setTmdbNote(data.results?.length ? `Found ${data.results.length} movie(s) on TMDB.` : 'No matching movies found.');
    } catch (err) {
      setTmdbResults([]);
      setTmdbNote(err.message);
    }
  }

  async function loadCredits(movie) {
    try {
      const data = await apiFetch(`/api/tmdb/search?type=credits&id=${movie.id}`);
      setTmdbCredits({ title: movie.title, ...data });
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
      <form onSubmit={searchTmdb} style={{ display: 'flex', gap: 8, marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)', flexWrap: 'wrap' }}>
        <input className="input" value={tmdbQuery} onChange={(e) => setTmdbQuery(e.target.value)} placeholder="Search TMDB films to inspect cast & posters..." aria-label="TMDB film search" style={{ flex: '1 1 220px' }} />
        <button type="submit" className="btn btn-secondary btn-sm">TMDB Lookup</button>
      </form>
      {tmdbNote && <p className="muted" style={{ fontSize: '0.84rem', marginTop: 8 }}>{tmdbNote}</p>}
      {tmdbResults.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, marginTop: 12 }}>
          {tmdbResults.slice(0, 4).map((m) => (
            <button key={m.id} type="button" onClick={() => loadCredits(m)} className="panel" style={{ padding: 8, textAlign: 'left', cursor: 'pointer' }}>
              {m.posterUrl && <img src={m.posterUrl} alt={m.title} style={{ width: '100%', borderRadius: 8, aspectRatio: '2/3', objectFit: 'cover', marginBottom: 6 }} loading="lazy" />}
              <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{m.title}</div>
              <div className="muted" style={{ fontSize: '0.74rem' }}>{m.releaseYear || '—'} · Credits</div>
            </button>
          ))}
        </div>
      )}
      {tmdbCredits && (
        <div className="panel" style={{ marginTop: 12, padding: 12, fontSize: '0.85rem' }}>
          <strong>{tmdbCredits.title}</strong>
          {tmdbCredits.directors?.length > 0 && <div className="muted">Director: {tmdbCredits.directors.join(', ')}</div>}
          {tmdbCredits.cast?.length > 0 && <div className="muted">Cast: {tmdbCredits.cast.map((c) => c.name).join(', ')}</div>}
        </div>
      )}
      <p className="muted" style={{ fontSize: '0.74rem', marginTop: 12, marginBottom: 0 }}>
        Film metadata &amp; posters powered by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
      </p>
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
  const localItem = DIALOGUES[idx % DIALOGUES.length];
  const [liveDaily, setLiveDaily] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [clueShown, setClueShown] = useState(false);
  const [tries, setTries] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(null);

  const isLive = Boolean(liveDaily && idx === 0 && liveDaily.puzzle?.public_payload?.quote);
  const quote = isLive ? liveDaily.puzzle.public_payload.quote : localItem.quote;
  const clue = isLive ? (liveDaily.puzzle.public_payload.clue || '') : localItem.clue;
  const options = isLive ? (liveDaily.puzzle.public_payload.options || []) : localItem.options;

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('dialogue-guess').then((res) => {
      if (!mounted || !res?.puzzle?.public_payload?.quote) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        setTries(res.session.attemptsUsed || 0);
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer });
      }
    });
    return () => { mounted = false; };
  }, []);

  async function pick(choice) {
    if (finished || submitting) return;
    if (isLive) {
      setSubmitting(true);
      setFeedback('');
      try {
        const res = await submitLiveDailyAttempt('dialogue-guess', choice, sessionId, { guestAttemptsUsed: tries });
        setSessionId(res.sessionId);
        setTries(res.attemptNumber ?? tries + 1);
        if (res.completed) {
          recordLocalGameResult({ slug: 'dialogue-guess', won: res.won, score: res.score || 0 });
          setFinished({ won: res.won, score: res.score || 0, answer: res.answer });
        } else {
          setClueShown(true);
          setFeedback(`Try again (${res.attemptsRemaining} left).`);
        }
      } catch (err) {
        setFeedback(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const won = choice === localItem.answer;
    const score = won ? (clueShown ? 600 : 1000) : 0;
    recordLocalGameResult({ slug: 'dialogue-guess', won, score });
    setFinished({ won, score, answer: localItem.answer });
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem' }}>
        <span className="badge badge-lime">{isLive ? `Live Daily · ${liveDaily.puzzleDate} IST` : 'Local Practice Mode'}</span>
      </div>
      <blockquote style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.5rem', margin: '12px 0 18px', color: 'var(--lime)' }}>
        {quote}
      </blockquote>
      {clueShown && clue ? (
        <p className="muted" style={{ marginBottom: 16 }}>Clue: {clue}</p>
      ) : clue ? (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setClueShown(true)} style={{ marginBottom: 16 }}>
          Reveal Clue
        </button>
      ) : null}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        {options.map((opt) => (
          <button key={opt} type="button" className="btn btn-secondary" onClick={() => pick(opt)} disabled={Boolean(finished) || submitting}>
            {opt}
          </button>
        ))}
      </div>
      {feedback && <p style={{ color: 'var(--amber)', marginTop: 10 }}>{feedback}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          onRestart={() => { setIdx((i) => i + 1); setClueShown(false); setFeedback(''); setFinished(null); }}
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
  const localItem = SONGS[idx % SONGS.length];
  const [liveDaily, setLiveDaily] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [extra, setExtra] = useState(false);
  const [tries, setTries] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(null);

  const isLive = Boolean(liveDaily && idx === 0 && Array.isArray(liveDaily.puzzle?.public_payload?.lines));
  const lines = isLive ? liveDaily.puzzle.public_payload.lines : localItem.lines;
  const options = isLive ? (liveDaily.puzzle.public_payload.options || []) : localItem.options;

  useEffect(() => {
    let mounted = true;
    fetchLiveDailyPuzzle('song-guess').then((res) => {
      if (!mounted || !Array.isArray(res?.puzzle?.public_payload?.lines)) return;
      setLiveDaily(res);
      if (res.session) {
        setSessionId(res.session.sessionId);
        setTries(res.session.attemptsUsed || 0);
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer });
      }
    });
    return () => { mounted = false; };
  }, []);

  async function pick(choice) {
    if (finished || submitting) return;
    if (isLive) {
      setSubmitting(true);
      setFeedback('');
      try {
        const res = await submitLiveDailyAttempt('song-guess', choice, sessionId, { guestAttemptsUsed: tries });
        setSessionId(res.sessionId);
        setTries(res.attemptNumber ?? tries + 1);
        if (res.completed) {
          recordLocalGameResult({ slug: 'song-guess', won: res.won, score: res.score || 0 });
          setFinished({ won: res.won, score: res.score || 0, answer: res.answer });
        } else {
          setExtra(true);
          setFeedback(`Try again (${res.attemptsRemaining} left).`);
        }
      } catch (err) {
        setFeedback(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const won = choice === localItem.answer;
    const score = won ? (extra ? 650 : 1000) : 0;
    recordLocalGameResult({ slug: 'song-guess', won, score });
    setFinished({ won, score, answer: localItem.answer });
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem' }}>
        <span className="badge badge-lime">{isLive ? `Live Daily · ${liveDaily.puzzleDate} IST` : 'Local Practice Mode'}</span>
      </div>
      <p style={{ fontSize: '1.25rem', fontStyle: 'italic', marginBottom: 10 }}>{lines[0]}</p>
      {extra && lines[1] ? (
        <p className="muted" style={{ marginBottom: 16 }}>{lines[1]}</p>
      ) : lines[1] ? (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setExtra(true)} style={{ marginBottom: 16 }}>
          Reveal Era & Mood
        </button>
      ) : null}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        {options.map((opt) => (
          <button key={opt} type="button" className="btn btn-secondary" onClick={() => pick(opt)} disabled={Boolean(finished) || submitting}>
            {opt}
          </button>
        ))}
      </div>
      {feedback && <p style={{ color: 'var(--amber)', marginTop: 10 }}>{feedback}</p>}
      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          onRestart={() => { setIdx((i) => i + 1); setExtra(false); setFeedback(''); setFinished(null); }}
        />
      )}
    </div>
  );
}

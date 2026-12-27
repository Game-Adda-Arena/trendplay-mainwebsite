'use client';

import { useState, useEffect, useRef } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { apiFetch } from '@/lib/api';
import { fetchLiveDailyPuzzle, submitLiveDailyAttempt } from '@/lib/dailyClient';
import { fetchDailyHint } from '@/lib/wordFallbackClient';
import GameResultBanner from './GameResultBanner';
import HintTokenButton from './HintTokenButton';
import Icon from '@/components/Icon';

const MAX_MOVIE_TRIES = 3;

const EMOJI_MOVIES = [
  { emojis: '🦁👑🌅', answer: 'The Lion King', aliases: ['lion king'], year: 1994, industry: 'Hollywood', hint: 'Animated Disney classic in the Pride Lands.', options: ['The Lion King', 'Madagascar', 'Jungle Book', 'Tarzan'] },
  { emojis: '🚢🧊💔', answer: 'Titanic', aliases: [], year: 1997, industry: 'Hollywood', hint: 'James Cameron ocean liner romance.', options: ['Cast Away', 'Titanic', 'Life of Pi', 'Dunkirk'] },
  { emojis: '3️⃣🎓🤪', answer: '3 Idiots', aliases: ['three idiots'], year: 2009, industry: 'Bollywood', hint: 'Engineering college friendships & All Is Well.', options: ['Chhichhore', '3 Idiots', 'Taare Zameen Par', 'Munna Bhai'] },
  { emojis: '🕷️🧑🏙️', answer: 'Spider-Man', aliases: ['spiderman', 'spider man'], year: 2002, industry: 'Hollywood', hint: 'Queens teenager bitten in a lab.', options: ['Batman', 'Spider-Man', 'Ant-Man', 'Iron Man'] },
  { emojis: '🚂⚡🪄', answer: 'Harry Potter', aliases: ['harry potter and the sorcerers stone'], year: 2001, industry: 'Hollywood', hint: 'Boy wizard boards Platform 9¾.', options: ['Harry Potter', 'Doctor Strange', 'Narnia', 'Percy Jackson'] },
  { emojis: '🦖🏝️🚙', answer: 'Jurassic Park', aliases: [], year: 1993, industry: 'Hollywood', hint: 'Dinosaur theme park on Isla Nublar.', options: ['Jurassic Park', 'Godzilla', 'King Kong', 'Avatar'] },
  { emojis: '🥊🏅🇮🇳', answer: 'Dangal', aliases: [], year: 2016, industry: 'Bollywood', hint: 'Mahavir Phogat trains his daughters in wrestling.', options: ['Dangal', 'Sultan', 'Bhaag Milkha Bhaag', 'Mary Kom'] },
  { emojis: '🚀🕳️⏳', answer: 'Interstellar', aliases: [], year: 2014, industry: 'Hollywood', hint: 'Wormhole mission to save humanity.', options: ['Interstellar', 'Gravity', 'The Martian', 'Arrival'] },
  { emojis: '🎸❤️🌧️', answer: 'Aashiqui 2', aliases: ['aashiqui'], year: 2013, industry: 'Bollywood', hint: 'Singer Rahul Jaykar falls for Aarohi.', options: ['Aashiqui 2', 'Rockstar', 'Ae Dil Hai Mushkil', 'Kabir Singh'] },
  { emojis: '🦇🃏🌃', answer: 'The Dark Knight', aliases: ['dark knight'], year: 2008, industry: 'Hollywood', hint: 'Batman faces the Joker in Gotham.', options: ['The Dark Knight', 'Joker', 'The Batman', 'Inception'] },
  { emojis: '👑🔥⚔️', answer: 'Baahubali', aliases: ['bahubali'], year: 2015, industry: 'Tollywood', hint: 'Epic kingdom of Mahishmati.', options: ['Baahubali', 'RRR', 'KGF', 'Magadheera'] },
  { emojis: '🚗💨🔥', answer: 'Dhoom', aliases: [], year: 2004, industry: 'Bollywood', hint: 'Superbike heist gang vs ACP Jai Dixit.', options: ['Dhoom', 'Race', 'War', 'Pathaan'] },
  { emojis: '👻🏚️💃', answer: 'Bhool Bhulaiyaa', aliases: ['bhool bhulaiya'], year: 2007, industry: 'Bollywood', hint: 'Haunted palace & Manjulika.', options: ['Bhool Bhulaiyaa', 'Stree', 'Tumbbad', 'Roohi'] },
  { emojis: '❄️👸⛄', answer: 'Frozen', aliases: [], year: 2013, industry: 'Hollywood', hint: 'Let It Go in Arendelle.', options: ['Frozen', 'Tangled', 'Moana', 'Brave'] },
  { emojis: '🏴‍☠️⛵💀', answer: 'Pirates of the Caribbean', aliases: ['pirates'], year: 2003, industry: 'Hollywood', hint: 'Captain Jack Sparrow sails the Black Pearl.', options: ['Pirates of the Caribbean', 'Treasure Planet', 'Peter Pan', 'Hook'] },
  { emojis: '🕺🚂🇮🇳', answer: 'Chennai Express', aliases: [], year: 2013, industry: 'Bollywood', hint: 'A wild train journey to Rameswaram.', options: ['Chennai Express', 'Dilwale', 'Happy New Year', 'Raees'] },
  { emojis: '🎈🏠👴', answer: 'Up', aliases: [], year: 2009, industry: 'Hollywood', hint: 'A house lifted by thousands of balloons.', options: ['Up', 'Coco', 'Inside Out', 'Wall-E'] },
  { emojis: '🚗⚡🏁', answer: 'Cars', aliases: [], year: 2006, industry: 'Hollywood', hint: 'Lightning McQueen races for the Piston Cup.', options: ['Cars', 'Turbo', 'Rush', 'Ford v Ferrari'] },
  { emojis: '🎭🔫🕶️', answer: 'Don', aliases: [], year: 2006, industry: 'Bollywood', hint: 'Shah Rukh Khan as an underworld kingpin.', options: ['Don', 'Raees', 'Fan', 'Baazigar'] },
  { emojis: '🔥⛏️👑', answer: 'KGF', aliases: ['kgf chapter 1'], year: 2018, industry: 'Sandalwood', hint: 'Rocky rises in the Kolar Gold Fields.', options: ['KGF', 'Salaar', 'Pushpa', 'Vikram'] }
];

const ROUND_SIZE = 10;
const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export function EmojiFilmGame() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * EMOJI_MOVIES.length));
  const [roundNum, setRoundNum] = useState(1);
  const [roundStep, setRoundStep] = useState(0); // 0..9 within a 10-emoji round
  const [roundScore, setRoundScore] = useState(0);
  const [roundSolved, setRoundSolved] = useState(0);
  const [mode, setMode] = useState('easy'); // easy (A/B/C/D options) | normal (typed)
  const localItem = EMOJI_MOVIES[idx % EMOJI_MOVIES.length];
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [tries, setTries] = useState(0);
  const [typedGuess, setTypedGuess] = useState('');
  const [feedback, setFeedback] = useState('');
  const [selectedState, setSelectedState] = useState(null); // { option, status: 'correct' | 'wrong' }
  const [finished, setFinished] = useState(null);

  const isLive = Boolean(liveDaily && idx === 0 && roundNum === 1 && liveDaily.puzzle?.public_payload?.emojis);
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
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer, restored: true });
      }
    }).finally(() => { if (mounted) setDailyReady(true); });
    return () => { mounted = false; };
  }, []);

  function advanceQuestion(addedScore = 0, wasCorrect = false) {
    const nextTotalScore = roundScore + addedScore;
    const nextSolved = roundSolved + (wasCorrect ? 1 : 0);
    setRoundScore(nextTotalScore);
    setRoundSolved(nextSolved);

    if (roundStep + 1 >= ROUND_SIZE) {
      recordLocalGameResult({ slug: 'emoji-film', won: nextSolved >= 5, score: nextTotalScore });
      setFinished({
        won: nextSolved >= 5,
        score: nextTotalScore,
        answer: `Round ${roundNum} Complete: ${nextSolved}/${ROUND_SIZE} solved`
      });
      return;
    }

    setRoundStep((s) => s + 1);
    setIdx((i) => i + 1);
    setTries(0);
    setTypedGuess('');
    setFeedback('');
    setSelectedState(null);
  }

  async function submitChoice(choice) {
    if (finished || submitting || !choice.trim()) return;
    if (selectedState?.status === 'correct') return;

    if (isLive) {
      setSubmitting(true);
      setFeedback('');
      try {
        const res = await submitLiveDailyAttempt('emoji-film', choice.trim(), sessionId, { guestAttemptsUsed: tries });
        setSessionId(res.sessionId);
        setTries(res.attemptNumber ?? tries + 1);
        setTypedGuess('');
        if (res.completed) {
          setSelectedState({ option: choice, status: res.won ? 'correct' : 'wrong' });
          recordLocalGameResult({ slug: 'emoji-film', won: res.won, score: res.score || 0 });
          setFinished({ won: res.won, score: res.score || 0, answer: res.answer });
        } else {
          setSelectedState({ option: choice, status: 'wrong' });
          setFeedback(`Not quite (${res.attemptsRemaining} tries left).`);
        }
      } catch (err) {
        setFeedback(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const norm = choice.trim().toLowerCase();
    const accepted = [localItem.answer.toLowerCase(), ...(localItem.aliases || []).map((a) => a.toLowerCase())];
    const nextTries = tries + 1;
    setTries(nextTries);
    setTypedGuess('');

    if (accepted.includes(norm)) {
      const pts = nextTries === 1 ? 100 : 50;
      setSelectedState({ option: choice, status: 'correct', pts });
      setFeedback(`Correct! +${pts} pts`);
    } else {
      setSelectedState({ option: choice, status: 'wrong' });
      setFeedback('Wrong! Tap Retry to try again or Pass to skip.');
    }
  }

  function startNextRound() {
    setRoundNum((r) => r + 1);
    setRoundStep(0);
    setRoundScore(0);
    setRoundSolved(0);
    setIdx((i) => i + 1);
    setTries(0);
    setTypedGuess('');
    setFeedback('');
    setSelectedState(null);
    setFinished(null);
  }

  if (!dailyReady) {
    return (
      <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: '56px 20px' }}>
        Preparing puzzle…
      </div>
    );
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8, fontSize: '0.8rem' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="badge badge-lime">{isLive ? 'Daily Challenge' : `Round ${roundNum} · ${roundStep + 1}/${ROUND_SIZE}`}</span>
          {!isLive && <span style={{ color: 'var(--cyan)', fontWeight: 700 }}>Points: {roundScore}</span>}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`pill${mode === 'easy' ? ' active' : ''}`} style={{ minHeight: 32, padding: '0 10px', fontSize: '0.75rem' }} onClick={() => setMode('easy')}>
            A/B/C/D Options
          </button>
          <button type="button" className={`pill${mode === 'normal' ? ' active' : ''}`} style={{ minHeight: 32, padding: '0 10px', fontSize: '0.75rem' }} onClick={() => setMode('normal')}>
            Typed
          </button>
        </div>
      </div>
      <div style={{ fontSize: '3.2rem', letterSpacing: '0.18em', padding: '18px 0' }}>{emojis}</div>
      <HintTokenButton
        slug="emoji-film"
        resetKey={`${roundNum}:${roundStep}`}
        disabled={Boolean(finished)}
        getClue={async (step = 1) => {
          if (isLive) {
            const serverClue = await fetchDailyHint('emoji-film', step, []);
            if (serverClue) return serverClue;
          }
          const yr = liveDaily?.puzzle?.public_payload?.year || localItem.year;
          const ind = liveDaily?.puzzle?.public_payload?.industry || localItem.industry;
          const h = liveDaily?.puzzle?.public_payload?.hint || hint;
          if (step === 1) return yr ? `Released in ${yr} (${ind})` : `Industry: ${ind}`;
          if (step === 2) return h || `Look closely at the ${emojis} story clue`;
          const ans = String(liveDaily?.puzzle?.public_payload?.answerPreview || localItem.answer || '');
          return ans ? `Title starts with "${ans[0].toUpperCase()}" (${ans.length} chars)` : `Focus on the ${ind} blockbuster title`;
        }}
      />
      {tries >= 1 && (
        <p className="muted" style={{ marginBottom: 8, fontSize: '0.88rem' }}>
          Hint: {!isLive ? `${localItem.year} · ${localItem.industry} · ${hint}` : hint}
        </p>
      )}
      {mode === 'easy' ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
            {options.map((opt, oi) => {
              const isPicked = selectedState?.option === opt;
              const isCorrect = isPicked && selectedState.status === 'correct';
              const isWrong = isPicked && selectedState.status === 'wrong';
              return (
                <button
                  key={opt}
                  type="button"
                  className="btn btn-secondary"
                  style={{
                    justifyContent: 'flex-start',
                    gap: 10,
                    background: isCorrect ? 'rgba(197,243,106,0.2)' : isWrong ? 'rgba(255,92,122,0.2)' : undefined,
                    borderColor: isCorrect ? 'var(--lime)' : isWrong ? '#FF5C7A' : undefined,
                    color: isCorrect ? 'var(--lime)' : isWrong ? '#FF8FA3' : undefined
                  }}
                  onClick={() => submitChoice(opt)}
                  disabled={Boolean(finished) || submitting || selectedState?.status === 'correct'}
                >
                  <span className="badge" style={{ minWidth: 26, justifyContent: 'center' }}>{OPTION_LABELS[oi] || oi + 1}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
          {!isLive && !finished && selectedState && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
              {selectedState.status === 'wrong' && (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setSelectedState(null);
                      setFeedback('');
                    }}
                  >
                    Retry
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => advanceQuestion(0, false)}>
                    Pass →
                  </button>
                </>
              )}
              {selectedState.status === 'correct' && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => advanceQuestion(selectedState.pts || 100, true)}>
                  {roundStep + 1 >= ROUND_SIZE ? 'Finish Round →' : 'Next Emoji →'}
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        !finished && (
          <form onSubmit={(e) => { e.preventDefault(); submitChoice(typedGuess); }} style={{ display: 'flex', gap: 10, maxWidth: 420, margin: '0 auto' }}>
            <input className="input" value={typedGuess} onChange={(e) => setTypedGuess(e.target.value)} placeholder="Type the movie title..." aria-label="Movie title" />
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Checking…' : 'Guess'}</button>
          </form>
        )
      )}
      {feedback && (
        <p style={{ color: selectedState?.status === 'correct' ? 'var(--lime)' : 'var(--amber)', marginTop: 10, fontWeight: 600 }}>
          {feedback}
        </p>
      )}
      {finished && (
        <div style={{ marginTop: 12 }}>
          <GameResultBanner
            won={finished.won}
            score={finished.score}
            answer={isLive ? undefined : finished.answer}
            gameTitle="EMOJI FILM"
            initialModalOpen={!finished.restored}
            shareText={`TRENDPLAY · Emoji Film\n🎬 ${finished.won ? 'Solved' : 'Played'} · Score: ${finished.score}`}
            onRestart={startNextRound}
          />
          {!isLive && (
            <button type="button" className="btn btn-primary" style={{ marginTop: 10 }} onClick={startNextRound}>
              Play Round {roundNum + 1} (10 More) →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const FILM_LINK_BANK = {
  bollywood: [
    { start: { id: 19404, title: 'Dilwale Dulhania Le Jayenge', year: '1995' }, target: { id: 20453, title: '3 Idiots', year: '2009' }, par: 2 },
    { start: { id: 19404, title: 'Dilwale Dulhania Le Jayenge', year: '1995' }, target: { id: 360814, title: 'Dangal', year: '2016' }, par: 2 },
    { start: { id: 11854, title: 'Kuch Kuch Hota Hai', year: '1998' }, target: { id: 61202, title: 'Zindagi Na Milegi Dobara', year: '2011' }, par: 2 },
    { start: { id: 205022, title: 'Chennai Express', year: '2013' }, target: { id: 61202, title: 'Zindagi Na Milegi Dobara', year: '2011' }, par: 2 },
    { start: { id: 4251, title: 'Veer-Zaara', year: '2004' }, target: { id: 61202, title: 'Zindagi Na Milegi Dobara', year: '2011' }, par: 2 },
    { start: { id: 12259, title: 'Sholay', year: '1975' }, target: { id: 19404, title: 'Dilwale Dulhania Le Jayenge', year: '1995' }, par: 2 },
    { start: { id: 12259, title: 'Sholay', year: '1975' }, target: { id: 11854, title: 'Kuch Kuch Hota Hai', year: '1998' }, par: 2 },
    { start: { id: 19666, title: 'Lagaan', year: '2001' }, target: { id: 205022, title: 'Chennai Express', year: '2013' }, par: 2 },
    { start: { id: 20453, title: '3 Idiots', year: '2009' }, target: { id: 61202, title: 'Zindagi Na Milegi Dobara', year: '2011' }, par: 2 },
    { start: { id: 12259, title: 'Sholay', year: '1975' }, target: { id: 17501, title: 'Don', year: '2006' }, par: 2 }
  ],
  regional: [
    { start: { id: 690957, title: 'Pushpa: The Rise', year: '2021' }, target: { id: 579974, title: 'RRR', year: '2022' }, par: 2 },
    { start: { id: 579974, title: 'RRR', year: '2022' }, target: { id: 564147, title: 'K.G.F: Chapter 1', year: '2018' }, par: 2 }
  ],
  hollywood: [
    { start: { id: 27205, title: 'Inception', year: '2010' }, target: { id: 1726, title: 'Iron Man', year: '2008' }, par: 2 },
    { start: { id: 597, title: 'Titanic', year: '1997' }, target: { id: 155, title: 'The Dark Knight', year: '2008' }, par: 2 },
    { start: { id: 872585, title: 'Oppenheimer', year: '2023' }, target: { id: 634649, title: 'Spider-Man: No Way Home', year: '2021' }, par: 2 },
    { start: { id: 157336, title: 'Interstellar', year: '2014' }, target: { id: 24428, title: 'The Avengers', year: '2012' }, par: 2 }
  ],
  mix: [
    { start: { id: 19404, title: 'Dilwale Dulhania Le Jayenge', year: '1995' }, target: { id: 20453, title: '3 Idiots', year: '2009' }, par: 2 },
    { start: { id: 690957, title: 'Pushpa: The Rise', year: '2021' }, target: { id: 579974, title: 'RRR', year: '2022' }, par: 2 },
    { start: { id: 27205, title: 'Inception', year: '2010' }, target: { id: 1726, title: 'Iron Man', year: '2008' }, par: 2 }
  ]
};

const FILM_INDUSTRIES = [
  { id: 'daily', label: 'Daily Challenge' },
  { id: 'bollywood', label: 'Bollywood' },
  { id: 'regional', label: 'Regional' },
  { id: 'hollywood', label: 'Hollywood' },
  { id: 'mix', label: 'Mix' }
];

function getFilmLinkHistory() {
  if (typeof window === 'undefined') return { movies: [], pairs: [] };
  try {
    const raw = window.localStorage.getItem('tp_filmlink_history');
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      movies: Array.isArray(parsed.movies) ? parsed.movies : [],
      pairs: Array.isArray(parsed.pairs) ? parsed.pairs : []
    };
  } catch {
    return { movies: [], pairs: [] };
  }
}

function recordFilmLinkHistory(pair) {
  if (typeof window === 'undefined' || !pair?.start?.id || !pair?.target?.id) return;
  try {
    const cur = getFilmLinkHistory();
    const pairKey = `${pair.start.id}-${pair.target.id}`;
    const pairs = [pairKey, ...cur.pairs.filter((k) => k !== pairKey)].slice(0, 20);
    // Keep all start+target movie IDs from the last 20 games (up to 40 IDs)
    const movies = [];
    for (const k of pairs) {
      const [a, b] = k.split('-').map(Number);
      if (a && !movies.includes(a)) movies.push(a);
      if (b && !movies.includes(b)) movies.push(b);
    }
    window.localStorage.setItem('tp_filmlink_history', JSON.stringify({ movies, pairs }));
  } catch {}
}

const FALLBACK_CAST = {
  27205: [{ id: 2037, name: 'Cillian Murphy' }, { id: 2524, name: 'Tom Hardy' }, { id: 3895, name: 'Michael Caine' }],
  157336: [{ id: 10297, name: 'Matthew McConaughey' }, { id: 3895, name: 'Michael Caine' }, { id: 1813, name: 'Anne Hathaway' }],
  155: [{ id: 3894, name: 'Christian Bale' }, { id: 3895, name: 'Michael Caine' }, { id: 2037, name: 'Cillian Murphy' }],
  24428: [{ id: 3223, name: 'Robert Downey Jr.' }, { id: 16828, name: 'Chris Evans' }, { id: 1245, name: 'Scarlett Johansson' }],
  1726: [{ id: 3223, name: 'Robert Downey Jr.' }, { id: 12052, name: 'Gwyneth Paltrow' }],
  20453: [{ id: 52763, name: 'Aamir Khan' }, { id: 35742, name: 'R. Madhavan' }, { id: 35744, name: 'Sharman Joshi' }]
};

const FALLBACK_CREDITS = {
  3895: [{ id: 157336, title: 'Interstellar', year: '2014', role: 'Actor' }, { id: 27205, title: 'Inception', year: '2010', role: 'Actor' }],
  2037: [{ id: 27205, title: 'Inception', year: '2010', role: 'Actor' }, { id: 155, title: 'The Dark Knight', year: '2008', role: 'Actor' }],
  3223: [{ id: 1726, title: 'Iron Man', year: '2008', role: 'Actor' }, { id: 24428, title: 'The Avengers', year: '2012', role: 'Actor' }],
  52763: [{ id: 19666, title: 'Lagaan', year: '2001', role: 'Actor' }, { id: 20453, title: '3 Idiots', year: '2009', role: 'Actor' }]
};

export function FilmLinkGame({ customPair = null, onComplete = null } = {}) {
  const pickRandomPairIdx = (ind, excludeIdx = null) => {
    const list = FILM_LINK_BANK[ind] || FILM_LINK_BANK.bollywood;
    if (list.length <= 1) return 0;
    let last = excludeIdx;
    if (last === null && typeof window !== 'undefined') {
      try {
        const saved = window.sessionStorage.getItem(`tp_filmlink_last_${ind}`);
        if (saved !== null) last = Number(saved);
      } catch {}
    }
    let next = Math.floor(Math.random() * list.length);
    if (next === last) next = (next + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    if (typeof window !== 'undefined') {
      try { window.sessionStorage.setItem(`tp_filmlink_last_${ind}`, String(next)); } catch {}
    }
    return next;
  };

  const [industry, setIndustry] = useState('bollywood');
  const [difficulty, setDifficulty] = useState('easy');
  const [industryPicked, setIndustryPicked] = useState(Boolean(customPair));
  const [pairIdx, setPairIdx] = useState(() => pickRandomPairIdx('bollywood'));
  const [dynamicPair, setDynamicPair] = useState(null);
  const [flHintState, setFlHintState] = useState({ step: 0, role: null, name: null, penalty: 0 });
  const [revealedSolution, setRevealedSolution] = useState(null);
  const pool = FILM_LINK_BANK[industry] || FILM_LINK_BANK.bollywood;
  const pair = customPair || dynamicPair || pool[pairIdx % pool.length];

  async function loadDynamicOrDailyPair(ind, diff = difficulty) {
    if (customPair) return;
    setLoading(true);
    setFlHintState({ step: 0, role: null, name: null, penalty: 0 });
    setRevealedSolution(null);
    try {
      if (ind === 'daily') {
        const res = await fetchLiveDailyPuzzle('film-link');
        const p = res?.puzzle?.public_payload;
        if (p?.start?.id && p?.target?.id) {
          setDynamicPair({ start: p.start, target: p.target, par: Number(p.par || 2), industry: p.industry || 'bollywood', difficulty: 'easy', isDaily: true });
          return;
        }
      }
      const hist = getFilmLinkHistory();
      const targetInd = ind === 'daily' ? 'bollywood' : ind;
      const chosenDiff = diff === 'hard' ? 'hard' : 'easy';
      const res = await apiFetch(
        `/api/film-link/pair?industry=${encodeURIComponent(targetInd)}&difficulty=${chosenDiff}&excludeMovies=${encodeURIComponent(hist.movies.join(','))}&excludePairs=${encodeURIComponent(hist.pairs.join(','))}`
      );
      if (res?.start?.id && res?.target?.id) {
        recordFilmLinkHistory(res);
        setDynamicPair({ start: res.start, target: res.target, par: Number(res.par || 2), industry: res.industry || targetInd, difficulty: res.difficulty || chosenDiff });
        return;
      }
    } catch {
      // Fast fallback to verified local bank
    } finally {
      setLoading(false);
    }
    setDynamicPair(null);
    setPairIdx((i) => pickRandomPairIdx(ind === 'daily' ? 'bollywood' : ind, i));
  }

  async function handleFilmLinkHint() {
    if (customPair || finished || flHintState.step >= 2) return;
    const nextStep = flHintState.step + 1;
    try {
      const res = await apiFetch('/api/film-link/hint', {
        method: 'POST',
        body: { startId: pair.start.id, targetId: pair.target.id, action: 'hint', step: nextStep }
      });
      setFlHintState({
        step: nextStep,
        role: res.role || 'Cast',
        name: res.name || null,
        penalty: Number(res.penalty || (nextStep === 1 ? 100 : 150))
      });
    } catch {
      setNote('Hint unavailable for this pair.');
    }
  }

  async function handleShowSolution() {
    if (customPair || finished) return;
    let sol = null;
    try {
      const res = await apiFetch('/api/film-link/hint', {
        method: 'POST',
        body: { startId: pair.start.id, targetId: pair.target.id, action: 'reveal' }
      });
      if (Array.isArray(res?.solutionPath)) sol = res.solutionPath;
    } catch {
      sol = null;
    }
    setRevealedSolution(sol || [`${pair.start.title}`, '→ (verified 2-hop link) →', `${pair.target.title}`]);
    if (!roundRecordedRef.current) {
      roundRecordedRef.current = true;
      recordLocalGameResult({ slug: 'film-link', won: false, score: 0 });
    }
    setFinished({ won: false, score: 0, hops });
  }
  const [path, setPath] = useState([{ type: 'movie', ...pair.start }]);
  const [phase, setPhase] = useState('pick_actor'); // pick_actor | pick_movie
  const [cast, setCast] = useState([]);
  const [directors, setDirectors] = useState([]);
  const [producers, setProducers] = useState([]);
  const [music, setMusic] = useState([]);
  const [activeCreditTab, setActiveCreditTab] = useState('cast');
  const [currentMovieInfo, setCurrentMovieInfo] = useState(null);
  const [credits, setCredits] = useState([]);
  const [startInfo, setStartInfo] = useState(null);
  const [targetInfo, setTargetInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState('');
  const [linkQuery, setLinkQuery] = useState('');
  const [timeLeft, setTimeLeft] = useState(180);
  const [finished, setFinished] = useState(null);
  const roundRecordedRef = useRef(false);

  const currentNode = path[path.length - 1];
  const hops = Math.floor((path.length - 1) / 2);

  useEffect(() => {
    if (!industryPicked) return undefined;
    setPath([{ type: 'movie', ...pair.start }]);
    setPhase('pick_actor');
    setCredits([]);
    setLinkQuery('');
    setTimeLeft(180);
    setFinished(null);
    roundRecordedRef.current = false;
    setStartInfo(null);
    setTargetInfo(null);
    setCurrentMovieInfo(null);
    loadMovieCast(pair.start.id, true, pair.start.title, pair.start.year);
    const matchesTitle = (m, expected) => {
      if (!m?.title || !expected) return true;
      const a = m.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      const b = expected.toLowerCase().replace(/[^a-z0-9]/g, '');
      return a.includes(b) || b.includes(a);
    };
    apiFetch(`/api/tmdb/search?type=credits&id=${pair.target.id}`)
      .then((d) => {
        if (d?.movie?.posterUrl && matchesTitle(d.movie, pair.target.title)) {
          setTargetInfo(d.movie);
        } else {
          return apiFetch(`/api/tmdb/search?type=movie&q=${encodeURIComponent(pair.target.title)}`).then((s) => {
            const list = s?.results || [];
            const m = list.find((x) => pair.target.year && x.year === pair.target.year) || list[0];
            if (m) setTargetInfo(m);
          });
        }
      })
      .catch(() => {
        apiFetch(`/api/tmdb/search?type=movie&q=${encodeURIComponent(pair.target.title)}`)
          .then((s) => { const m = s?.results?.[0]; if (m) setTargetInfo(m); })
          .catch(() => {});
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pairIdx, industry, industryPicked, customPair?.start?.id, customPair?.target?.id]);

  async function loadMovieCast(movieId, isStart = false, expectedTitle = '', expectedYear = '') {
    setLoading(true);
    setNote('');
    try {
      let data = await apiFetch(`/api/tmdb/search?type=credits&id=${movieId}`);
      if (expectedTitle && data?.movie?.title) {
        const a = data.movie.title.toLowerCase().replace(/[^a-z0-9]/g, '');
        const b = expectedTitle.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!a.includes(b) && !b.includes(a)) {
          const searchRes = await apiFetch(`/api/tmdb/search?type=movie&q=${encodeURIComponent(expectedTitle)}`);
          const list = searchRes?.results || [];
          const matched = list.find((x) => expectedYear && x.year === expectedYear) || list[0];
          if (matched?.id) {
            data = await apiFetch(`/api/tmdb/search?type=credits&id=${matched.id}`);
          }
        }
      }
      setCast(data.cast || []);
      setDirectors(data.directors || []);
      setProducers(data.producers || []);
      setMusic(data.music || []);
      setActiveCreditTab('cast');
      if (data?.movie) {
        setCurrentMovieInfo(data.movie);
        if (isStart) setStartInfo(data.movie);
      }
    } catch {
      setCast(FALLBACK_CAST[movieId] || []);
      setDirectors([]);
      setProducers([]);
      setMusic([]);
      setActiveCreditTab('cast');
      setNote('Using offline starter cast list.');
    } finally {
      setLoading(false);
    }
  }

  async function pickActor(actor) {
    if (finished || loading) return;
    setPath((prev) => [...prev, { type: 'person', id: actor.id, title: actor.name }]);
    setPhase('pick_movie');
    setLinkQuery('');
    setLoading(true);
    setNote('');
    try {
      const data = await apiFetch(`/api/tmdb/search?type=person_credits&id=${actor.id}`);
      setCredits(data.credits || []);
    } catch {
      setCredits(FALLBACK_CREDITS[actor.id] || []);
      setNote('Using offline starter filmography.');
    } finally {
      setLoading(false);
    }
  }

  async function pickMovie(movie) {
    if (finished || loading) return;
    const nextPath = [...path, { type: 'movie', id: movie.id, title: movie.title }];
    setPath(nextPath);
    setLinkQuery('');
    const nextHops = Math.floor((nextPath.length - 1) / 2);
    const reachedTarget =
      movie.id === pair.target.id ||
      String(movie.title || '').trim().toLowerCase() === pair.target.title.toLowerCase();

    if (reachedTarget) {
      let score = Math.max(300, 1400 - Math.max(0, nextHops - pair.par) * 200);
      try {
        const verified = await apiFetch('/api/film-link/verify', {
          method: 'POST',
          body: {
            path: nextPath.map((n) => ({ type: n.type, id: n.id, name: n.title })),
            targetMovieId: pair.target.id
          }
        });
        if (verified?.verified) score = verified.score;
      } catch {
        // Keep offline score if TMDB unavailable
      }
      score = Math.max(200, score - (flHintState.penalty || 0));
      if (!customPair && !roundRecordedRef.current) {
        roundRecordedRef.current = true;
        recordLocalGameResult({ slug: 'film-link', won: true, score });
      }
      setFinished({ won: true, score, hops: nextHops });
      if (typeof onComplete === 'function') onComplete({ won: true, score, hops: nextHops });
      return;
    }

    setPhase('pick_actor');
    loadMovieCast(movie.id);
  }

  useEffect(() => {
    if (!industryPicked || finished) return undefined;
    const id = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [industryPicked, finished]);

  useEffect(() => {
    if (!industryPicked || timeLeft > 0 || finished) return;
    if (!customPair && !roundRecordedRef.current) {
      roundRecordedRef.current = true;
      recordLocalGameResult({ slug: 'film-link', won: false, score: 0 });
    }
    setFinished({ won: false, score: 0, hops });
    if (typeof onComplete === 'function') onComplete({ won: false, score: 0, hops });
  }, [industryPicked, timeLeft, finished, customPair, hops, onComplete]);

  if (!industryPicked) {
    return (
      <div className="tp-lobby-wrap" style={{ gridTemplateColumns: '1fr' }}>
        <div className="tp-lobby-main">
          <div style={{ marginBottom: 14 }}>
            <h3 style={{ fontSize: '1.25rem', margin: '0 0 4px' }}>Choose Cinema Category</h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Select an industry to load two movies and start your 3:00 link timer.
            </p>
          </div>
          <div className="tp-lobby-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            {FILM_INDUSTRIES.map((ind, idx) => (
              <button
                key={ind.id}
                type="button"
                className={`tp-lobby-card ${idx % 2 === 0 ? 'is-bot' : 'is-online'}`}
                onClick={() => { setIndustry(ind.id); setIndustryPicked(true); loadDynamicOrDailyPair(ind.id); }}
              >
                <div>
                  <div className="tp-lobby-card-title">{ind.label}</div>
                  <div className="tp-lobby-card-sub">3:00 link challenge</div>
                </div>
                <div className="tp-lobby-card-right">
                  <Icon name="cat-movies" size={28} alt="" />
                  <span className="tp-lobby-play-tag">Play ›</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="panel game-stage">
      {!customPair && (
        <div className="pills" style={{ justifyContent: 'center', marginBottom: 14 }}>
          {FILM_INDUSTRIES.map((ind) => (
            <button
              key={ind.id}
              type="button"
              className={`pill${industry === ind.id ? ' active' : ''}`}
              style={{ minHeight: 34, padding: '0 12px', fontSize: '0.8rem' }}
              onClick={() => { setIndustry(ind.id); loadDynamicOrDailyPair(ind.id); }}
            >
              {ind.label}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 34, padding: '0 12px', fontSize: '0.8rem' }}
            onClick={() => loadDynamicOrDailyPair(industry === 'daily' ? 'bollywood' : industry, difficulty)}
          >
            ↻ New Pair
          </button>
        </div>
      )}

      {!customPair && industry !== 'daily' && (
        <div className="pills" style={{ justifyContent: 'center', marginBottom: 10 }}>
          {['easy', 'hard'].map((d) => (
            <button
              key={d}
              type="button"
              className={`pill${difficulty === d ? ' active' : ''}`}
              style={{ minHeight: 30, padding: '0 12px', fontSize: '0.76rem', textTransform: 'capitalize' }}
              onClick={() => { setDifficulty(d); loadDynamicOrDailyPair(industry, d); }}
            >
              {d}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, padding: '6px 12px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}>
        <span style={{ color: 'var(--lime)', fontWeight: 700, fontSize: '0.86rem' }}>Hops: {hops}</span>
        <span style={{ color: timeLeft <= 30 ? '#FF5C7A' : 'var(--cyan)', fontWeight: 700, fontSize: '0.84rem' }}>
          ⏱ {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
        </span>
        <span className="muted" style={{ fontSize: '0.8rem' }}>Par {pair.par}</span>
      </div>
      {!customPair && !finished && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={flHintState.step >= 2}
            style={{ minHeight: 32, fontSize: '0.78rem' }}
            onClick={handleFilmLinkHint}
          >
            💡 {flHintState.step === 0 ? 'Hint: Role (-100)' : flHintState.step === 1 ? 'Hint: Name (-150)' : 'Hint Used'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 32, fontSize: '0.78rem', borderColor: 'rgba(255, 92, 122, 0.45)', color: '#FF8FA3' }}
            onClick={handleShowSolution}
          >
            Show Solution (Forfeit)
          </button>
          {flHintState.role && (
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              Connector Role: <strong style={{ color: 'var(--cyan)' }}>{flHintState.role}</strong>
              {flHintState.name ? <> · Name: <strong style={{ color: 'var(--lime)' }}>{flHintState.name}</strong></> : null}
            </span>
          )}
        </div>
      )}
      {revealedSolution && (
        <div className="panel" style={{ background: 'var(--bg)', padding: 10, marginBottom: 12, borderColor: 'rgba(255, 92, 122, 0.4)', fontSize: '0.82rem' }}>
          <strong>Solution:</strong> {revealedSolution.join(' → ')}
        </div>
      )}
      <HintTokenButton
        slug="film-link"
        resetKey={pairIdx}
        disabled={Boolean(finished)}
        getClue={() => {
          if (currentNode.type === 'movie' && castList.length > 0) {
            return `Top billed star in ${currentNode.title}: ${castList[0].name}`;
          }
          if (currentNode.type === 'person' && creditList.length > 0) {
            return `Notable film with ${currentNode.title}: ${creditList[0].title}`;
          }
          return `Goal: connect ${pair.start.title} to ${pair.target.title} in ~${pair.par} hops`;
        }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginBottom: 16 }}>
        <div className="panel" style={{ padding: 10, background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 8 }}>
          <div className="badge">START</div>
          {startInfo?.posterUrl ? (
            <img src={startInfo.posterUrl} alt={pair.start.title} style={{ width: '100%', maxWidth: 110, aspectRatio: '2 / 3', borderRadius: 8, objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', maxWidth: 110, aspectRatio: '2 / 3', borderRadius: 8, background: 'linear-gradient(145deg, #1a1528, #0f172a)', border: '1px solid var(--border-strong)', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 8 }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{pair.start.title}</div>
              <div className="muted" style={{ fontSize: '0.72rem', marginTop: 4 }}>{startInfo?.year || pair.start.year}</div>
            </div>
          )}
        </div>
        <div className="panel" style={{ padding: 10, background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 8, borderColor: 'rgba(197, 243, 106, 0.35)' }}>
          <div className="badge badge-lime">TARGET</div>
          {targetInfo?.posterUrl ? (
            <img src={targetInfo.posterUrl} alt={pair.target.title} style={{ width: '100%', maxWidth: 110, aspectRatio: '2 / 3', borderRadius: 8, objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', maxWidth: 110, aspectRatio: '2 / 3', borderRadius: 8, background: 'linear-gradient(145deg, #182316, #0f172a)', border: '1px solid rgba(197, 243, 106, 0.3)', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 8 }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{pair.target.title}</div>
              <div className="muted" style={{ fontSize: '0.72rem', marginTop: 4 }}>{targetInfo?.year || pair.target.year}</div>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, padding: 10, borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', fontSize: '0.82rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {path.map((node, i) => (
            <span key={`${node.type}-${node.id}-${i}`} style={{ color: i === path.length - 1 ? 'var(--cyan)' : 'var(--text)' }}>
              {i > 0 ? ' → ' : ''}{node.title}
            </span>
          ))}
        </div>
        {path.length > 1 && !finished && !loading && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }}
            onClick={() => {
              const prevPath = path.slice(0, -1);
              const prevNode = prevPath[prevPath.length - 1];
              setPath(prevPath);
              setLinkQuery('');
              if (prevNode.type === 'movie') {
                setPhase('pick_actor');
                loadMovieCast(prevNode.id);
              } else {
                setPhase('pick_movie');
                setLoading(true);
                apiFetch(`/api/tmdb/search?type=person_credits&id=${prevNode.id}`)
                  .then((d) => setCredits(d.credits || []))
                  .catch(() => setCredits(FALLBACK_CREDITS[prevNode.id] || []))
                  .finally(() => setLoading(false));
              }
            }}
          >
            ← Step Back
          </button>
        )}
      </div>

      {!finished && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <div className="muted" style={{ fontSize: '0.86rem' }}>
              {phase === 'pick_actor'
                ? `Step ${hops + 1}: Pick a Cast, Director, Producer, or Music link from "${currentNode.title}"`
                : `Pick a film linked to ${currentNode.title} (goal: ${pair.target.title})`}
            </div>
            <input
              className="input"
              style={{ width: '100%', maxWidth: 240, minHeight: 36, fontSize: '0.84rem' }}
              value={linkQuery}
              onChange={(e) => setLinkQuery(e.target.value)}
              placeholder={phase === 'pick_actor' ? `Search ${currentNode.title} credits...` : `Search ${currentNode.title}'s films...`}
            />
          </div>
          {loading ? (
            <p className="muted">Fetching records from server...</p>
          ) : phase === 'pick_actor' ? (() => {
            const q = linkQuery.trim().toLowerCase();
            const visitedIds = new Set(path.filter((n) => n.type === 'person').map((n) => n.id));
            const creditTabs = [
              { key: 'cast', label: 'Cast', items: cast },
              { key: 'director', label: 'Director', items: directors },
              { key: 'producer', label: 'Producer', items: producers },
              { key: 'music', label: 'Music', items: music }
            ].filter((t) => t.items.length > 0);
            const currentTab = creditTabs.find((t) => t.key === activeCreditTab) || creditTabs[0] || null;
            const filteredItems = currentTab
              ? (q ? currentTab.items.filter((p) => String(p.name || '').toLowerCase().includes(q)) : currentTab.items)
              : [];
            return (
            <div>
              {currentMovieInfo && (
                <div className="panel" style={{ background: 'var(--bg)', padding: 12, marginBottom: 12, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  {currentMovieInfo.posterUrl && (
                    <img src={currentMovieInfo.posterUrl} alt={currentMovieInfo.title} style={{ width: 64, height: 96, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '1rem' }}>{currentMovieInfo.title} ({currentMovieInfo.year})</div>
                    {Array.isArray(currentMovieInfo.genres) && currentMovieInfo.genres.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }} aria-label="Movie genres">
                        {currentMovieInfo.genres.map((g) => (
                          <span
                            key={g}
                            className="badge"
                            style={{ fontSize: '0.7rem', padding: '2px 8px', background: 'rgba(51, 225, 255, 0.08)', border: '1px solid rgba(51, 225, 255, 0.25)', color: 'var(--cyan)', cursor: 'default' }}
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    )}
                    {currentMovieInfo.overview && <p className="muted" style={{ fontSize: '0.8rem', margin: '6px 0 0', lineHeight: 1.4 }}>{currentMovieInfo.overview}</p>}
                  </div>
                </div>
              )}
              {creditTabs.length > 0 && (
                <div role="tablist" aria-label="Movie credits" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {creditTabs.map((tab) => {
                    const active = currentTab?.key === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={`pill${active ? ' active' : ''}`}
                        style={{ minHeight: 34, padding: '0 12px', fontSize: '0.8rem' }}
                        onClick={() => setActiveCreditTab(tab.key)}
                      >
                        {tab.label} ({tab.items.length})
                      </button>
                    );
                  })}
                </div>
              )}
              {currentTab && (
                <div role="tabpanel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
                  {filteredItems.map((person) => {
                    const seen = visitedIds.has(person.id);
                    return (
                      <button key={`${currentTab.key}-${person.id}`} type="button" disabled={seen} className="btn btn-secondary btn-sm" style={seen ? { opacity: 0.45 } : undefined} onClick={() => pickActor({ id: person.id, name: person.name })}>
                        {person.name}{seen ? ' ✓' : ''}
                      </button>
                    );
                  })}
                  {filteredItems.length === 0 && (
                    <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                      No matching {currentTab.label.toLowerCase()} credit in this movie.
                    </p>
                  )}
                </div>
              )}
            </div>
            );
          })() : (() => {
            const q = linkQuery.trim().toLowerCase();
            const visitedMovieIds = new Set(path.filter((n) => n.type === 'movie').map((n) => n.id));
            const filteredCredits = q ? credits.filter((m) => String(m.title || '').toLowerCase().includes(q)) : credits;
            return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
              {filteredCredits.map((m) => {
                const seen = visitedMovieIds.has(m.id);
                return (
                  <button key={m.id} type="button" disabled={seen} className="panel" onClick={() => pickMovie(m)} style={{ padding: 8, textAlign: 'left', color: 'var(--text)', cursor: seen ? 'default' : 'pointer', opacity: seen ? 0.45 : 1, borderColor: m.id === pair.target.id ? 'var(--lime)' : undefined }}>
                    {m.posterUrl && <img src={m.posterUrl} alt={m.title} style={{ width: '100%', borderRadius: 8, aspectRatio: '2/3', objectFit: 'cover', marginBottom: 6 }} loading="lazy" />}
                    <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{m.title}{seen ? ' (Visited)' : ''}</div>
                    <div className="muted" style={{ fontSize: '0.74rem' }}>{m.year || '—'}{m.role ? ` · ${m.role}` : ''}</div>
                  </button>
                );
              })}
              {filteredCredits.length === 0 && <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>No matching film in {currentNode.title}&apos;s filmography.</p>}
            </div>
            );
          })()}
        </>
      )}

      {note && <p className="muted" style={{ fontSize: '0.8rem', marginTop: 10 }}>{note}</p>}
      {finished && (
        <>
          <div data-snapshot-board="filmlink" style={{ display: 'none' }}>
            {path.map((n, i) => (
              <span key={i} data-cell-val={`${n.type}:${n.title}`} />
            ))}
          </div>
          <GameResultBanner
            won={finished.won}
            score={finished.score}
            answer={`${path.map((n) => (n.type === 'person' ? `⭐ ${n.title}` : `🎬 ${n.title}`)).join(' → ')} (${finished.hops} ${finished.hops === 1 ? 'move' : 'moves'})`}
            gameTitle="FILM LINK"
            shareText={`TRENDPLAY · Film Link\n🔗 ${path.map((n) => n.title).join(' → ')}\n🏆 ${finished.hops} ${finished.hops === 1 ? 'hop' : 'hops'} · Score: ${finished.score}`}
            onRestart={() => setPairIdx((i) => pickRandomPairIdx(industry, i))}
          />
        </>
      )}
    </div>
  );
}

const DIALOGUES = [
  { quote: '“Mogambo khush hua.”', answer: 'Mr. India', clue: '1987 sci-fi classic starring Anil Kapoor.', options: ['Mr. India', 'Sholay', 'Deewaar', 'Don'] },
  { quote: '“Why so serious?”', answer: 'The Dark Knight', clue: '2008 Gotham crime epic.', options: ['Joker', 'The Dark Knight', 'Batman Begins', 'Se7en'] },
  { quote: '“Picture abhi baaki hai mere dost.”', answer: 'Om Shanti Om', clue: '2007 Bollywood reincarnation drama.', options: ['Kal Ho Naa Ho', 'Om Shanti Om', 'Dil Chahta Hai', 'Swades'] }
];

export function DialogueGuessGame() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * DIALOGUES.length));
  const localItem = DIALOGUES[idx % DIALOGUES.length];
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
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
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer, restored: true });
      }
    }).finally(() => { if (mounted) setDailyReady(true); });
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

    const nextTries = tries + 1;
    setTries(nextTries);
    if (choice === localItem.answer) {
      const score = Math.max(300, 1000 - (nextTries - 1) * 250 - (clueShown ? 150 : 0));
      recordLocalGameResult({ slug: 'dialogue-guess', won: true, score });
      setFinished({ won: true, score, answer: localItem.answer });
    } else if (nextTries >= MAX_MOVIE_TRIES) {
      recordLocalGameResult({ slug: 'dialogue-guess', won: false, score: 0 });
      setFinished({ won: false, score: 0, answer: localItem.answer });
    } else {
      setClueShown(true);
      setFeedback(`Try again (${MAX_MOVIE_TRIES - nextTries} left).`);
    }
  }

  if (!dailyReady) {
    return (
      <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: '56px 20px' }}>
        Preparing puzzle…
      </div>
    );
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-lime">{isLive ? 'Daily Challenge' : 'Practice Mode'}</span>
          <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }} onClick={() => { setIdx((i) => i + 1); setTries(0); setClueShown(false); setFeedback(''); setFinished(null); }}>
            {isLive ? 'Practice Fresh' : 'Next Dialogue'}
          </button>
        </div>
      </div>
      <blockquote style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '1.5rem', margin: '12px 0 18px', color: 'var(--lime)' }}>
        {quote}
      </blockquote>
      <HintTokenButton
        slug="dialogue-guess"
        resetKey={idx}
        disabled={Boolean(finished)}
        getClue={async (step = 1) => {
          if (isLive) {
            const serverClue = await fetchDailyHint('dialogue-guess', step, []);
            if (serverClue) return serverClue;
          }
          if (step === 1 && clue) return clue;
          const wrong = options.filter((o) => o !== localItem.answer);
          return wrong.length ? `Not "${wrong[0]}"${wrong[1] ? ` or "${wrong[1]}"` : ''}` : 'Focus on the iconic quote!';
        }}
      />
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
          initialModalOpen={!finished.restored}
          onRestart={() => { setIdx((i) => i + 1); setTries(0); setClueShown(false); setFeedback(''); setFinished(null); }}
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
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * SONGS.length));
  const localItem = SONGS[idx % SONGS.length];
  const [liveDaily, setLiveDaily] = useState(null);
  const [dailyReady, setDailyReady] = useState(false);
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
        if (res.session.completed) setFinished({ won: res.session.won, score: res.session.score || 0, answer: res.session.answer, restored: true });
      }
    }).finally(() => { if (mounted) setDailyReady(true); });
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

    const nextTries = tries + 1;
    setTries(nextTries);
    if (choice === localItem.answer) {
      const score = Math.max(300, 1000 - (nextTries - 1) * 250 - (extra ? 150 : 0));
      recordLocalGameResult({ slug: 'song-guess', won: true, score });
      setFinished({ won: true, score, answer: localItem.answer });
    } else if (nextTries >= MAX_MOVIE_TRIES) {
      recordLocalGameResult({ slug: 'song-guess', won: false, score: 0 });
      setFinished({ won: false, score: 0, answer: localItem.answer });
    } else {
      setExtra(true);
      setFeedback(`Try again (${MAX_MOVIE_TRIES - nextTries} left).`);
    }
  }

  if (!dailyReady) {
    return (
      <div className="panel game-stage" style={{ textAlign: 'center', color: 'var(--muted)', padding: '56px 20px' }}>
        Preparing puzzle…
      </div>
    );
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-lime">{isLive ? 'Daily Challenge' : 'Practice Mode'}</span>
          <button type="button" className="btn btn-secondary btn-sm" style={{ minHeight: 28, padding: '2px 10px', fontSize: '0.75rem' }} onClick={() => { setIdx((i) => i + 1); setTries(0); setExtra(false); setFeedback(''); setFinished(null); }}>
            {isLive ? 'Practice Fresh' : 'Next Song'}
          </button>
        </div>
      </div>
      <p style={{ fontSize: '1.25rem', fontStyle: 'italic', marginBottom: 10 }}>{lines[0]}</p>
      <HintTokenButton
        slug="song-guess"
        resetKey={idx}
        disabled={Boolean(finished)}
        getClue={async (step = 1) => {
          if (isLive) {
            const serverClue = await fetchDailyHint('song-guess', step, []);
            if (serverClue) return serverClue;
          }
          if (step === 1 && lines[1]) return lines[1];
          const wrong = options.filter((o) => o !== localItem.answer);
          return wrong.length ? `Eliminated: not "${wrong[0]}"${wrong[1] ? ` or "${wrong[1]}"` : ''}` : 'Listen to the lyrics!';
        }}
      />
      {extra && lines[1] ? (
        <p className="muted" style={{ marginBottom: 16 }}>{lines[1]}</p>
      ) : lines[1] ? (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setExtra(true)} style={{ marginBottom: 16 }}>
          Reveal Era &amp; Mood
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
          initialModalOpen={!finished.restored}
          onRestart={() => { setIdx((i) => i + 1); setTries(0); setExtra(false); setFeedback(''); setFinished(null); }}
        />
      )}
    </div>
  );
}

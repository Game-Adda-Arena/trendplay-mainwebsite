'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import { playSound } from '@/lib/sound';
import GameResultBanner from './GameResultBanner';
import HintTokenButton from './HintTokenButton';

/* ============================================================================
 * 1. UNDERCOVER / IMPOSTER (Pass & Play 3-6 Players)
 * ========================================================================== */
const IMPOSTER_PAIRS = [
  { crew: 'Chai', imposter: 'Coffee', hint: 'Morning drink' },
  { crew: 'Goa', imposter: 'Manali', hint: 'Indian vacation spot' },
  { crew: 'Virat Kohli', imposter: 'MS Dhoni', hint: 'Indian cricket legend' },
  { crew: 'Samosa', imposter: 'Kachori', hint: 'Crispy street snack' },
  { crew: 'Metro', imposter: 'Local Train', hint: 'City commute' },
  { crew: 'Shah Rukh Khan', imposter: 'Salman Khan', hint: 'Bollywood superstar' },
  { crew: 'Biryani', imposter: 'Pulao', hint: 'Spiced rice dish' },
  { crew: 'Instagram', imposter: 'YouTube', hint: 'Reels & video app' },
  { crew: 'Diwali', imposter: 'Holi', hint: 'Major Indian festival' },
  { crew: 'Cricket', imposter: 'Football', hint: 'World-famous sport' }
];

export function UndercoverImposterGame() {
  const [playerCount, setPlayerCount] = useState(4);
  const [phase, setPhase] = useState('setup'); // setup | reveal | discuss | result
  const [pair, setPair] = useState(() => IMPOSTER_PAIRS[0]);
  const [imposterIdx, setImposterIdx] = useState(0);
  const [revealIdx, setRevealIdx] = useState(0);
  const [wordVisible, setWordVisible] = useState(false);
  const [votedIdx, setVotedIdx] = useState(null);
  const [finished, setFinished] = useState(null);

  function startMatch(count = playerCount) {
    const pick = IMPOSTER_PAIRS[Math.floor(Math.random() * IMPOSTER_PAIRS.length)];
    const imp = Math.floor(Math.random() * count);
    setPlayerCount(count);
    setPair(pick);
    setImposterIdx(imp);
    setRevealIdx(0);
    setWordVisible(false);
    setVotedIdx(null);
    setFinished(null);
    setPhase('reveal');
    playSound('tap');
  }

  function nextReveal() {
    playSound('tap');
    setWordVisible(false);
    if (revealIdx + 1 >= playerCount) {
      setPhase('discuss');
    } else {
      setRevealIdx((i) => i + 1);
    }
  }

  function castVote(idx) {
    setVotedIdx(idx);
    const caught = idx === imposterIdx;
    playSound(caught ? 'correct' : 'wrong');
    const score = caught ? 950 : 250;
    recordLocalGameResult({ slug: 'undercover-imposter', won: caught, score });
    setFinished({
      won: caught,
      score,
      answer: caught
        ? `Caught Player ${imposterIdx + 1}! (Crew: ${pair.crew} · Imposter: ${pair.imposter})`
        : `Imposter Escaped! Player ${imposterIdx + 1} had "${pair.imposter}"`
    });
    setPhase('result');
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        <span className="badge badge-lime">Pass &amp; Play Party</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {[3, 4, 5, 6].map((cnt) => (
            <button
              key={cnt}
              type="button"
              className={`pill${playerCount === cnt ? ' active' : ''}`}
              style={{ minHeight: 34, padding: '0 10px', fontSize: '0.76rem' }}
              onClick={() => startMatch(cnt)}
            >
              {cnt}P
            </button>
          ))}
        </div>
      </div>

      {phase === 'setup' && (
        <div style={{ padding: '22px 12px' }}>
          <h2 style={{ margin: '0 0 8px' }}>Undercover / Imposter</h2>
          <p className="muted" style={{ maxWidth: 440, margin: '0 auto 18px', fontSize: '0.9rem', lineHeight: 1.6 }}>
            Pass one phone around! Every crew member sees the secret word — except <strong>1 Imposter</strong> who gets a
            slightly different word. Give 1-word clues and vote out the Imposter!
          </p>
          <button type="button" className="btn btn-primary" onClick={() => startMatch(playerCount)}>
            Start {playerCount}-Player Match →
          </button>
        </div>
      )}

      {phase === 'reveal' && (
        <div style={{ padding: '20px 14px', borderRadius: 16, background: 'var(--bg)', border: '1px solid var(--border-strong)', maxWidth: 420, margin: '0 auto' }}>
          <div className="muted" style={{ fontSize: '0.82rem', marginBottom: 6 }}>
            Pass phone to <strong>Player {revealIdx + 1}</strong> of {playerCount}
          </div>
          {!wordVisible ? (
            <button type="button" className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => setWordVisible(true)}>
              Tap to Reveal Secret Word
            </button>
          ) : (
            <div>
              <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#00E5FF', margin: '12px 0 6px' }}>
                {revealIdx === imposterIdx ? pair.imposter : pair.crew}
              </div>
              <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 14 }}>Topic Hint: {pair.hint}</div>
              <button type="button" className="btn btn-secondary" onClick={nextReveal}>
                Hide &amp; Pass to Next Player →
              </button>
            </div>
          )}
        </div>
      )}

      {phase === 'discuss' && (
        <div style={{ maxWidth: 460, margin: '0 auto' }}>
          <h3 style={{ margin: '0 0 6px', color: 'var(--amber)' }}>Clue &amp; Vote Round</h3>
          <p className="muted" style={{ fontSize: '0.86rem', marginBottom: 14 }}>
            Each player says one clue about their word. Who sounds suspicious? Tap to vote them out!
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10 }}>
            {Array.from({ length: playerCount }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: 54, fontWeight: 800 }}
                onClick={() => castVote(idx)}
              >
                Vote Player {idx + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'result' && finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          gameTitle="UNDERCOVER / IMPOSTER"
          shareText={`TRENDPLAY · Undercover Imposter (${playerCount}P)\n🕵️ ${finished.answer}`}
          onRestart={() => startMatch(playerCount)}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 2. NAME, PLACE, ANIMAL, THING (30-Sec Letter Race)
 * ========================================================================== */
const RACE_LETTERS = ['A', 'B', 'C', 'D', 'G', 'K', 'M', 'P', 'R', 'S', 'T'];
const BOT_BANK = {
  A: { name: 'Aarav', place: 'Agra', animal: 'Antelope', thing: 'Apple' },
  B: { name: 'Bhavna', place: 'Bengaluru', animal: 'Bear', thing: 'Bottle' },
  C: { name: 'Chetan', place: 'Chennai', animal: 'Cheetah', thing: 'Camera' },
  D: { name: 'Divya', place: 'Delhi', animal: 'Dolphin', thing: 'Drum' },
  G: { name: 'Gaurav', place: 'Goa', animal: 'Giraffe', thing: 'Guitar' },
  K: { name: 'Kabir', place: 'Kolkata', animal: 'Kangaroo', thing: 'Kite' },
  M: { name: 'Meera', place: 'Mumbai', animal: 'Monkey', thing: 'Mirror' },
  P: { name: 'Priya', place: 'Pune', animal: 'Peacock', thing: 'Pencil' },
  R: { name: 'Rohan', place: 'Rajasthan', animal: 'Rabbit', thing: 'Ring' },
  S: { name: 'Sanya', place: 'Shimla', animal: 'Shark', thing: 'Spoon' },
  T: { name: 'Tarun', place: 'Tirupati', animal: 'Tiger', thing: 'Table' }
};

export function NamePlaceAnimalThingGame() {
  const [letter, setLetter] = useState('S');
  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [answers, setAnswers] = useState({ name: '', place: '', animal: '', thing: '' });
  const [finished, setFinished] = useState(null);

  const evaluateRound = useCallback((currAnswers, currLetter) => {
    const bot = BOT_BANK[currLetter] || BOT_BANK.S;
    let pts = 0;
    const breakdown = [];
    for (const key of ['name', 'place', 'animal', 'thing']) {
      const val = (currAnswers[key] || '').trim();
      if (val.length >= 2 && val[0].toUpperCase() === currLetter) {
        const sameAsBot = val.toLowerCase() === bot[key].toLowerCase();
        const add = sameAsBot ? 100 : 250;
        pts += add;
        breakdown.push(`${key}: ${val} (+${add})`);
      } else {
        breakdown.push(`${key}: — (+0)`);
      }
    }
    const won = pts >= 500;
    playSound(won ? 'correct' : 'wrong');
    recordLocalGameResult({ slug: 'name-place-animal-thing', won, score: pts });
    setFinished({ won, score: pts, answer: `Letter "${currLetter}" · ${breakdown.join(' | ')}` });
  }, []);

  useEffect(() => {
    if (!started || finished) return undefined;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          evaluateRound(answers, letter);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [started, finished, answers, letter, evaluateRound]);

  function startRace() {
    const pick = RACE_LETTERS[Math.floor(Math.random() * RACE_LETTERS.length)];
    setLetter(pick);
    setAnswers({ name: '', place: '', animal: '', thing: '' });
    setTimeLeft(30);
    setFinished(null);
    setStarted(true);
    playSound('tap');
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <span className="badge badge-lime">30-Sec Desi Classic</span>
        <span style={{ fontWeight: 800, color: timeLeft <= 8 ? '#FF5C7A' : 'var(--cyan)' }}>⏱ {timeLeft}s</span>
      </div>

      {!started ? (
        <div style={{ padding: '22px 12px' }}>
          <h2 style={{ margin: '0 0 8px' }}>Name, Place, Animal, Thing</h2>
          <p className="muted" style={{ maxWidth: 440, margin: '0 auto 18px', fontSize: '0.9rem', lineHeight: 1.6 }}>
            Get a random letter and race the 30-second clock! Fill all 4 categories starting with that letter before the Bot.
          </p>
          <button type="button" className="btn btn-primary" onClick={startRace}>
            Spin Letter &amp; Start →
          </button>
        </div>
      ) : !finished ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            evaluateRound(answers, letter);
          }}
          style={{ maxWidth: 440, margin: '0 auto', textAlign: 'left' }}
        >
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <span className="muted" style={{ fontSize: '0.8rem', textTransform: 'uppercase' }}>Your Letter</span>
            <div style={{ fontSize: '2.6rem', fontWeight: 900, color: '#FF2EA6', lineHeight: 1.1 }}>{letter}</div>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {[
              { key: 'name', label: 'Name', ph: `${letter}arav...` },
              { key: 'place', label: 'Place', ph: `${letter}himla...` },
              { key: 'animal', label: 'Animal', ph: `${letter}hark...` },
              { key: 'thing', label: 'Thing', ph: `${letter}poon...` }
            ].map((f) => (
              <label key={f.key} style={{ display: 'grid', gap: 4 }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--cyan)' }}>{f.label}</span>
                <input
                  type="text"
                  className="input"
                  placeholder={f.ph}
                  value={answers[f.key]}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [f.key]: e.target.value }))}
                />
              </label>
            ))}
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 14 }}>
            Lock Answers!
          </button>
        </form>
      ) : (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          gameTitle="NAME PLACE ANIMAL THING"
          shareText={`TRENDPLAY · Name Place Animal Thing (${letter})\n📝 Score: ${finished.score}`}
          onRestart={startRace}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 3. BOLLYWOOD & CRICKET TRIVIA (Rapid-Fire Desi Quiz)
 * ========================================================================== */
const DESI_TRIVIA = [
  { q: 'Which IPL team won the inaugural 2008 season?', opts: ['Chennai Super Kings', 'Rajasthan Royals', 'Mumbai Indians', 'Kolkata Knight Riders'], a: 1 },
  { q: 'In "3 Idiots", what was Rancho’s real name?', opts: ['Ranchhoddas Chanchad', 'Phunsukh Wangdu', 'Chatur Ramalingam', 'Raju Rastogi'], a: 1 },
  { q: 'Who hit 6 sixes in an over off Stuart Broad in the 2007 T20 World Cup?', opts: ['MS Dhoni', 'Yuvraj Singh', 'Virender Sehwag', 'Rohit Sharma'], a: 1 },
  { q: 'Which movie features the dialogue "Mogambo khush hua"?', opts: ['Sholay', 'Mr. India', 'Deewar', 'Don'], a: 1 },
  { q: 'Who holds the record for the most centuries in ODI cricket?', opts: ['Sachin Tendulkar', 'Virat Kohli', 'Ricky Ponting', 'Rohit Sharma'], a: 1 },
  { q: 'In "Zindagi Na Milegi Dobara", which country do the friends road-trip across?', opts: ['Italy', 'Spain', 'France', 'Greece'], a: 1 },
  { q: 'Which Indian bowler took 10 wickets in a single Test innings vs Pakistan (1999)?', opts: ['Harbhajan Singh', 'Anil Kumble', 'Zaheer Khan', 'Kapil Dev'], a: 1 },
  { q: 'Which 2022 Indian film won the Oscar for Best Original Song ("Naatu Naatu")?', opts: ['KGF 2', 'RRR', 'Pushpa', 'Bahubali 2'], a: 1 }
];

export function BollywoodCricketTriviaGame() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * DESI_TRIVIA.length));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [picked, setPicked] = useState(null);
  const [finished, setFinished] = useState(null);

  const current = DESI_TRIVIA[idx];

  function choose(optIdx) {
    if (picked !== null || finished) return;
    setPicked(optIdx);
    const correct = optIdx === current.a;
    playSound(correct ? 'correct' : 'wrong');
    const nextStreak = correct ? streak + 1 : 0;
    const nextScore = correct ? score + 150 + nextStreak * 25 : score;
    setStreak(nextStreak);
    setScore(nextScore);

    setTimeout(() => {
      if (idx + 1 >= DESI_TRIVIA.length) {
        const won = nextScore >= 750;
        recordLocalGameResult({ slug: 'bollywood-cricket-trivia', won, score: nextScore });
        setFinished({ won, score: nextScore, answer: `Final Trivia Score: ${nextScore}` });
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 850);
  }

  function restart() {
    setIdx(0);
    setScore(0);
    setStreak(0);
    setPicked(null);
    setFinished(null);
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <span className="badge badge-lime">Q {idx + 1} / {DESI_TRIVIA.length}</span>
        <span style={{ fontWeight: 800, color: 'var(--amber)' }}>Score: {score} · 🔥 {streak}</span>
      </div>

      {!finished ? (
        <div style={{ maxWidth: 480, margin: '0 auto' }}>
          <HintTokenButton
            slug="bollywood-cricket-trivia"
            resetKey={idx}
            disabled={picked !== null}
            getClue={() => {
              const wrongOpts = current.opts.filter((_, i) => i !== current.a);
              return `50-50: Not "${wrongOpts[0]}" or "${wrongOpts[1]}"`;
            }}
          />
          <h3 style={{ margin: '0 0 16px', lineHeight: 1.45 }}>{current.q}</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {current.opts.map((opt, i) => {
              const isRight = i === current.a;
              const isChosen = picked === i;
              let bg = 'var(--bg)';
              let border = 'var(--border-strong)';
              if (picked !== null) {
                if (isRight) { bg = 'rgba(163, 230, 53, 0.18)'; border = '#A3E635'; }
                else if (isChosen) { bg = 'rgba(255, 46, 166, 0.18)'; border = '#FF2EA6'; }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => choose(i)}
                  style={{
                    padding: '13px 16px',
                    borderRadius: 12,
                    border: `1.5px solid ${border}`,
                    background: bg,
                    color: '#FFFFFF',
                    fontWeight: 700,
                    textAlign: 'left',
                    cursor: picked !== null ? 'default' : 'pointer'
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={finished.answer}
          gameTitle="BOLLYWOOD & CRICKET TRIVIA"
          shareText={`TRENDPLAY · Bollywood & Cricket Trivia\n🎬🏏 Score: ${finished.score}`}
          onRestart={restart}
        />
      )}
    </div>
  );
}

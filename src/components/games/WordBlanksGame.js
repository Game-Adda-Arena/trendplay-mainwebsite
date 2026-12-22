'use client';

import { useState, useEffect, useCallback } from 'react';
import { recordLocalGameResult } from '@/lib/storage';
import GameResultBanner from './GameResultBanner';
import HintTokenButton from './HintTokenButton';

const WORD_BLANKS_BANK = [
  { word: 'CAKE', hint: 'Sweet baked dessert' },
  { word: 'TIGER', hint: 'Striped big cat' },
  { word: 'MANGO', hint: 'King of summer fruits' },
  { word: 'PLANET', hint: 'Orbits a star' },
  { word: 'GUITAR', hint: 'Six-stringed instrument' },
  { word: 'CRICKET', hint: 'Bat and ball stadium sport' },
  { word: 'DIWALI', hint: 'Festival of lights' },
  { word: 'ROCKET', hint: 'Launches into space' },
  { word: 'COFFEE', hint: 'Morning roasted brew' },
  { word: 'JUNGLE', hint: 'Dense tropical forest' },
  { word: 'BRIDGE', hint: 'Crosses over water' },
  { word: 'CINEMA', hint: 'Big screen movie hall' },
  { word: 'PUZZLE', hint: 'Brain teaser challenge' },
  { word: 'MONSOON', hint: 'Seasonal heavy rains' },
  { word: 'DIAMOND', hint: 'Hardest natural gemstone' },
  { word: 'RAINBOW', hint: 'Seven colors after rain' },
  { word: 'SHADOW', hint: 'Follows you in sunlight' },
  { word: 'TROPHY', hint: 'Award for champions' },
  { word: 'MIRROR', hint: 'Shows your reflection' },
  { word: 'LANTERN', hint: 'Portable glowing lamp' },
  { word: 'SUMMIT', hint: 'Highest mountain peak' },
  { word: 'BREEZE', hint: 'Gentle cool wind' },
  { word: 'ANCHOR', hint: 'Holds a ship steady' },
  { word: 'COMPASS', hint: 'Points toward north' },
  { word: 'SACHIN', hint: 'Master Blaster of Indian cricket' },
  { word: 'KOHLI', hint: 'Chase master of Indian cricket' },
  { word: 'DHONI', hint: 'Captain Cool & finisher' },
  { word: 'SHOLAY', hint: 'Iconic 1975 Bollywood classic' },
  { word: 'BIRYANI', hint: 'Fragrant layered spiced rice' },
  { word: 'SAMOSA', hint: 'Crispy triangular chai snack' },
  { word: 'MASALA', hint: 'Blend of aromatic Indian spices' },
  { word: 'GARBA', hint: 'Navratri folk dance of Gujarat' },
  { word: 'MUMBAI', hint: 'City of dreams and Bollywood' },
  { word: 'JAIPUR', hint: 'The Pink City of Rajasthan' },
  { word: 'WICKET', hint: 'Three stumps in cricket' },
  { word: 'YORKER', hint: 'Deadly toe-crushing cricket delivery' },
  { word: 'GOOGLY', hint: 'Deceptive wrist-spin delivery' },
  { word: 'LAGAAN', hint: 'Oscar-nominated cricket movie' },
  { word: 'DANGAL', hint: 'Wrestling blockbuster movie' },
  { word: 'JALEBI', hint: 'Crispy golden syrup-soaked sweet' },
  { word: 'PANEER', hint: 'Fresh Indian cottage cheese' },
  { word: 'PAKORA', hint: 'Monsoon crispy fritter' },
  { word: 'BHANGRA', hint: 'Energetic Punjabi folk dance' },
  { word: 'TABLA', hint: 'Classic pair of Indian hand drums' },
  { word: 'SITAR', hint: 'Plucked classical string instrument' },
  { word: 'GANGA', hint: 'Sacred river of India' },
  { word: 'SHIMLA', hint: 'Famous Himalayan hill station' },
  { word: 'MANALI', hint: 'Snowy Himachal valley town' },
  { word: 'KACHORI', hint: 'Spicy stuffed fried snack' },
  { word: 'PARATHA', hint: 'Flaky stuffed Indian flatbread' },
  { word: 'LADAKH', hint: 'High-altitude Himalayan desert' },
  { word: 'RANGOLI', hint: 'Colorful festive floor art' },
  { word: 'HOLI', hint: 'Festival of vibrant colors' },
  { word: 'CHAI', hint: 'India’s favorite spiced tea' }
];

const MAX_LIVES = 6;

function pickRandomEntry(excludeWord = '') {
  const pool = WORD_BLANKS_BANK.filter((item) => item.word !== excludeWord);
  return pool[Math.floor(Math.random() * pool.length)] || WORD_BLANKS_BANK[0];
}

export function WordBlanksGame() {
  const [mode, setMode] = useState('solo'); // 'solo' | 'bot'
  const [botWordInput, setBotWordInput] = useState('');
  const [botLockedWord, setBotLockedWord] = useState('');
  const [entry, setEntry] = useState(() => pickRandomEntry());
  const [guessed, setGuessed] = useState([]);
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(null);

  const word = mode === 'bot' ? botLockedWord : entry.word;
  const wrongGuesses = guessed.filter((ch) => !word.includes(ch));
  const livesLeft = Math.max(0, MAX_LIVES - wrongGuesses.length);
  const allRevealed = word.split('').every((ch) => guessed.includes(ch));

  const guessLetter = useCallback(
    (letter) => {
      if (finished) return;
      const ch = letter.toUpperCase();
      if (!/^[A-Z]$/.test(ch) || guessed.includes(ch)) return;
      const next = [...guessed, ch];
      setGuessed(next);

      const nextWrong = next.filter((c) => !word.includes(c)).length;
      const nextSolved = word.split('').every((c) => next.includes(c));
      if (nextSolved) {
        const score = Math.max(300, 1200 - nextWrong * 150);
        recordLocalGameResult({ slug: 'word-blanks', won: true, score });
        setFinished({ won: true, score, answer: word });
      } else if (nextWrong >= MAX_LIVES) {
        recordLocalGameResult({ slug: 'word-blanks', won: false, score: 0 });
        setFinished({ won: false, score: 0, answer: word });
      }
    },
    [finished, guessed, word]
  );

  useEffect(() => {
    if (finished || mode !== 'solo') return undefined;
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        guessLetter(e.key);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, mode, guessLetter]);

  useEffect(() => {
    if (mode !== 'bot' || !botLockedWord || finished) return undefined;
    const freqOrder = 'ETAOINSRHDLUCMFYWGPBVKXQJZ'.split('');
    const nextChar = freqOrder.find((ch) => !guessed.includes(ch));
    if (!nextChar) return undefined;
    const id = setTimeout(() => {
      guessLetter(nextChar);
    }, 900);
    return () => clearTimeout(id);
  }, [mode, botLockedWord, finished, guessed, guessLetter]);

  function reset() {
    setEntry((prev) => pickRandomEntry(prev.word));
    setBotLockedWord('');
    setBotWordInput('');
    setGuessed([]);
    setShowHint(false);
    setFinished(null);
  }

  return (
    <div className="panel game-stage" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'solo' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setMode('solo'); reset(); }}
          >
            Solo
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'bot' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setMode('bot'); reset(); }}
          >
            vs Bot (Set Word)
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: livesLeft <= 2 ? '#FF5C7A' : 'var(--cyan)' }}>
            Lives: {livesLeft} / {MAX_LIVES}
          </span>
          {mode === 'solo' && !showHint && !finished && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowHint(true)}>
              Show Hint
            </button>
          )}
        </div>
      </div>

      {mode === 'solo' && (
        <HintTokenButton
          slug="word-blanks"
          resetKey={entry.word}
          disabled={Boolean(finished)}
          getClue={() => {
            const unguessed = activeWord.split('').filter((ch) => !guessed.includes(ch));
            return unguessed.length ? `Word contains letter "${unguessed[0]}"` : 'All letters already guessed!';
          }}
        />
      )}

      {mode === 'bot' && !botLockedWord && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (/^[A-Z]{3,10}$/.test(botWordInput)) {
              setBotLockedWord(botWordInput);
              setGuessed([]);
              setFinished(null);
            }
          }}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap', maxWidth: 420, margin: '12px auto 20px' }}
        >
          <input
            className="input"
            maxLength={10}
            value={botWordInput}
            onChange={(e) => setBotWordInput(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
            placeholder="Set 3–10 letter word for Bot (e.g. APPLE)"
            style={{ flex: 1, minWidth: 200, textAlign: 'center', letterSpacing: '0.16em', fontWeight: 700 }}
          />
          <button type="submit" className="btn btn-primary" disabled={botWordInput.length < 3}>
            Challenge Bot
          </button>
        </form>
      )}

      {mode === 'bot' && botLockedWord && !finished && (
        <p className="muted" style={{ fontSize: '0.85rem', marginBottom: 10 }}>
          Bot is guessing your {botLockedWord.length}-letter word...
        </p>
      )}

      {showHint && (
        <p style={{ color: 'var(--amber)', fontSize: '0.88rem', marginBottom: 14 }}>
          Hint: {entry.hint} ({word.length} letters)
        </p>
      )}

      <div className="tile-row" style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 8, margin: '18px 0 22px' }}>
        {word.split('').map((ch, idx) => {
          const revealed = guessed.includes(ch) || Boolean(finished);
          const missedReveal = !guessed.includes(ch) && Boolean(finished);
          return (
            <div
              key={idx}
              className={`tile ${revealed ? (missedReveal ? 'tile-absent' : 'tile-correct') : ''}`}
              style={{
                width: 46,
                height: 54,
                fontSize: '1.35rem',
                borderBottom: revealed ? undefined : '3px solid var(--cyan)'
              }}
            >
              {revealed ? ch : '_'}
            </div>
          );
        })}
      </div>

      {wrongGuesses.length > 0 && (
        <p className="muted" style={{ fontSize: '0.82rem', marginBottom: 14 }}>
          Wrong letters:{' '}
          <strong style={{ color: '#FF5C7A', letterSpacing: '0.12em' }}>{wrongGuesses.join(' · ')}</strong>
        </p>
      )}

      {!finished && mode === 'solo' && (
        <div className="qwerty-board">
          {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row) => (
            <div key={row} className="qwerty-row">
              {row.split('').map((ch) => {
                const used = guessed.includes(ch);
                const isHit = used && word.includes(ch);
                const isMiss = used && !word.includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    disabled={used}
                    className={`qwerty-key ${isHit ? 'qwerty-key-correct' : isMiss ? 'qwerty-key-absent' : ''}`}
                    style={isMiss ? { opacity: 0.14 } : undefined}
                    onClick={() => guessLetter(ch)}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {finished && (
        <GameResultBanner
          won={finished.won}
          score={finished.score}
          answer={allRevealed ? finished.answer : `${finished.answer} (Out of lives)`}
          onRestart={reset}
        />
      )}
    </div>
  );
}

import React from 'react';

const VISUAL_EXAMPLES = {
  'shabd-guess': {
    start: 'Type any 5-letter word',
    mid: [
      { ch: 'S', cls: 'tile-correct' },
      { ch: 'H', cls: 'tile-absent' },
      { ch: 'A', cls: 'tile-present' },
      { ch: 'B', cls: 'tile-absent' },
      { ch: 'D', cls: 'tile-correct' }
    ],
    midCaption: 'Green/Magenta = right spot · Amber = in word, wrong spot',
    end: 'Crack the secret word in ≤ 5 tries!'
  },
  'lock-code': {
    start: 'Tap any 4 digits (0–9)',
    mid: [
      { ch: '1', cls: 'tile-absent' },
      { ch: '6', cls: 'tile-correct' },
      { ch: '5', cls: 'tile-correct' },
      { ch: '8', cls: 'tile-correct' }
    ],
    midCaption: 'Green = exact digit & spot · Grey = wrong',
    end: 'Unlock all 4 green slots!'
  },
  'word-blanks': {
    start: 'See blanks: _ _ _ _',
    mid: [
      { ch: 'C', cls: 'tile-correct' },
      { ch: 'A', cls: 'tile-correct' },
      { ch: '_', cls: '' },
      { ch: 'E', cls: 'tile-correct' }
    ],
    midCaption: 'Each right letter fills every matching blank',
    end: 'Solve before 6 lives run out!'
  },
  'word-ladder': {
    start: 'Start: COLD',
    mid: [
      { ch: 'C', cls: '' },
      { ch: 'O', cls: '' },
      { ch: 'R', cls: 'tile-correct' },
      { ch: 'D', cls: '' }
    ],
    midCaption: 'Change 1 letter per step (COLD → CORD → CARD)',
    end: 'Reach Target (WARM) at or under Par!'
  },
  'word-groups': {
    start: 'Scan 16 mixed clue tiles',
    mid: [
      { ch: 'VADA', cls: 'tile-correct' },
      { ch: 'PAV', cls: 'tile-correct' }
    ],
    midCaption: 'Select 4 linked words → Submit Group',
    end: 'Clear all 4 groups with < 4 mistakes!'
  },
  'sudoku-mini': {
    start: 'Tap an empty 4×4 cell',
    mid: [
      { ch: '1', cls: 'tile-correct' },
      { ch: '2', cls: 'tile-correct' },
      { ch: '3', cls: 'tile-correct' },
      { ch: '4', cls: 'tile-correct' }
    ],
    midCaption: 'No repeats in row, column, or 2×2 box',
    end: 'Complete fast for speed bonus!'
  },
  'number-wordle': {
    start: 'Build an 8-char equation',
    mid: [
      { ch: '1', cls: 'tile-correct' },
      { ch: '2', cls: 'tile-present' },
      { ch: '+', cls: 'tile-correct' },
      { ch: '3', cls: 'tile-absent' }
    ],
    midCaption: 'Must be mathematically true (e.g. 12+34=46)',
    end: 'Match all 8 characters!'
  },
  'emoji-film': {
    start: 'Read the emojis: 🦁👑🌅',
    mid: [
      { ch: 'A', cls: 'tile-correct' },
      { ch: 'The Lion King', cls: 'tile-correct' }
    ],
    midCaption: 'Pick A/B/C/D → instant Green or Red + Retry/Pass',
    end: 'Finish 10 emojis per round!'
  },
  'film-link': {
    start: 'Start Poster: 3 Idiots',
    mid: [
      { ch: 'Cast / Crew', cls: 'tile-present' },
      { ch: '→', cls: '' },
      { ch: 'Movie', cls: 'tile-correct' }
    ],
    midCaption: 'Pick shared Cast, Director, Producer, or Music to hop',
    end: 'Reach Target Poster in fewest hops!'
  },
  'dialogue-guess': {
    start: 'Read the iconic movie line',
    mid: [
      { ch: 'Hint', cls: 'tile-present' },
      { ch: 'Pick Film', cls: 'tile-correct' }
    ],
    midCaption: 'Wrong guesses unlock year & genre hints',
    end: 'Guess in 1 try for max points!'
  },
  'song-guess': {
    start: 'Read lyric & beat clues',
    mid: [
      { ch: '🎵', cls: 'tile-present' },
      { ch: 'Track', cls: 'tile-correct' }
    ],
    midCaption: 'Choose the matching hit song',
    end: 'Solve within 3 tries!'
  },
  'flag-guess': {
    start: 'Inspect the world flag',
    mid: [
      { ch: '🇮🇳', cls: 'tile-correct' },
      { ch: 'India', cls: 'tile-correct' }
    ],
    midCaption: 'Spot colors, stars & emblems',
    end: 'Lock in the right country!'
  },
  'country-guess': {
    start: 'Read Clue 1 (Continent/Capital)',
    mid: [
      { ch: 'Clue 1', cls: 'tile-present' },
      { ch: 'Clue 2', cls: 'tile-correct' }
    ],
    midCaption: 'Type or pick the matching nation',
    end: 'Fewer clues used = higher score!'
  },
  'higher-or-lower': {
    start: 'See current stat card',
    mid: [
      { ch: '▲', cls: 'tile-correct' },
      { ch: '▼', cls: 'tile-absent' }
    ],
    midCaption: 'Predict if the next card is Higher or Lower',
    end: 'Build the longest streak!'
  },
  'memory-match': {
    start: 'Flip any 2 face-down cards',
    mid: [
      { ch: '⚡', cls: 'tile-correct' },
      { ch: '⚡', cls: 'tile-correct' }
    ],
    midCaption: 'Matched pairs stay locked face-up',
    end: 'Clear the board in minimal flips!'
  },
  'reaction-speed': {
    start: 'Tap Start & watch the panel',
    mid: [
      { ch: 'WAIT', cls: 'tile-present' },
      { ch: 'TAP!', cls: 'tile-correct' }
    ],
    midCaption: 'Tap the instant it flashes Neon Magenta',
    end: 'Beat your 5-round average ms!'
  },
  'would-you-rather': {
    start: 'Read Option A vs Option B',
    mid: [
      { ch: 'A', cls: 'tile-present' },
      { ch: 'B', cls: 'tile-correct' }
    ],
    midCaption: 'Tap your side to see the poll split',
    end: 'Debate & jump to next dilemma!'
  },
  'dont-touch-color': {
    start: 'Read: DON’T TOUCH RED!',
    mid: [
      { ch: 'CYAN ✓', cls: 'tile-correct' },
      { ch: 'RED ✕', cls: 'tile-absent' }
    ],
    midCaption: 'Tap any safe color within 5s (tiles shuffle!)',
    end: 'Survive 3 mins & stack high score!'
  },
  'tic-tac-toe': {
    start: 'Pick 3×3 or 5×5 Mode',
    mid: [
      { ch: 'X', cls: 'tile-correct' },
      { ch: 'O', cls: 'tile-present' },
      { ch: 'X', cls: 'tile-correct' }
    ],
    midCaption: 'Line up 3 (or 4 in 5×5) before Bot or P2',
    end: 'Complete the laser line to win!'
  },
  'dots-and-boxes': {
    start: 'Tap edges between dots',
    mid: [
      { ch: '—', cls: 'tile-present' },
      { ch: '■ BOX', cls: 'tile-correct' }
    ],
    midCaption: '4th side captures box + grants bonus turn',
    end: 'Capture more boxes than rival!'
  },
  chess: {
    start: 'Tap any White piece',
    mid: [
      { ch: '♘', cls: 'tile-correct' },
      { ch: '•', cls: 'tile-present' }
    ],
    midCaption: 'Green dots show legal moves & captures',
    end: 'Deliver Checkmate to win!'
  },
  ludo: {
    start: 'Roll 6 to unlock token',
    mid: [
      { ch: '🎲 6', cls: 'tile-correct' },
      { ch: '★ SAFE', cls: 'tile-present' }
    ],
    midCaption: 'Capture rivals & race within 5 minutes',
    end: 'Bring all 4 tokens home!'
  },
  jackaroo: {
    start: 'Play A, 2, or K to exit nest',
    mid: [
      { ch: 'J ↔', cls: 'tile-present' },
      { ch: 'Q 12', cls: 'tile-correct' }
    ],
    midCaption: '56/76-hole track · 4 (-4), 5 (any), 7 (split), J, Q (12), K (13)',
    end: 'Fill all 4 home lane slots!'
  },
  'undercover-imposter': {
    start: 'Pass phone & peek at your word',
    mid: [
      { ch: 'CHAI ✓', cls: 'tile-correct' },
      { ch: 'COFFEE ?', cls: 'tile-present' }
    ],
    midCaption: 'Give 1-word clues & spot the Imposter',
    end: 'Vote out the Imposter to win!'
  },
  'name-place-animal-thing': {
    start: 'Spin a random starting letter',
    mid: [
      { ch: 'SANYA', cls: 'tile-correct' },
      { ch: 'SHIMLA', cls: 'tile-correct' }
    ],
    midCaption: 'Fill Name, Place, Animal, Thing in 30s',
    end: 'Beat the Bot with unique words!'
  },
  'bollywood-cricket-trivia': {
    start: 'Read movie or cricket question',
    mid: [
      { ch: '🔥 x3', cls: 'tile-correct' },
      { ch: '+225', cls: 'tile-present' }
    ],
    midCaption: 'Chain right answers for streak multipliers',
    end: 'Score 750+ pts to claim the trophy!'
  }
};

export default function HowToPlayVisual({ slug }) {
  const ex = VISUAL_EXAMPLES[slug];
  if (!ex) return null;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
        gap: 10,
        marginBottom: 16
      }}
    >
      <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
        <div className="badge" style={{ marginBottom: 6 }}>1 · START</div>
        <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{ex.start}</div>
      </div>

      <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
        <div className="badge" style={{ marginBottom: 6, borderColor: 'var(--cyan)', color: 'var(--cyan)' }}>2 · EXAMPLE MOVE</div>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 6 }}>
          {ex.mid.map((item, i) => (
            <span
              key={i}
              className={`tile ${item.cls}`}
              style={{
                minWidth: 28,
                width: 'auto',
                height: 30,
                padding: '0 8px',
                fontSize: '0.78rem',
                borderRadius: 6
              }}
            >
              {item.ch}
            </span>
          ))}
        </div>
        <div className="muted" style={{ fontSize: '0.74rem', lineHeight: 1.35 }}>{ex.midCaption}</div>
      </div>

      <div style={{ background: 'var(--bg)', border: '1px solid rgba(197, 243, 106, 0.35)', borderRadius: 12, padding: 12 }}>
        <div className="badge badge-lime" style={{ marginBottom: 6 }}>3 · WIN</div>
        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--lime)' }}>{ex.end}</div>
      </div>
    </div>
  );
}

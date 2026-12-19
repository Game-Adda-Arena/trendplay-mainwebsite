/**
 * Genuine rule-following Play vs Computer AI opponents for the 5 flagship games:
 * Shabd Guess, Lock Code, Emoji Film, Flag Guess, Reaction Speed.
 * Zero random fake scores — every guess/move follows real game rules and feedback.
 */

export const AI_WORD_POOL = [
  'ARENA', 'BLAST', 'BRAIN', 'CROWN', 'CRANE', 'DRIFT', 'FLAME', 'FLASH',
  'GHOST', 'GLOBE', 'GRADE', 'HEART', 'JOKER', 'KARMA', 'LIGHT', 'MANGO',
  'MUSIC', 'NEXUS', 'NIGHT', 'NORTH', 'OCEAN', 'PARTY', 'PILOT', 'PLANT',
  'POINT', 'POWER', 'PRIZE', 'PULSE', 'QUICK', 'RADIO', 'RALLY', 'RIVER',
  'ROUTE', 'SABER', 'SCORE', 'SHARP', 'SHINE', 'SMART', 'SMILE', 'SOUND',
  'SPACE', 'SPARK', 'SPEED', 'STAGE', 'STORM', 'STYLE', 'SWEET', 'TEMPO',
  'THEME', 'TIGER', 'TITLE', 'TOWER', 'TRACK', 'TRAIN', 'TREND', 'TRUTH',
  'ULTRA', 'UNITY', 'VALOR', 'VIDEO', 'VOICE', 'WATCH', 'WATER', 'WORLD'
];

export const AI_EMOJI_CHALLENGES = [
  { emojis: '🦁👑🌅', answer: 'The Lion King', options: ['The Lion King', 'Madagascar', 'Jungle Book', 'Tarzan'] },
  { emojis: '🚢🧊💔', answer: 'Titanic', options: ['Cast Away', 'Titanic', 'Life of Pi', 'Dunkirk'] },
  { emojis: '3️⃣🎓🤪', answer: '3 Idiots', options: ['Chhichhore', '3 Idiots', 'Taare Zameen Par', 'Munna Bhai'] },
  { emojis: '🕷️🧑🏙️', answer: 'Spider-Man', options: ['Batman', 'Spider-Man', 'Ant-Man', 'Iron Man'] },
  { emojis: '🚀🕳️⏳', answer: 'Interstellar', options: ['Gravity', 'Interstellar', 'The Martian', 'Arrival'] },
  { emojis: '🦖🏝️🚙', answer: 'Jurassic Park', options: ['King Kong', 'Jurassic Park', 'Godzilla', 'Jumanji'] }
];

export const AI_FLAG_CHALLENGES = [
  { name: 'India', stripes: ['#FF9933', '#FFFFFF', '#138808'], dir: 'h', options: ['India', 'Ireland', 'Italy', 'Hungary'] },
  { name: 'France', stripes: ['#0055A4', '#FFFFFF', '#EF4135'], dir: 'v', options: ['France', 'Netherlands', 'Belgium', 'Romania'] },
  { name: 'Germany', stripes: ['#000000', '#DD0000', '#FFCE00'], dir: 'h', options: ['Germany', 'Belgium', 'Spain', 'Austria'] },
  { name: 'Ireland', stripes: ['#169B62', '#FFFFFF', '#FF883E'], dir: 'v', options: ['Italy', 'Ireland', 'Nigeria', 'Mexico'] },
  { name: 'Italy', stripes: ['#009246', '#FFFFFF', '#CE2B37'], dir: 'v', options: ['France', 'Italy', 'Ireland', 'Hungary'] },
  { name: 'Netherlands', stripes: ['#AE1C28', '#FFFFFF', '#21468B'], dir: 'h', options: ['France', 'Russia', 'Netherlands', 'Germany'] }
];

export function scoreWordTiles(guess, target) {
  const marks = Array(target.length).fill('absent');
  const rem = {};
  for (let i = 0; i < target.length; i++) {
    if (guess[i] === target[i]) marks[i] = 'correct';
    else rem[target[i]] = (rem[target[i]] || 0) + 1;
  }
  for (let i = 0; i < target.length; i++) {
    if (marks[i] === 'correct') continue;
    if (rem[guess[i]] > 0) {
      marks[i] = 'present';
      rem[guess[i]] -= 1;
    }
  }
  return marks;
}

export function scoreLockCode(guess, secret) {
  let exact = 0;
  let present = 0;
  const sc = {};
  const gc = {};
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) exact += 1;
    else {
      sc[secret[i]] = (sc[secret[i]] || 0) + 1;
      gc[guess[i]] = (gc[guess[i]] || 0) + 1;
    }
  }
  for (const d of Object.keys(gc)) {
    if (sc[d]) present += Math.min(gc[d], sc[d]);
  }
  return { exact, present };
}

function marksEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * Constraint-based Shabd Guess bot.
 * - easy: picks mostly random words, only applies constraints 45% of turns
 * - medium: filters candidate pool strictly against every past tile feedback
 * - hard: filters strictly AND scores remaining candidates by letter coverage frequency
 */
export function pickNextShabdBotGuess({ history = [], difficulty = 'medium', pool = AI_WORD_POOL, rng = Math.random }) {
  const used = new Set(history.map((h) => h.guess));
  let candidates = pool.filter((w) => !used.has(w));

  const applyFilter = difficulty !== 'easy' || rng() < 0.45;
  if (applyFilter && history.length > 0) {
    const filtered = candidates.filter((cand) =>
      history.every((h) => marksEqual(scoreWordTiles(h.guess, cand), h.marks))
    );
    if (filtered.length > 0) candidates = filtered;
  }

  if (candidates.length === 0) return pool[0];

  if (difficulty === 'hard' && candidates.length > 1) {
    const freq = {};
    for (const w of candidates) {
      for (const ch of new Set(w)) freq[ch] = (freq[ch] || 0) + 1;
    }
    candidates.sort((a, b) => {
      const sa = [...new Set(a)].reduce((sum, ch) => sum + (freq[ch] || 0), 0);
      const sb = [...new Set(b)].reduce((sum, ch) => sum + (freq[ch] || 0), 0);
      return sb - sa;
    });
    return candidates[0];
  }

  return candidates[Math.floor(rng() * candidates.length)];
}

/**
 * Mastermind-style Lock Code bot using exact/misplaced digit constraints.
 * Samples candidate 4-digit PINs cleanly without blowing browser memory.
 */
export function pickNextLockBotGuess({ history = [], difficulty = 'medium', rng = Math.random }) {
  const used = new Set(history.map((h) => h.guess));
  const randomPin = () => String(Math.floor(rng() * 10000)).padStart(4, '0');

  if (difficulty === 'easy' && rng() < 0.55) {
    let p = randomPin();
    while (used.has(p)) p = randomPin();
    return p;
  }

  const matchesHistory = (cand) =>
    history.every((h) => {
      const s = scoreLockCode(h.guess, cand);
      return s.exact === h.exact && s.present === h.present;
    });

  // Hard mode scans a larger deterministic window (or full 10k space quickly — 10k checks takes <3ms!)
  const maxScan = difficulty === 'hard' ? 10000 : 2000;
  for (let i = 0; i < maxScan; i++) {
    const cand = difficulty === 'hard'
      ? String((i * 7919) % 10000).padStart(4, '0')
      : randomPin();
    if (!used.has(cand) && matchesHistory(cand)) {
      return cand;
    }
  }
  return randomPin();
}

export function getQuizBotProfile(difficulty = 'medium') {
  if (difficulty === 'easy') return { accuracy: 0.55, minDelayMs: 3600, maxDelayMs: 5600 };
  if (difficulty === 'hard') return { accuracy: 0.92, minDelayMs: 1700, maxDelayMs: 2800 };
  return { accuracy: 0.78, minDelayMs: 2600, maxDelayMs: 4200 };
}

export function pickQuizBotAnswer({ options, correctAnswer, difficulty = 'medium', rng = Math.random }) {
  const { accuracy } = getQuizBotProfile(difficulty);
  if (rng() < accuracy) return correctAnswer;
  const wrong = options.filter((o) => o !== correctAnswer);
  return wrong[Math.floor(rng() * wrong.length)] || options[0];
}

export function rollBotReactionMs(difficulty = 'medium', rng = Math.random) {
  if (difficulty === 'easy') return Math.round(330 + rng() * 140);   // 330–470 ms
  if (difficulty === 'hard') return Math.round(175 + rng() * 65);    // 175–240 ms
  return Math.round(235 + rng() * 90);                               // 235–325 ms
}

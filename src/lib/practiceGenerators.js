import { FOUR_LETTER_WORDS } from './wordsData.js';
import { SHABD_WORD_LIST } from './fiveLetterDictionary.js';

export function getRecentPracticeKeys(slug) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`tp_practice_recent_${slug}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushRecentPracticeKey(slug, key, maxKeep = 25) {
  if (typeof window === 'undefined' || !key) return;
  try {
    const cur = getRecentPracticeKeys(slug).filter((k) => k !== key);
    cur.unshift(key);
    window.localStorage.setItem(`tp_practice_recent_${slug}`, JSON.stringify(cur.slice(0, maxKeep)));
  } catch {}
}

function randInt(n) {
  return Math.floor(Math.random() * n);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ==========================================================================
   1. LOCK CODE (4-digit & unique-solution 3-digit reel)
   ========================================================================== */

function scoreThreeDigitClue(secret, guess) {
  let exact = 0;
  let misplaced = 0;
  for (let i = 0; i < 3; i++) {
    if (guess[i] === secret[i]) exact += 1;
    else if (secret.includes(guess[i])) misplaced += 1;
  }
  return { exact, misplaced };
}

function describeClue(exact, misplaced) {
  if (exact === 0 && misplaced === 0) return 'Nothing is correct';
  if (exact === 1 && misplaced === 0) return 'One number is correct and well placed';
  if (exact === 2 && misplaced === 0) return 'Two numbers are correct and well placed';
  if (exact === 0 && misplaced === 1) return 'One number is correct but wrongly placed';
  if (exact === 0 && misplaced === 2) return 'Two numbers are correct but wrongly placed';
  if (exact === 0 && misplaced === 3) return 'All three numbers are correct but wrongly placed';
  return `${exact} well placed, ${misplaced} wrongly placed`;
}

let ALL_THREE_DIGIT_DISTINCT = null;
function getAllThreeDigitDistinct() {
  if (ALL_THREE_DIGIT_DISTINCT) return ALL_THREE_DIGIT_DISTINCT;
  const out = [];
  for (let a = 0; a <= 9; a++) {
    for (let b = 0; b <= 9; b++) {
      if (b === a) continue;
      for (let c = 0; c <= 9; c++) {
        if (c === a || c === b) continue;
        out.push(`${a}${b}${c}`);
      }
    }
  }
  ALL_THREE_DIGIT_DISTINCT = out;
  return out;
}

export function countThreeDigitSolutions(clues) {
  const all = getAllThreeDigitDistinct();
  let count = 0;
  for (const cand of all) {
    let ok = true;
    for (const clue of clues) {
      const s = scoreThreeDigitClue(cand, clue.code);
      if (s.exact !== clue.exact || s.misplaced !== clue.misplaced) {
        ok = false;
        break;
      }
    }
    if (ok) {
      count += 1;
      if (count > 1) return count;
    }
  }
  return count;
}

export function generateLockCodePractice({ mode = '4digit', exclude = [] } = {}) {
  const ex = new Set(exclude.map(String));
  if (mode === '4digit') {
    for (let tries = 0; tries < 50; tries++) {
      const code = String(randInt(10000)).padStart(4, '0');
      if (!ex.has(code) || tries === 49) {
        return { mode: '4digit', answer: code };
      }
    }
  }

  const all = getAllThreeDigitDistinct();
  for (let attempt = 0; attempt < 40; attempt++) {
    const answer = all[randInt(all.length)];
    if (ex.has(answer) && attempt < 30) continue;

    // Build clues that uniquely identify `answer`
    const clues = [];
    const used = new Set([answer]);
    const pickDistinctCode = (predicate) => {
      for (let k = 0; k < 200; k++) {
        const g = all[randInt(all.length)];
        if (used.has(g)) continue;
        const sc = scoreThreeDigitClue(answer, g);
        if (predicate(sc)) {
          used.add(g);
          return { code: g, exact: sc.exact, misplaced: sc.misplaced, text: describeClue(sc.exact, sc.misplaced) };
        }
      }
      return null;
    };

    const c1 = pickDistinctCode((s) => s.exact === 1 && s.misplaced === 0);
    const c2 = pickDistinctCode((s) => s.exact === 0 && s.misplaced === 1);
    const c3 = pickDistinctCode((s) => s.exact === 0 && s.misplaced === 2);
    const c4 = pickDistinctCode((s) => s.exact === 0 && s.misplaced === 0);
    for (const c of [c1, c2, c3, c4]) if (c) clues.push(c);

    // Add discriminating clues until unique solution
    let guard = 0;
    while (countThreeDigitSolutions(clues) !== 1 && guard < 4) {
      guard += 1;
      const extra = pickDistinctCode((s) => (s.exact + s.misplaced) >= 1 && s.exact < 3);
      if (extra) clues.push(extra);
    }

    if (countThreeDigitSolutions(clues) === 1) {
      return {
        mode: '3digit',
        answer,
        clues: clues.map(({ code, text, exact, misplaced }) => ({ code, text, exact, misplaced }))
      };
    }
  }

  // Guaranteed unique fallback
  return {
    mode: '3digit',
    answer: '042',
    clues: [
      { code: '682', exact: 1, misplaced: 0, text: 'One number is correct and well placed' },
      { code: '614', exact: 0, misplaced: 1, text: 'One number is correct but wrongly placed' },
      { code: '206', exact: 0, misplaced: 2, text: 'Two numbers are correct but wrongly placed' },
      { code: '738', exact: 0, misplaced: 0, text: 'Nothing is correct' },
      { code: '780', exact: 0, misplaced: 1, text: 'One number is correct but wrongly placed' }
    ]
  };
}

/* ==========================================================================
   2. SUDOKU MINI (4x4, 6x6, 9x9 with verified unique solution)
   ========================================================================== */

const SUDOKU_SPECS = {
  4: { boxRows: 2, boxCols: 2, holes: 7 },
  6: { boxRows: 2, boxCols: 3, holes: 18 },
  9: { boxRows: 3, boxCols: 3, holes: 44 }
};

function createBaseSolvedGrid(size) {
  const { boxRows, boxCols } = SUDOKU_SPECS[size];
  const grid = Array(size * size).fill(0);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      grid[r * size + c] = ((r * boxCols + Math.floor(r / boxRows) + c) % size) + 1;
    }
  }
  return grid;
}

function randomizeSolvedGrid(size) {
  const { boxRows, boxCols } = SUDOKU_SPECS[size];
  const base = createBaseSolvedGrid(size);
  const digits = shuffle(Array.from({ length: size }, (_, i) => i + 1));

  // Permute rows within bands and bands themselves
  const bandCount = size / boxRows;
  const rowOrder = [];
  for (const b of shuffle(Array.from({ length: bandCount }, (_, i) => i))) {
    for (const r of shuffle(Array.from({ length: boxRows }, (_, i) => i))) {
      rowOrder.push(b * boxRows + r);
    }
  }

  // Permute cols within stacks and stacks themselves
  const stackCount = size / boxCols;
  const colOrder = [];
  for (const s of shuffle(Array.from({ length: stackCount }, (_, i) => i))) {
    for (const c of shuffle(Array.from({ length: boxCols }, (_, i) => i))) {
      colOrder.push(s * boxCols + c);
    }
  }

  const grid = Array(size * size).fill(0);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const val = base[rowOrder[r] * size + colOrder[c]];
      grid[r * size + c] = digits[val - 1];
    }
  }
  return grid;
}

export function countSudokuSolutions(board, size, limit = 2) {
  const { boxRows, boxCols } = SUDOKU_SPECS[size];
  const work = [...board];

  function findBestEmpty() {
    let bestIdx = -1;
    let bestCands = null;
    for (let i = 0; i < work.length; i++) {
      if (work[i] !== 0) continue;
      const r = Math.floor(i / size);
      const c = i % size;
      const br = Math.floor(r / boxRows) * boxRows;
      const bc = Math.floor(c / boxCols) * boxCols;
      const used = new Set();
      for (let k = 0; k < size; k++) {
        if (work[r * size + k] !== 0) used.add(work[r * size + k]);
        if (work[k * size + c] !== 0) used.add(work[k * size + c]);
      }
      for (let dr = 0; dr < boxRows; dr++) {
        for (let dc = 0; dc < boxCols; dc++) {
          const v = work[(br + dr) * size + (bc + dc)];
          if (v !== 0) used.add(v);
        }
      }
      const cands = [];
      for (let d = 1; d <= size; d++) if (!used.has(d)) cands.push(d);
      if (cands.length === 0) return { idx: i, cands };
      if (!bestCands || cands.length < bestCands.length) {
        bestIdx = i;
        bestCands = cands;
        if (cands.length === 1) break;
      }
    }
    return bestIdx === -1 ? null : { idx: bestIdx, cands: bestCands };
  }

  let count = 0;
  function dfs() {
    if (count >= limit) return;
    const cell = findBestEmpty();
    if (!cell) {
      count += 1;
      return;
    }
    if (cell.cands.length === 0) return;
    for (const v of cell.cands) {
      work[cell.idx] = v;
      dfs();
      work[cell.idx] = 0;
      if (count >= limit) return;
    }
  }
  dfs();
  return count;
}

export function generateSudokuPractice({ size = 4, exclude = [] } = {}) {
  const validSize = SUDOKU_SPECS[size] ? size : 4;
  const { holes } = SUDOKU_SPECS[validSize];
  const ex = new Set(exclude.map(String));

  for (let tries = 0; tries < 10; tries++) {
    const solution = randomizeSolvedGrid(validSize);
    const given = [...solution];
    let removed = 0;
    for (const idx of shuffle(Array.from({ length: validSize * validSize }, (_, i) => i))) {
      if (removed >= holes) break;
      const backup = given[idx];
      given[idx] = 0;
      if (countSudokuSolutions(given, validSize, 2) === 1) {
        removed += 1;
      } else {
        given[idx] = backup;
      }
    }
    const key = given.join(',');
    if (!ex.has(key) || tries === 9) {
      return { size: validSize, given, solution };
    }
  }
}

/* ==========================================================================
   3. NUMBER WORDLE (8-character valid arithmetic equation)
   ========================================================================== */

export function generateNumberWordlePractice({ exclude = [] } = {}) {
  const ex = new Set(exclude.map(String));
  for (let tries = 0; tries < 400; tries++) {
    const pattern = randInt(3);
    let eq = '';
    if (pattern === 0) {
      // AA+BB=CC or AA-BB=CC
      const op = randInt(2) === 0 ? '+' : '-';
      const a = 10 + randInt(89);
      const b = 10 + randInt(89);
      const c = op === '+' ? a + b : a - b;
      if (c >= 10 && c <= 99) eq = `${a}${op}${b}=${c}`;
    } else if (pattern === 1) {
      // A*B+C=DD or A*B-C=DD (e.g. 6*7+3=45)
      const op = randInt(2) === 0 ? '+' : '-';
      const a = 2 + randInt(8);
      const b = 2 + randInt(8);
      const c = 1 + randInt(9);
      const res = op === '+' ? a * b + c : a * b - c;
      if (res >= 10 && res <= 99) eq = `${a}*${b}${op}${c}=${res}`;
    } else {
      // AA*B=CCC or AA/B=CC? -> AA/B+C=DD (8 chars: 72/8+5=14)
      const b = 2 + randInt(8);
      const q = 2 + randInt(8);
      const a = b * q;
      const c = 1 + randInt(9);
      const res = q + c;
      if (a >= 10 && a <= 99 && res >= 10 && res <= 99) eq = `${a}/${b}+${c}=${res}`;
    }
    if (eq.length === 8 && (!ex.has(eq) || tries > 350)) {
      return eq;
    }
  }
  return '12+34=46';
}

/* ==========================================================================
   4. WORD LADDER (BFS over FOUR_LETTER_WORDS, exact shortest par)
   ========================================================================== */

let LADDER_WORDS_ARRAY = null;
function getLadderWordsArray() {
  if (!LADDER_WORDS_ARRAY) LADDER_WORDS_ARRAY = Array.from(FOUR_LETTER_WORDS);
  return LADDER_WORDS_ARRAY;
}

function getOneLetterNeighbors(word) {
  const out = [];
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < word.length; i++) {
    for (let c = 0; c < letters.length; c++) {
      if (letters[c] === word[i]) continue;
      const next = word.slice(0, i) + letters[c] + word.slice(i + 1);
      if (FOUR_LETTER_WORDS.has(next)) out.push(next);
    }
  }
  return out;
}

export function generateWordLadderPractice({ exclude = [] } = {}) {
  const words = getLadderWordsArray();
  const ex = new Set(exclude.map(String));

  for (let attempt = 0; attempt < 60; attempt++) {
    const start = words[randInt(words.length)];
    const dist = new Map([[start, 0]]);
    const parent = new Map();
    const queue = [start];
    let head = 0;
    const candidates = [];

    while (head < queue.length && dist.size < 450) {
      const cur = queue[head++];
      const d = dist.get(cur);
      if (d >= 3 && d <= 5) candidates.push({ word: cur, par: d });
      if (d >= 5) continue;
      for (const nxt of getOneLetterNeighbors(cur)) {
        if (!dist.has(nxt)) {
          dist.set(nxt, d + 1);
          parent.set(nxt, cur);
          queue.push(nxt);
        }
      }
    }

    if (candidates.length > 0) {
      const filtered = candidates.filter((c) => !ex.has(`${start}-${c.word}`));
      const pickList = filtered.length > 0 ? filtered : candidates;
      const chosen = pickList[randInt(pickList.length)];
      let step1 = chosen.word;
      while (parent.get(step1) && parent.get(step1) !== start) {
        step1 = parent.get(step1);
      }
      let diffPos = 0;
      for (let i = 0; i < start.length; i++) {
        if (start[i] !== step1[i]) {
          diffPos = i + 1;
          break;
        }
      }
      return {
        start,
        target: chosen.word,
        par: chosen.par,
        hint: `First step: try changing letter #${diffPos} of ${start}.`
      };
    }
  }

  return {
    start: 'COLD',
    target: 'WARM',
    par: 4,
    hint: 'First step: try changing letter #3 of COLD.'
  };
}

/* ==========================================================================
   5. SHABD GUESS (random 5-letter dictionary word, non-repeating)
   ========================================================================== */

export function generateShabdPractice({ exclude = [] } = {}) {
  const ex = new Set(exclude.map((w) => String(w).toUpperCase()));
  const fresh = SHABD_WORD_LIST.filter((w) => !ex.has(w));
  const pool = fresh.length > 0 ? fresh : SHABD_WORD_LIST;
  return pool[randInt(pool.length)];
}

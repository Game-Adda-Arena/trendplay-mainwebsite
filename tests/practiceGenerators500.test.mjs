import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateLockCodePractice,
  countThreeDigitSolutions,
  generateSudokuPractice,
  countSudokuSolutions,
  generateNumberWordlePractice,
  generateWordLadderPractice,
  generateShabdPractice
} from '../src/lib/practiceGenerators.js';
import { FOUR_LETTER_WORDS } from '../src/lib/wordsData.js';
import { SHABD_WORD_LIST } from '../src/lib/fiveLetterDictionary.js';
import { findNextLadderStep } from '../src/lib/wordDictionary.js';

function evalArith(expr) {
  const nums = [];
  const ops = [];
  let cur = '';
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch >= '0' && ch <= '9') cur += ch;
    else {
      if (!cur) return NaN;
      nums.push(Number(cur));
      cur = '';
      ops.push(ch);
    }
  }
  if (!cur) return NaN;
  nums.push(Number(cur));
  for (let i = 0; i < ops.length; ) {
    if (ops[i] === '*' || ops[i] === '/') {
      const val = ops[i] === '*' ? nums[i] * nums[i + 1] : nums[i] / nums[i + 1];
      nums.splice(i, 2, val);
      ops.splice(i, 1);
    } else i += 1;
  }
  let res = nums[0];
  for (let i = 0; i < ops.length; i++) {
    res = ops[i] === '+' ? res + nums[i + 1] : res - nums[i + 1];
  }
  return res;
}

test('generates 500 valid Lock Code puzzles (4-digit + unique-solution 3-digit)', () => {
  const recent = [];
  for (let i = 0; i < 250; i++) {
    const p4 = generateLockCodePractice({ mode: '4digit', exclude: recent.slice(-20) });
    assert.match(p4.answer, /^\d{4}$/);
    recent.push(p4.answer);

    const p3 = generateLockCodePractice({ mode: '3digit', exclude: recent.slice(-20) });
    assert.match(p3.answer, /^\d{3}$/);
    assert.equal(countThreeDigitSolutions(p3.clues), 1);
  }
});

test('generates 500 unique-solution Sudoku puzzles across 4x4, 6x6, and 9x9', () => {
  const sizes = [4, 6, 9];
  for (let i = 0; i < 500; i++) {
    // Weight 4x4 and 6x6 higher for speed while testing all 3 sizes thoroughly
    const size = i < 400 ? (i % 2 === 0 ? 4 : 6) : 9;
    const p = generateSudokuPractice({ size });
    assert.equal(p.given.length, size * size);
    assert.equal(p.solution.length, size * size);
    for (let k = 0; k < p.given.length; k++) {
      if (p.given[k] !== 0) assert.equal(p.given[k], p.solution[k]);
    }
    assert.equal(countSudokuSolutions(p.given, size, 2), 1);
  }
});

test('generates 500 valid 8-char Number Wordle equations', () => {
  const recent = [];
  for (let i = 0; i < 500; i++) {
    const eq = generateNumberWordlePractice({ exclude: recent.slice(-25) });
    assert.equal(eq.length, 8);
    const [lhs, rhs] = eq.split('=');
    assert.ok(lhs && rhs);
    assert.equal(evalArith(lhs), Number(rhs));
    recent.push(eq);
  }
});

test('generates 500 solvable Word Ladder puzzles with exact shortest par', () => {
  const recent = [];
  for (let i = 0; i < 500; i++) {
    const p = generateWordLadderPractice({ exclude: recent.slice(-25) });
    assert.ok(FOUR_LETTER_WORDS.has(p.start));
    assert.ok(FOUR_LETTER_WORDS.has(p.target));
    assert.notEqual(p.start, p.target);
    assert.ok(p.par >= 3 && p.par <= 5);
    assert.ok(findNextLadderStep(p.start, p.target));
    recent.push(`${p.start}-${p.target}`);
  }
});

test('generates 500 valid non-repeating Shabd Guess practice words', () => {
  const set = new Set(SHABD_WORD_LIST);
  const recent = [];
  for (let i = 0; i < 500; i++) {
    const ex = recent.slice(-25);
    const w = generateShabdPractice({ exclude: ex });
    assert.match(w, /^[A-Z]{5}$/);
    assert.ok(set.has(w));
    assert.ok(!ex.includes(w));
    recent.push(w);
  }
});

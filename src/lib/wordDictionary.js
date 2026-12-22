import { FOUR_LETTER_WORDS } from './wordsData.js';

export function isValidLadderWord(word) {
  return FOUR_LETTER_WORDS.has(String(word || '').trim().toUpperCase());
}

export function findNextLadderStep(startRaw, targetRaw) {
  const start = String(startRaw || '').trim().toUpperCase();
  const target = String(targetRaw || '').trim().toUpperCase();
  if (!start || !target || start === target || start.length !== target.length) return null;
  const visited = new Set([start]);
  const queue = [[start]];
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  while (queue.length > 0 && visited.size < 2500) {
    const path = queue.shift();
    const cur = path[path.length - 1];
    for (let i = 0; i < cur.length; i++) {
      for (let c = 0; c < letters.length; c++) {
        const ch = letters[c];
        if (ch === cur[i]) continue;
        const next = cur.slice(0, i) + ch + cur.slice(i + 1);
        if (next === target) return path.length > 1 ? path[1] : next;
        if (!visited.has(next) && FOUR_LETTER_WORDS.has(next)) {
          visited.add(next);
          queue.push([...path, next]);
        }
      }
    }
  }
  return null;
}

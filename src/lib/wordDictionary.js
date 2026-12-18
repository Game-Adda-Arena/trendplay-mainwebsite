import { FOUR_LETTER_WORDS } from './wordsData.js';

export function isValidLadderWord(word) {
  return FOUR_LETTER_WORDS.has(String(word || '').trim().toUpperCase());
}

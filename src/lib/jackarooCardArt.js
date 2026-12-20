import { CARD_BACKS } from './icons.js';
import { CARD_RULES } from './jackarooRules.js';

const SUIT_NAME = {
  '♥': 'hearts',
  '♦': 'diamonds',
  '♣': 'clubs',
  '♠': 'spades',
  hearts: 'hearts',
  diamonds: 'diamonds',
  clubs: 'clubs',
  spades: 'spades'
};

export function cardImageSrc(card) {
  if (!card || !card.rank) return null;
  const suitName = SUIT_NAME[card.suit];
  if (!suitName) return null;
  return `/artwork/games/jackaroo/cards/card-${card.rank}-${suitName}.webp`;
}

export function cardImageAlt(card) {
  if (!card || !card.rank) return 'Playing card';
  const suitName = SUIT_NAME[card.suit] || card.suit || '';
  const rankLabel =
    card.rank === 'A' ? 'Ace' :
    card.rank === 'J' ? 'Jack' :
    card.rank === 'Q' ? 'Queen' :
    card.rank === 'K' ? 'King' :
    card.rank;
  const desc = CARD_RULES[card.rank]?.desc || '';
  return `${rankLabel} of ${suitName}. ${desc}`.trim();
}

export function cardBackSrc(backId = 'jk-back-neon') {
  return CARD_BACKS[backId] || CARD_BACKS['jk-back-neon'];
}

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { recordLocalGameResult, readLocalProgress } from '@/lib/storage';
import { readEconomy } from '@/lib/economy';
import { playSound } from '@/lib/sound';
import { cardImageSrc, cardImageAlt, cardBackSrc } from '@/lib/jackarooCardArt';
import Icon from '@/components/Icon';
import Avatar from '@/components/Avatar';
import {
  CARD_RULES,
  RULE_DESC,
  TURN_SECONDS,
  createJackarooState,
  getActivePlayers,
  getControlledPlayer,
  getLegalMoves,
  applyJackarooMove,
  chooseJackarooBotMove
} from '@/lib/jackarooRules';
import GameResultBanner from './GameResultBanner';

const PLAYER_COLORS = {
  p1: { name: 'Gold', main: '#F59E0B', hi: '#FEF08A', dark: '#92400E' },
  p2: { name: 'Blue', main: '#0EA5E9', hi: '#BAE6FD', dark: '#0369A1' },
  p3: { name: 'Red', main: '#EF4444', hi: '#FCA5A5', dark: '#991B1B' },
  p4: { name: 'Green', main: '#22C55E', hi: '#BBF7D0', dark: '#15803D' }
};

export const MARBLE_SKINS = {
  'marble-neon': { ring: '#FF2EA6', glow: '0 0 8px #FF2EA6', badge: '' },
  'marble-gold': { ring: '#FDE047', glow: '0 0 6px #F59E0B', badge: '' },
  'marble-fire': { ring: '#FB923C', glow: '0 0 8px #EF4444', badge: '🔥' },
  'marble-emoji': { ring: '#00E5FF', glow: '0 0 6px #00E5FF', badge: '😎' }
};

export const BOARD_THEMES = {
  'board-dark': {
    bg: 'radial-gradient(circle at 50% 40%, #171326 0%, #0D0A18 100%)',
    boardFill: '#241E38',
    boardStroke: '#FF2EA6',
    holeFill: '#0D0A18',
    holeStroke: '#4C3D75'
  },
  'board-cyber': {
    bg: 'radial-gradient(circle at 50% 40%, #0B2536 0%, #070B18 100%)',
    boardFill: '#0F172A',
    boardStroke: '#00E5FF',
    holeFill: '#020617',
    holeStroke: '#38BDF8'
  },
  'board-wood': {
    bg: 'radial-gradient(circle at 50% 40%, #0D4A31 0%, #06281A 100%)',
    boardFill: '#E4C18A',
    boardStroke: '#FACC15',
    holeFill: '#7D522D',
    holeStroke: '#5A391E'
  }
};

// 56-hole 2P portrait track (280x400), clockwise from P1 start (idx 0 = bottom-left of bottom tip row)
const TRACK_2P_56 = [
  // 0..3: bottom-left corner up? Wait: idx 0 = bottom-left corner of bottom tip row, then 1..4 up left col of bottom arm
  [104, 376],
  [104, 356], [104, 336], [104, 316], [104, 296],
  // 5: star hole
  [92, 278],
  // 6..9: 4-hole diagonal up-left
  [76, 264], [62, 250], [48, 236], [36, 220],
  // 10..14: 5-hole vertical left side
  [30, 200], [30, 184], [30, 168], [30, 152], [30, 136],
  // 15..18: 4-hole diagonal up-right
  [36, 118], [48, 102], [62, 88], [76, 74],
  // 19: star hole
  [92, 60],
  // 20..23: 4 holes up left col of top arm
  [104, 42], [104, 24],
  [104, 24], [104, 24] // adjusted cleanly below
];

// Generate exact clean 56-point 2P portrait track & 76-point 4P plus track programmatically
function build2PTrack56() {
  const pts = [];
  // 0: P1 start (bottom-left of bottom tip)
  pts.push([108, 372]);
  // 1..4: 4 holes up left column of bottom arm
  pts.push([108, 352], [108, 332], [108, 312], [108, 292]);
  // 5: star hole
  pts.push([94, 274]);
  // 6..9: 4-hole diagonal
  pts.push([78, 260], [64, 246], [50, 232], [38, 218]);
  // 10..14: 5-hole vertical left side
  pts.push([32, 198], [32, 182], [32, 166], [32, 150], [32, 134]);
  // 15..18: 4-hole diagonal
  pts.push([38, 116], [50, 102], [64, 88], [78, 74]);
  // 19: star hole
  pts.push([94, 60]);
  // 20..23: 4 holes up left column of top arm
  pts.push([108, 44], [108, 34], [108, 24], [108, 16]);
  // 24..28: 5 holes top tip row left->right (24=corner, 26=P2 entry, 28=P2 start)
  // Wait: idx 24 is already [108,16]? Let's keep 20..23 strictly below top tip:
  pts.length = 20;
  pts.push([108, 46], [108, 36], [108, 26], [108, 18]); // 20..23? No, top tip at y=16 has 5 holes:
  pts.length = 20;
  pts.push([108, 48], [108, 38], [108, 28], [108, 18]);
  // Better: space 1..4 & 20..23 symmetrically around y=200
  pts.length = 0;
  pts.push([108, 376]); // 0: P1 start
  pts.push([108, 356], [108, 336], [108, 316], [108, 296]); // 1..4
  pts.push([92, 278]); // 5 star
  pts.push([78, 264], [64, 250], [50, 236], [38, 222]); // 6..9
  pts.push([30, 204], [30, 188], [30, 172], [30, 156], [30, 140]); // 10..14
  pts.push([38, 122], [50, 108], [64, 94], [78, 80]); // 15..18
  pts.push([92, 66]); // 19 star
  pts.push([108, 52], [108, 42], [108, 32], [108, 22]); // 20..23 -> wait: let's mirror bottom!
  // Let's make top tip at y=24, bottom tip at y=376, center y=200:
  pts.length = 0;
  // 0..27 (left half):
  pts.push([108, 376]); // 0: P1 start (bottom tip left)
  pts.push([108, 358], [108, 340], [108, 322], [108, 304]); // 1..4
  pts.push([94, 286]); // 5 star
  pts.push([78, 270], [64, 256], [50, 242], [38, 228]); // 6..9
  pts.push([30, 212], [30, 198], [30, 184], [30, 170], [30, 156]); // 10..14
  pts.push([38, 140], [50, 126], [64, 112], [78, 98]); // 15..18
  pts.push([94, 82]); // 19 star
  pts.push([108, 66], [108, 52], [108, 38], [108, 24]); // 20..23 (wait: if 24..28 are top tip 5 holes left->right, 24 should be [108,24]!)
  // Shift 20..23 down by 12 so 24=[108,24]:
  pts[20] = [108, 72]; pts[21] = [108, 60]; pts[22] = [108, 48]; pts[23] = [108, 36];
  // 24..28: 5 holes of top tip row left->right (26 = P2 entry, 28 = P2 start)
  pts.push([108, 24], [124, 24], [140, 24], [156, 24], [172, 24]);
  // 29..32: 4 holes down right col of top arm
  pts.push([172, 36], [172, 48], [172, 60], [172, 72]);
  // 33: star
  pts.push([186, 82]);
  // 34..37: 4-hole diagonal
  pts.push([202, 98], [216, 112], [230, 126], [242, 140]);
  // 38..42: 5-hole vertical right side
  pts.push([250, 156], [250, 170], [250, 184], [250, 198], [250, 212]);
  // 43..46: 4-hole diagonal
  pts.push([242, 228], [230, 242], [216, 256], [202, 270]);
  // 47: star
  pts.push([186, 286]);
  // 48..51: 4 holes down right col of bottom arm
  pts.push([172, 304], [172, 322], [172, 340], [172, 358]);
  // 52..55: bottom tip row right->left (52=bottom-right corner, 54=P1 entry, 55=just before P1 start)
  pts.push([172, 376], [156, 376], [140, 376], [124, 376]);
  return pts;
}

const PTS_2P = build2PTrack56();
const STAR_2P = new Set([5, 19, 33, 47]);

function build4PTrack76() {
  // Plus-shaped 4-arm board (340x340, center 170,170), 19 holes per quadrant clockwise:
  // Q0 starts at P1 start (bottom-left of bottom arm tip)
  const q0 = [
    // 0: P1 start (bottom-left tip corner)
    [138, 318],
    // 1..5: 5 holes up left side of bottom arm
    [138, 300], [138, 282], [138, 264], [138, 246], [138, 228],
    // 6..9: 4-hole diagonal joining bottom arm to left arm
    [122, 216], [108, 206], [94, 196], [80, 186],
    // 10..14: 5 holes left along bottom side of left arm? Wait: clockwise from bottom arm goes up-left to left arm!
    // Left arm bottom side going left (5 holes):
    [64, 186], [48, 186], [34, 186], [22, 186], [22, 170]
  ];
  // Wait: let's define exact 19-hole quadrant rotated by 90 deg clockwise!
  // Each arm tip has 5 holes: [cornerA, innerA, middle(entry), innerB, cornerB]
  // For bottom arm (center x=170, tip y=318):
  //   cornerLeft = [138, 318] (idx 0 = P1 start)
  //   up left side (5 holes): [138, 300], [138, 282], [138, 264], [138, 246], [138, 228] (idx 1..5)
  //   diagonal to left arm (4 holes): [122, 216], [106, 206], [90, 196], [76, 186] (idx 6..9)
  //   left arm bottom side going left (5 holes): [60, 186], [46, 186], [32, 186], [22, 186] -> wait that's 4 + corner!
  // Let's count carefully per quadrant = 19 holes:
  //   idx 0: cornerLeft of bottom tip [138, 318] (P1 start)
  //   idx 1..5: 5 holes up left side of bottom arm
  //   idx 6..9: 4-hole diagonal
  //   idx 10..14: 5 holes left along bottom side of left arm -> [62, 198]? Wait: left arm tip is at x=22, y in [138..202]!
  //   Then idx 15..18: 4 holes of left arm tip going UP: [22, 202] (corner), [22, 186], [22, 170] (P2 entry!), [22, 154] -> then idx 19 (Q1 idx 0) = [22, 138] (P2 start)!
  // Let's check symmetry:
  //   idx 0 = [138, 318] -> rotated 90 deg CW around (170,170): (x,y) -> (340-y, x) = (22, 138)!
  //   Wait: (340-318, 138) = (22, 138)!! YES!
  //   And idx 15..18 before [22, 138]:
  //   idx 15 = [22, 202] (bottom-left corner of left tip)
  //   idx 16 = [22, 186]
  //   idx 17 = [22, 170] (middle of left tip = P2 entry! 19 - 2 = 17!)
  //   idx 18 = [22, 154] (1 hole before P2 start!)
  //   idx 19 = [22, 138] (P2 start!)
  //   And idx 10..14 going left along bottom side of left arm (y=202):
  //   [86, 202], [70, 202], [54, 202], [38, 202] -> 4 holes + idx 15 [22, 202] = 5 holes! Wait:
  //   Let's check: idx 0 (1) + idx 1..5 (5) + idx 6..9 (4) + idx 10..14 (5) + idx 15..18 (4) = 19 holes!
  const baseQ = [
    [138, 318], // 0: P1 start
    [138, 302], [138, 286], [138, 270], [138, 254], [138, 238], // 1..5: 5 holes up
    [126, 224], [114, 214], [102, 206], [90, 202], // 6..9: 4-hole diagonal
    [76, 202], [62, 202], [48, 202], [35, 202], [22, 202], // 10..14: 5 holes left to corner
    [22, 186], [22, 170], [22, 154], [22, 138] // wait: 18 is [22, 154] and 19 (next Q idx 0) is [22, 138]!
  ];
  // Wait: baseQ above had 19 items ending at [22, 138], which would duplicate Q1[0]!
  // Let's make baseQ 19 items ending at [22, 154]:
  // 0: [138, 318] (1)
  // 1..5: [138, 302], [138, 286], [138, 270], [138, 254], [138, 238] (5)
  // 6..9: [126, 224], [114, 214], [102, 206], [90, 202] (4)
  // 10..14: [76, 202], [62, 202], [48, 202], [35, 202], [22, 202] (5)
  // 15..18: [22, 186], [22, 170], [22, 154] -> that's 3! Where is the 4th?
  // Bottom tip has 5 holes: [138, 318] (0), [154, 318], [170, 318] (entry), [186, 318], [202, 318]!
  // Notice: [202, 318] is Q3's idx 14 (corner), [186, 318] is idx 15, [170, 318] is idx 16 (entry), [154, 318] is idx 17... wait that's 18!
  // Let's add 1 more hole on the tip or side so each quadrant is 19:
  // If tip is 5 holes ([22,202], [22,186], [22,170], [22,154], [22,138]):
  //   idx 14 = [22, 202] (corner)
  //   idx 15 = [22, 186]
  //   idx 16 = [22, 170] -> Wait: entry is idx 17 (start 19 - 2 = 17)!
  //   So idx 17 must be [22, 170], idx 18 must be [22, 154], and idx 19 (Q1[0]) = [22, 138]!
  //   That means idx 15 = [22, 202] (corner), idx 16 = [22, 186], idx 17 = [22, 170] (P2 entry), idx 18 = [22, 154]!
  //   Then idx 10..14 (5 holes before corner [22, 202]) = [92, 202], [78, 202], [64, 202], [50, 202], [36, 202]!
  //   And idx 6..9 (4-hole diagonal) = [132, 228], [122, 218], [112, 210], [102, 204]!
  //   And idx 1..5 (5 holes up) = [138, 304], [138, 290], [138, 276], [138, 262], [138, 246]!
  const exactQ = [
    [138, 318], // 0: P1 start
    [138, 304], [138, 290], [138, 276], [138, 262], [138, 246], // 1..5
    [130, 232], [120, 222], [110, 212], [100, 204], // 6..9
    [88, 202], [74, 202], [60, 202], [46, 202], [34, 202], // 10..14
    [22, 202], [22, 186], [22, 170], [22, 154] // 15..18 (17 = P2 entry)
  ];
  const all = [];
  for (let q = 0; q < 4; q++) {
    for (const [x, y] of exactQ) {
      let rx = x - 170;
      let ry = y - 170;
      for (let k = 0; k < q; k++) {
        const nx = -ry;
        const ny = rx;
        rx = nx;
        ry = ny;
      }
      all.push([170 + rx, 170 + ry]);
    }
  }
  return all;
}

const PTS_4P = build4PTrack76();

function getPoint(playerCount, pl, pos) {
  if (playerCount === 2) {
    if (pos >= 100) {
      const slot = pos - 100; // 0..3 (slot 1..4)
      return pl === 'p1' ? [140, 354 - slot * 20] : [140, 46 + slot * 20];
    }
    return PTS_2P[((pos % 56) + 56) % 56];
  }
  if (pos >= 100) {
    const s = pos - 100;
    if (pl === 'p1') return [170, 298 - s * 16];
    if (pl === 'p2') return [42 + s * 16, 170];
    if (pl === 'p3') return [170, 42 + s * 16];
    return [298 - s * 16, 170];
  }
  return PTS_4P[((pos % 76) + 76) % 76];
}

function CardVisual({ card, eager = false }) {
  const [imgErr, setImgErr] = useState(false);
  const src = cardImageSrc(card);
  if (src && !imgErr) {
    return (
      <img
        src={src}
        alt={cardImageAlt(card)}
        width={240}
        height={360}
        loading={eager ? 'eager' : 'lazy'}
        draggable={false}
        onError={() => setImgErr(true)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 9, display: 'block', pointerEvents: 'none' }}
      />
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  const ink = isRed ? '#DC2626' : '#111827';
  const badge = CARD_RULES[card.rank]?.badge || card.rank;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', width: '100%', color: ink, background: '#FFFFFF', borderRadius: 9, padding: '5px 6px' }}>
      <div style={{ alignSelf: 'flex-start', lineHeight: 1, fontWeight: 900, fontSize: '0.8rem' }}>
        {card.rank}<span style={{ fontSize: '0.68rem', marginLeft: 1 }}>{card.suit}</span>
      </div>
      <div style={{ fontSize: badge.length > 3 ? '0.68rem' : '1.08rem', fontWeight: 900, lineHeight: 1.05, textAlign: 'center' }}>
        {badge}
      </div>
      <div style={{ alignSelf: 'flex-end', lineHeight: 1, fontWeight: 900, fontSize: '0.8rem', transform: 'rotate(180deg)' }}>
        {card.rank}<span style={{ fontSize: '0.68rem', marginLeft: 1 }}>{card.suit}</span>
      </div>
    </div>
  );
}

export function JackarooGame({ lobbyConfig }) {
  const initialCount = lobbyConfig?.playerCount === 4 ? 4 : 2;
  const playMode = lobbyConfig?.mode || 'bot';
  const difficulty = lobbyConfig?.difficulty || 'medium';

  const [game, setGame] = useState(() => createJackarooState({ playerCount: initialCount, mode: playMode, difficulty }));
  const [selectedCard, setSelectedCard] = useState(null);
  const [optionMode, setOptionMode] = useState(null); // 'enter' | 'move' | 'discard_opp' for 2-option cards
  const [selectedStone, setSelectedStone] = useState(null); // { player, ballIdx }
  const [splitA, setSplitA] = useState(3);
  const [splitBallA, setSplitBallA] = useState(null);
  const [isHopping, setIsHopping] = useState(false);
  const [hopOverride, setHopOverride] = useState(null);
  const [passReady, setPassReady] = useState(true);
  const [turnTimer, setTurnTimer] = useState(TURN_SECONDS);
  const [showHelp, setShowHelp] = useState(false);
  const [toast, setToast] = useState('');
  const [status, setStatus] = useState('52 cards shuffled! Tap a card to begin.');
  const [marbleSkin, setMarbleSkin] = useState('marble-neon');
  const [boardTheme, setBoardTheme] = useState('board-wood');
  const [profileAvatar, setProfileAvatar] = useState('🎮');
  const [profileName, setProfileName] = useState('You');
  const recordedWinRef = useRef(false);
  const timersRef = useRef([]);

  useEffect(() => {
    const eco = readEconomy();
    if (eco.equippedMarble) setMarbleSkin(eco.equippedMarble);
    if (eco.equippedBoard) setBoardTheme(eco.equippedBoard);
    const prof = readLocalProgress();
    if (prof.avatar) setProfileAvatar(prof.avatar);
    if (prof.displayName) setProfileName(prof.displayName);
    return () => timersRef.current.forEach(clearTimeout);
  }, []);

  const skin = MARBLE_SKINS[marbleSkin] || MARBLE_SKINS['marble-neon'];
  const theme = BOARD_THEMES[boardTheme] || BOARD_THEMES['board-wood'];
  const activePlayers = getActivePlayers(game.playerCount);
  const controlledPlayer = getControlledPlayer(game, game.turn);
  const allMovesForCard = selectedCard ? getLegalMoves(game, game.turn, selectedCard) : [];
  const filteredMoves = optionMode
    ? allMovesForCard.filter((m) => m.type === optionMode)
    : allMovesForCard;

  const isHumanTurn = game.mode === 'passplay' ? passReady : game.turn === 'p1';
  const activeHand = game.hands[game.turn] || [];
  const lastPlayed = game.discardPile[game.discardPile.length - 1] || null;

  const executeMove = useCallback((player, card, move) => {
    if (isHopping || game.winner) return;

    const finishMove = () => {
      const { state: next, log } = applyJackarooMove(game, player, card.id, move);
      setGame(next);
      setSelectedCard(null);
      setOptionMode(null);
      setSelectedStone(null);
      setSplitBallA(null);
      setHopOverride(null);
      setIsHopping(false);
      setStatus(log);
      if (next.mode === 'passplay' && !next.winner) setPassReady(false);

      if (move.kills?.length) {
        playSound('capture');
        setToast('NICE HIT!');
        setTimeout(() => setToast(''), 1400);
      } else if (move.dest >= 100 || move.destA >= 100 || move.destB >= 100) {
        playSound('win');
        setToast('HOME SAFE!');
        setTimeout(() => setToast(''), 1400);
      } else {
        playSound('tap');
      }

      if (next.winner && !recordedWinRef.current) {
        recordedWinRef.current = true;
        const won = next.winner === 'p1' || next.winner === 'team_1_3';
        recordLocalGameResult({ slug: 'jackaroo', won, score: won ? 450 : 120 });
      }
    };

    if (move.type === 'move' && Array.isArray(move.path) && move.path.length > 0) {
      setIsHopping(true);
      const tp = move.targetPlayer || player;
      move.path.forEach((pos, idx) => {
        const tid = setTimeout(() => {
          playSound('tap');
          setHopOverride({ player: tp, ballIdx: move.ballIdx, pos });
          if (idx === move.path.length - 1) {
            const endTid = setTimeout(finishMove, 140);
            timersRef.current.push(endTid);
          }
        }, idx * 180);
        timersRef.current.push(tid);
      });
    } else {
      finishMove();
    }
  }, [game, isHopping]);

  // 30s turn timer — auto-plays a random legal move at 0
  useEffect(() => {
    if (game.winner || isHopping) return undefined;
    if (game.mode === 'passplay' && !passReady) return undefined;
    setTurnTimer(TURN_SECONDS);
    const id = setInterval(() => {
      setTurnTimer((t) => {
        if (t <= 1) {
          clearInterval(id);
          const pick = chooseJackarooBotMove(game, game.turn, 'easy');
          if (pick) executeMove(game.turn, pick.card, pick.move);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [game, isHopping, passReady, executeMove]);

  // Bot turn
  useEffect(() => {
    if (game.winner || isHopping || game.mode === 'passplay' || game.turn === 'p1') return undefined;
    const tid = setTimeout(() => {
      const pick = chooseJackarooBotMove(game, game.turn, game.difficulty || difficulty);
      if (pick) executeMove(game.turn, pick.card, pick.move);
    }, 700);
    return () => clearTimeout(tid);
  }, [game, isHopping, difficulty, executeMove]);

  const restartGame = (count = game.playerCount) => {
    timersRef.current.forEach(clearTimeout);
    recordedWinRef.current = false;
    setGame(createJackarooState({ playerCount: count, mode: game.mode, difficulty }));
    setSelectedCard(null);
    setOptionMode(null);
    setSelectedStone(null);
    setSplitBallA(null);
    setHopOverride(null);
    setIsHopping(false);
    setPassReady(true);
    setStatus('New 52-card Jackaroo match started!');
  };

  const getDisplayPos = (pl, idx) => {
    if (hopOverride && hopOverride.player === pl && hopOverride.ballIdx === idx) return hopOverride.pos;
    return game.marbles[pl][idx];
  };

  // Which stones are tappable right now?
  const isStoneSelectable = (pl, idx) => {
    if (!isHumanTurn || !selectedCard || isHopping) return false;
    if (optionMode === 'discard_opp') return false;
    if (selectedCard.rank === '7' && splitBallA !== null) {
      return pl === controlledPlayer && idx !== splitBallA && filteredMoves.some((m) => m.type === 'split7' && m.ballA === splitBallA && m.ballB === idx && m.stepsA === splitA);
    }
    if (selectedCard.rank === 'J' && selectedStone) {
      return pl !== controlledPlayer && filteredMoves.some((m) => m.type === 'swap' && m.myBallIdx === selectedStone.ballIdx && m.oppPlayer === pl && m.oppBallIdx === idx);
    }
    return filteredMoves.some(
      (m) =>
        (m.type === 'enter' && m.targetPlayer === pl && m.ballIdx === idx) ||
        (m.type === 'move' && m.targetPlayer === pl && m.ballIdx === idx) ||
        (m.type === 'swap' && m.targetPlayer === pl && m.myBallIdx === idx) ||
        (m.type === 'split7' && m.targetPlayer === pl && m.ballA === idx)
    );
  };

  const handleStoneTap = (pl, idx) => {
    if (!isStoneSelectable(pl, idx) || !selectedCard) return;

    if (selectedCard.rank === 'J') {
      if (!selectedStone) {
        setSelectedStone({ player: pl, ballIdx: idx });
        setStatus('Now tap an opponent’s stone to swap.');
        return;
      }
      const swapMove = filteredMoves.find((m) => m.type === 'swap' && m.myBallIdx === selectedStone.ballIdx && m.oppPlayer === pl && m.oppBallIdx === idx);
      if (swapMove) executeMove(game.turn, selectedCard, swapMove);
      return;
    }

    if (selectedCard.rank === '7') {
      if (splitBallA === null) {
        const hasSplit = filteredMoves.some((m) => m.type === 'split7' && m.ballA === idx);
        if (hasSplit) {
          setSplitBallA(idx);
          setStatus('Pick step split (1–6) and tap your second stone.');
          return;
        }
      } else {
        const splitMove = filteredMoves.find((m) => m.type === 'split7' && m.ballA === splitBallA && m.ballB === idx && m.stepsA === splitA);
        if (splitMove) {
          executeMove(game.turn, selectedCard, splitMove);
          return;
        }
      }
    }

    const matching = filteredMoves.filter((m) => (m.type === 'enter' || m.type === 'move') && m.targetPlayer === pl && m.ballIdx === idx);
    if (matching.length === 1) {
      executeMove(game.turn, selectedCard, matching[0]);
    } else if (matching.length > 1) {
      setSelectedStone({ player: pl, ballIdx: idx });
      setStatus('Tap a glowing destination hole!');
    }
  };

  const highlightedDestinations = selectedStone
    ? filteredMoves.filter((m) => m.type === 'move' && m.targetPlayer === selectedStone.player && m.ballIdx === selectedStone.ballIdx)
    : selectedCard && optionMode !== 'discard_opp'
      ? filteredMoves.filter((m) => m.type === 'move')
      : [];

  const canEnterLane = (card) =>
    getLegalMoves(game, game.turn, card).some((m) => (typeof m.dest === 'number' && m.dest >= 100) || (typeof m.destA === 'number' && m.destA >= 100) || (typeof m.destB === 'number' && m.destB >= 100));

  const onlyBurn = selectedCard && allMovesForCard.length === 1 && allMovesForCard[0].type === 'burn';
  const isDiscardAction = selectedCard && (selectedCard.rank === 'Q' || optionMode === 'discard_opp');
  const showDiscardPicker = isDiscardAction && game.mode === 'passplay';
  const discardTargetOpp = isDiscardAction ? allMovesForCard.find((m) => m.type === 'discard_opp')?.oppPlayer : null;

  return (
    <div style={{ textAlign: 'center', background: theme.bg, borderRadius: 20, padding: '12px 10px 16px', border: `1px solid ${theme.boardStroke}55`, maxWidth: 480, margin: '0 auto', position: 'relative' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {lobbyConfig?.onBackToLobby && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={lobbyConfig.onBackToLobby}>← Lobby</button>
          )}
          <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '4px 8px', borderRadius: 99, background: 'rgba(0,0,0,0.45)', color: '#FDE047' }}>
            DECK {game.deck.length}/52
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: '0.74rem',
              fontWeight: 900,
              padding: '4px 9px',
              borderRadius: 99,
              background: turnTimer <= 5 ? 'rgba(255,46,166,0.28)' : 'rgba(0,0,0,0.45)',
              color: turnTimer <= 5 ? '#FF2EA6' : '#00E5FF',
              border: turnTimer <= 5 ? '1px solid #FF2EA6' : '1px solid rgba(0,229,255,0.3)'
            }}
          >
            <Icon name="ui-timer" size={14} alt="" />
            <span>{turnTimer}s</span>
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowHelp(true)}>? Rules</button>
          {[2, 4].map((c) => (
            <button key={c} type="button" className={`pill ${game.playerCount === c ? 'active' : ''}`} onClick={() => restartGame(c)}>{c}P</button>
          ))}
        </div>
      </div>

      {/* Player Chips */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        {activePlayers.map((pl) => {
          const isTurn = game.turn === pl;
          return (
            <div
              key={pl}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 99,
                background: isTurn ? 'rgba(255,46,166,0.18)' : 'rgba(0,0,0,0.38)',
                border: isTurn ? `2px solid ${turnTimer <= 5 ? '#FF2EA6' : PLAYER_COLORS[pl].main}` : '1px solid rgba(255,255,255,0.1)',
                fontSize: '0.74rem',
                fontWeight: 700
              }}
            >
              {pl === 'p1' ? <Avatar value={profileAvatar} size={20} /> : <Icon name="lobby-bot" size={20} alt="Bot" />}
              <span>{pl === 'p1' ? profileName : pl.toUpperCase()}</span>
              <span style={{ opacity: 0.85, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Icon name="jk-card-back" size={14} alt="" />
                {game.hands[pl].length}
              </span>
            </div>
          );
        })}
      </div>

      {toast && (
        <div style={{ position: 'absolute', top: 64, left: '50%', transform: 'translateX(-50%)', zIndex: 20, padding: '6px 16px', borderRadius: 99, background: '#FF2EA6', color: '#FFF', fontWeight: 900, fontSize: '0.88rem', boxShadow: '0 8px 24px rgba(255,46,166,0.5)' }}>
          {toast}
        </div>
      )}

      {/* Board SVG */}
      {game.playerCount === 2 ? (
        <svg viewBox="0 0 280 400" style={{ width: '100%', maxWidth: 290, margin: '0 auto 8px', display: 'block', filter: 'drop-shadow(0 14px 26px rgba(0,0,0,0.55))' }}>
          <defs>
            {Object.entries(PLAYER_COLORS).map(([pl, cfg]) => (
              <radialGradient key={pl} id={`jstone2-${pl}`} cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor={cfg.hi} />
                <stop offset="55%" stopColor={cfg.main} />
                <stop offset="100%" stopColor={cfg.dark} />
              </radialGradient>
            ))}
          </defs>
          <rect x="12" y="10" width="256" height="380" rx="48" fill={theme.boardFill} stroke={theme.boardStroke} strokeWidth="3.5" />
          {/* Connected Star Shortcut Bridges (47 <-> 5 and 19 <-> 33) */}
          <line x1={PTS_2P[47][0]} y1={PTS_2P[47][1]} x2={PTS_2P[5][0]} y2={PTS_2P[5][1]} stroke="#FDE047" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1={PTS_2P[19][0]} y1={PTS_2P[19][1]} x2={PTS_2P[33][0]} y2={PTS_2P[33][1]} stroke="#FDE047" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="4 4" />
          {/* 56 Outer Holes */}
          {PTS_2P.map(([x, y], i) => {
            const destMove = highlightedDestinations.find((m) => m.dest === i);
            const isStar = STAR_2P.has(i);
            return (
              <g key={i} onClick={() => destMove && executeMove(game.turn, selectedCard, destMove)} style={{ cursor: destMove ? 'pointer' : 'default' }}>
                <circle cx={x} cy={y} r={destMove ? 7.5 : 5} fill={destMove ? '#C5F36A' : theme.holeFill} stroke={isStar ? '#FDE047' : theme.holeStroke} strokeWidth={isStar ? 1.5 : 0.9} />
                {isStar && <text x={x} y={y + 2.5} textAnchor="middle" fill="#FDE047" fontSize="6.5" fontWeight="900">★</text>}
              </g>
            );
          })}
          {/* 4-Hole Home Lanes */}
          {[0, 1, 2, 3].map((slot) => {
            const [x1, y1] = getPoint(2, 'p1', 100 + slot);
            const [x2, y2] = getPoint(2, 'p2', 100 + slot);
            const d1 = highlightedDestinations.find((m) => m.dest === 100 + slot);
            const d2 = highlightedDestinations.find((m) => m.dest === 100 + slot);
            return (
              <g key={`lane-${slot}`}>
                <circle cx={x1} cy={y1} r={d1 ? 7.5 : 5.6} fill={d1 ? '#C5F36A' : theme.holeFill} stroke={PLAYER_COLORS.p1.main} strokeWidth="2" onClick={() => d1 && executeMove(game.turn, selectedCard, d1)} />
                <circle cx={x2} cy={y2} r={d2 ? 7.5 : 5.6} fill={theme.holeFill} stroke={PLAYER_COLORS.p2.main} strokeWidth="2" />
              </g>
            );
          })}
          {/* Center Discard Pile */}
          {lastPlayed ? (
            <g transform="translate(140 200) rotate(-6)">
              <rect x="-22" y="-33" width="44" height="66" rx="6" fill="#0D0A18" stroke="#D1D5DB" strokeWidth="1" />
              <image
                href={cardImageSrc(lastPlayed) || undefined}
                x="-22"
                y="-33"
                width="44"
                height="66"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
          ) : (
            <g transform="translate(140 200)">
              <image
                href="/artwork/games/jackaroo/jk-discard-pile-192.webp"
                x="-20"
                y="-20"
                width="40"
                height="40"
                opacity="0.7"
              />
            </g>
          )}
          {/* Stones */}
          {['p1', 'p2'].map((pl) =>
            [0, 1, 2, 3].map((idx) => {
              const pos = getDisplayPos(pl, idx);
              const nest = pl === 'p1' ? [[54, 326], [68, 340], [54, 354], [40, 340]] : [[226, 46], [240, 60], [226, 74], [212, 60]];
              const [cx, cy] = pos < 0 ? nest[idx] : getPoint(2, pl, pos);
              const active = isStoneSelectable(pl, idx);
              return (
                <g key={`${pl}-${idx}`} onClick={() => handleStoneTap(pl, idx)} style={{ cursor: active ? 'pointer' : 'default' }}>
                  <circle cx={cx} cy={cy} r={active ? 8.8 : 7} fill={`url(#jstone2-${pl})`} stroke={active ? '#C5F36A' : skin.ring} strokeWidth={active ? 2.4 : 1.4} />
                  <circle cx={cx - 2} cy={cy - 2} r="2" fill="rgba(255,255,255,0.85)" />
                  {skin.badge && <text x={cx} y={cy + 3} textAnchor="middle" fontSize="8">{skin.badge}</text>}
                </g>
              );
            })
          )}
        </svg>
      ) : (
        <svg viewBox="0 0 340 340" style={{ width: '100%', maxWidth: 320, margin: '0 auto 8px', display: 'block', filter: 'drop-shadow(0 14px 26px rgba(0,0,0,0.55))' }}>
          <defs>
            {Object.entries(PLAYER_COLORS).map(([pl, cfg]) => (
              <radialGradient key={pl} id={`jstone4-${pl}`} cx="32%" cy="28%" r="70%">
                <stop offset="0%" stopColor={cfg.hi} />
                <stop offset="55%" stopColor={cfg.main} />
                <stop offset="100%" stopColor={cfg.dark} />
              </radialGradient>
            ))}
          </defs>
          {/* Plus-shaped 4-Arm Board */}
          <path d="M126,12 H214 V108 L232,126 H328 V214 H232 L214,232 V328 H126 V232 L108,214 H12 V126 H108 L126,108 Z" fill={theme.boardFill} stroke={theme.boardStroke} strokeWidth="3.5" strokeLinejoin="round" />
          {/* 76 Outer Holes */}
          {PTS_4P.map(([x, y], i) => {
            const destMove = highlightedDestinations.find((m) => m.dest === i);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={destMove ? 6.5 : 4.2}
                fill={destMove ? '#C5F36A' : theme.holeFill}
                stroke={theme.holeStroke}
                strokeWidth="0.9"
                onClick={() => destMove && executeMove(game.turn, selectedCard, destMove)}
                style={{ cursor: destMove ? 'pointer' : 'default' }}
              />
            );
          })}
          {/* 4 Home Lanes */}
          {[0, 1, 2, 3].map((slot) =>
            activePlayers.map((pl) => {
              const [hx, hy] = getPoint(4, pl, 100 + slot);
              const d = highlightedDestinations.find((m) => m.dest === 100 + slot);
              return (
                <circle
                  key={`h-${pl}-${slot}`}
                  cx={hx}
                  cy={hy}
                  r={d ? 6.5 : 4.8}
                  fill={d ? '#C5F36A' : theme.holeFill}
                  stroke={PLAYER_COLORS[pl].main}
                  strokeWidth="1.8"
                  onClick={() => d && executeMove(game.turn, selectedCard, d)}
                />
              );
            })
          )}
          {lastPlayed && (
            <g transform="translate(170 170) rotate(-6)">
              <rect x="-16" y="-23" width="32" height="46" rx="5" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.3" />
              <text x="0" y="5" textAnchor="middle" fill={lastPlayed.suit === '♥' || lastPlayed.suit === '♦' ? '#DC2626' : '#111827'} fontSize="13" fontWeight="900">
                {lastPlayed.rank}{lastPlayed.suit}
              </text>
            </g>
          )}
          {activePlayers.map((pl) =>
            [0, 1, 2, 3].map((idx) => {
              const pos = getDisplayPos(pl, idx);
              const nests = { p1: [70, 270], p2: [70, 70], p3: [270, 70], p4: [270, 270] };
              const offs = [[0, -11], [11, 0], [0, 11], [-11, 0]];
              const [cx, cy] = pos < 0 ? [nests[pl][0] + offs[idx][0], nests[pl][1] + offs[idx][1]] : getPoint(4, pl, pos);
              const active = isStoneSelectable(pl, idx);
              return (
                <g key={`${pl}-${idx}`} onClick={() => handleStoneTap(pl, idx)} style={{ cursor: active ? 'pointer' : 'default' }}>
                  <circle cx={cx} cy={cy} r={active ? 7.8 : 6.2} fill={`url(#jstone4-${pl})`} stroke={active ? '#C5F36A' : skin.ring} strokeWidth={active ? 2.2 : 1.2} />
                  <circle cx={cx - 1.6} cy={cy - 1.6} r="1.8" fill="rgba(255,255,255,0.85)" />
                </g>
              );
            })
          )}
        </svg>
      )}

      {/* Pass & Play Hand Privacy Curtain */}
      {!game.winner && game.mode === 'passplay' && !passReady ? (
        <div className="glass-card" style={{ padding: 18, marginTop: 8 }}>
          <p style={{ margin: '0 0 10px', fontWeight: 800 }}>Pass the device to {PLAYER_COLORS[game.turn].name} ({game.turn.toUpperCase()})</p>
          <button type="button" className="btn btn-primary" onClick={() => setPassReady(true)}>I’m Ready — Show Hand</button>
        </div>
      ) : !game.winner ? (
        <>
          <p style={{ fontSize: '0.82rem', margin: '4px 0 8px', color: '#ECFDF5', fontWeight: 600 }}>{status}</p>

          {/* 2-Option Pills (A, 2, 10, K) or Burn */}
          {selectedCard && isHumanTurn && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              {CARD_RULES[selectedCard.rank]?.enter && allMovesForCard.some((m) => m.type === 'enter') && (
                <button type="button" className={`btn btn-sm ${optionMode === 'enter' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => {
                  const enterMove = allMovesForCard.find((m) => m.type === 'enter');
                  if (enterMove) executeMove(game.turn, selectedCard, enterMove);
                }}>
                  New Stone
                </button>
              )}
              {allMovesForCard.some((m) => m.type === 'move') && CARD_RULES[selectedCard.rank]?.enter && (
                <button type="button" className={`btn btn-sm ${optionMode === 'move' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setOptionMode('move'); setStatus('Tap a pulsing stone to move.'); }}>
                  Move {selectedCard.rank === 'A' ? '1 / 11' : selectedCard.rank === 'K' ? '13' : selectedCard.rank}
                </button>
              )}
              {(selectedCard.rank === '10' || selectedCard.rank === 'Q') && allMovesForCard.some((m) => m.type === 'discard_opp') && (
                <button
                  type="button"
                  className={`btn btn-sm ${optionMode === 'discard_opp' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    const dMove = allMovesForCard.find((m) => m.type === 'discard_opp');
                    if (game.mode !== 'passplay' && dMove) {
                      executeMove(game.turn, selectedCard, dMove);
                    } else {
                      setOptionMode('discard_opp');
                      setStatus(`${dMove?.oppPlayer?.toUpperCase()}: Pick which card to discard.`);
                    }
                  }}
                >
                  Opponent Discards Card
                </button>
              )}
              {onlyBurn && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => executeMove(game.turn, selectedCard, allMovesForCard[0])}>
                  Discard {selectedCard.id}
                </button>
              )}
            </div>
          )}

          {/* 7 Split Stepper */}
          {selectedCard?.rank === '7' && splitBallA !== null && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: '0.78rem' }}>Split:</span>
              <input type="range" min={1} max={6} value={splitA} onChange={(e) => setSplitA(Number(e.target.value))} />
              <strong style={{ color: '#C5F36A' }}>{splitA} + {7 - splitA}</strong>
            </div>
          )}

          {/* Discard Choice Overlay (10) */}
          {showDiscardPicker && discardTargetOpp && (
            <div className="glass-card" style={{ padding: 12, marginBottom: 10 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, marginBottom: 8 }}>Choose a face-down card to discard from {discardTargetOpp.toUpperCase()}</div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                {game.hands[discardTargetOpp].map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => executeMove(game.turn, selectedCard, { type: 'discard_opp', oppPlayer: discardTargetOpp, oppCardIdx: idx })}
                    style={{ width: 52, height: 78, padding: 0, borderRadius: 8, border: '2px solid #FF2EA6', background: '#140D24', cursor: 'pointer', overflow: 'hidden' }}
                  >
                    <img
                      src={cardBackSrc()}
                      alt="Face-down card"
                      width={240}
                      height={360}
                      draggable={false}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6, display: 'block' }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Hand Cards */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', paddingTop: 14 }}>
            {activeHand.map((card, i) => {
              const active = selectedCard?.id === card.id;
              const playable = !isHumanTurn || getLegalMoves(game, game.turn, card).length > 0;
              const finishBadge = isHumanTurn && canEnterLane(card);
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={!isHumanTurn || isHopping}
                  onClick={() => {
                    setSelectedCard(card);
                    setOptionMode(null);
                    setSelectedStone(null);
                    setSplitBallA(null);
                    setStatus(`${card.id}: ${RULE_DESC[card.rank]} — Choose a stone!`);
                  }}
                  style={{
                    position: 'relative',
                    width: 'clamp(74px, 18vw, 108px)',
                    aspectRatio: '2 / 3',
                    borderRadius: 11,
                    padding: 0,
                    border: active ? '2.5px solid #C5F36A' : '1px solid rgba(255,255,255,0.18)',
                    background: 'transparent',
                    boxShadow: active
                      ? '0 0 24px rgba(255,46,166,0.65), 0 0 14px rgba(0,229,255,0.45)'
                      : '0 8px 18px rgba(0,0,0,0.48)',
                    opacity: playable ? 1 : 0.5,
                    filter: playable ? 'none' : 'grayscale(0.4)',
                    transform: active ? 'translateY(-14px) scale(1.06)' : `rotate(${(i - (activeHand.length - 1) / 2) * 2.5}deg)`,
                    transition: 'transform 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease',
                    cursor: isHumanTurn ? 'pointer' : 'default'
                  }}
                >
                  {finishBadge && (
                    <span style={{ position: 'absolute', top: -8, right: -4, zIndex: 2, fontSize: '0.58rem', fontWeight: 900, padding: '2px 5px', borderRadius: 99, background: '#C5F36A', color: '#07060B' }}>
                      Finish
                    </span>
                  )}
                  <CardVisual card={card} eager />
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <GameResultBanner
          slug="jackaroo"
          won={game.winner === 'p1' || game.winner === 'team_1_3'}
          score={game.winner === 'p1' || game.winner === 'team_1_3' ? 450 : 120}
          detail={`Winner: ${game.winner.toUpperCase()}`}
          onPlayAgain={() => restartGame(game.playerCount)}
        />
      )}

      {/* Card Rules Modal */}
      {showHelp && (
        <div className="tp-modal-backdrop" onClick={() => setShowHelp(false)}>
          <div className="tp-modal-card" style={{ maxWidth: 460, textAlign: 'left' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>Jackaroo Card Rules</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowHelp(false)}>Close</button>
            </div>
            <div style={{ display: 'grid', gap: 6, fontSize: '0.84rem' }}>
              {Object.entries(RULE_DESC).map(([rk, desc]) => (
                <div key={rk} style={{ display: 'flex', gap: 10 }}>
                  <strong style={{ minWidth: 28, color: '#FDE047' }}>{rk}</strong>
                  <span>{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

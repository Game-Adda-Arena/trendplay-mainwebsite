export const CATEGORIES = [
  { id: 'all', label: 'All Games' },
  { id: 'trending', label: 'Trending Games' },
  { id: 'word', label: 'Word & Language' },
  { id: 'logic', label: 'Logic & Numbers' },
  { id: 'movies', label: 'Movies & Entertainment' },
  { id: 'world', label: 'World & Knowledge' },
  { id: 'quick', label: 'Quick Play' },
  { id: 'board', label: 'Board Games' }
];

export const GAMES = [
  {
    slug: 'shabd-guess',
    title: 'Shabd Guess',
    tagline: 'Crack the 5-letter Hindi-English fusion word.',
    category: 'word',
    categoryLabel: 'Word & Language',
    trending: true,
    accent: '#FF2EA6',
    hasDaily: true,
    multiplayer: true,
    featured: true,
    maxAttempts: 5,
    description: 'Free Wordle India-style daily 5-letter Hindi & English word puzzle with instant tile feedback and sharable grids.',
    instructions: [
      'Guess the 5-letter target word in 6 attempts.',
      'Magenta marks the right letter in the exact slot.',
      'Amber marks a correct letter in a different slot.'
    ]
  },
  {
    slug: 'word-groups',
    title: 'Word Groups',
    tagline: 'Group 16 clues into 4 hidden themes.',
    category: 'word',
    categoryLabel: 'Word & Language',
    accent: '#7CF7C4',
    hasDaily: true,
    multiplayer: false,
    maxAttempts: 4,
    description: 'Free Connections-style 16-word category puzzle — group 4 hidden themes before running out of mistakes.',
    instructions: [
      'Pick 4 tiles that share a hidden link.',
      'Submit to lock in the group.',
      'You have 4 mistakes allowed.'
    ]
  },
  {
    slug: 'word-ladder',
    title: 'Word Ladder',
    tagline: 'Bridge two words one letter at a time.',
    category: 'word',
    categoryLabel: 'Word & Language',
    trending: true,
    accent: '#A6E22E',
    hasDaily: true,
    multiplayer: false,
    maxAttempts: 12,
    description: 'Free daily 4-letter Word Ladder puzzle — morph the start word into the target word one letter at a time.',
    instructions: [
      'Change exactly one letter per move.',
      'Reach the target word in as few moves as possible.',
      'Beat par for maximum bonus points.'
    ]
  },
  {
    slug: 'lock-code',
    title: 'Lock Code',
    tagline: 'Break the 4-digit vault cipher.',
    category: 'logic',
    categoryLabel: 'Logic & Numbers',
    trending: true,
    accent: '#F5D042',
    hasDaily: true,
    multiplayer: true,
    maxAttempts: 8,
    description: 'Free 4-digit PIN & Mastermind-style code-breaking puzzle using exact and misplaced digit signals.',
    instructions: [
      'Enter any 4-digit code (0–9).',
      'Exact indicates right digit in the right slot.',
      'Present indicates right digit in the wrong slot.'
    ]
  },
  {
    slug: 'sudoku-mini',
    title: 'Sudoku Mini',
    tagline: '4×4 Mini, 6×6 Medium & 9×9 Classic Sudoku grids.',
    category: 'logic',
    categoryLabel: 'Logic & Numbers',
    accent: '#60A5FA',
    hasDaily: true,
    multiplayer: false,
    description: 'Choose 4×4 Mini, 6×6 Medium, or 9×9 Classic Sudoku and fill every row, column, and sub-box without repeats.',
    instructions: [
      'Pick 4×4 Mini (1–4), 6×6 Medium (1–6), or 9×9 Classic (1–9).',
      'Avoid duplicate numbers in any row, column, or box.',
      'Complete fast for a speed bonus.'
    ]
  },
  {
    slug: 'number-wordle',
    title: 'Number Wordle',
    tagline: 'Deduce the hidden arithmetic equation.',
    category: 'logic',
    categoryLabel: 'Logic & Numbers',
    accent: '#34D399',
    hasDaily: true,
    multiplayer: true,
    maxAttempts: 6,
    description: 'Solve a valid 8-character equation using digits and +, -, *, =.',
    instructions: [
      'Enter an 8-character mathematically true equation.',
      'Magenta marks exact position matches.',
      'Amber marks characters used elsewhere.'
    ]
  },
  {
    slug: 'emoji-film',
    title: 'Emoji Film',
    tagline: 'Decode iconic cinema from raw symbols.',
    category: 'movies',
    categoryLabel: 'Movies & Entertainment',
    accent: '#F97316',
    hasDaily: true,
    multiplayer: true,
    maxAttempts: 3,
    description: 'Read emoji storyboards and identify blockbuster Indian and world films.',
    instructions: [
      'Study the emoji clue sequence.',
      'Select or type the film title.',
      'Unlock extra hints on missed attempts.'
    ]
  },
  {
    slug: 'film-link',
    title: 'Film Link',
    tagline: 'Connect cinema dots in the fewest hops.',
    category: 'movies',
    categoryLabel: 'Movies & Entertainment',
    trending: true,
    accent: '#FB7185',
    hasDaily: true,
    multiplayer: true,
    maxAttempts: 6,
    description: 'Bridge two movies via shared Cast, Director, Producer, or Music Director hops.',
    instructions: [
      'Pick a Cast, Director, Producer, or Music credit from the current film.',
      'Select another movie connected to that person to hop closer to the target.',
      'Reach the destination film in as few hops as possible before the 3-minute timer ends.'
    ]
  },
  {
    slug: 'dialogue-guess',
    title: 'Dialogue Guess',
    tagline: 'Name the film from one unforgettable line.',
    category: 'movies',
    categoryLabel: 'Movies & Entertainment',
    accent: '#E879F9',
    hasDaily: true,
    multiplayer: false,
    maxAttempts: 3,
    description: 'Test your movie recall with iconic lines and escalating clues.',
    instructions: [
      'Read the featured dialogue.',
      'Choose the matching movie title.',
      'Lock it in on the first clue for maximum score.'
    ]
  },
  {
    slug: 'song-guess',
    title: 'Song Guess',
    tagline: 'Spot the soundtrack from lyric hooks.',
    category: 'movies',
    categoryLabel: 'Movies & Entertainment',
    accent: '#38BDF8',
    hasDaily: true,
    multiplayer: false,
    maxAttempts: 3,
    description: 'Identify hit soundtracks from short lyric fragments and mood hints.',
    instructions: [
      'Read the opening lyric cue.',
      'Reveal extra clues if you need help.',
      'Pick the exact track title.'
    ]
  },
  {
    slug: 'flag-guess',
    title: 'Flag Guess',
    tagline: 'Read the colours. Call the nation.',
    category: 'world',
    categoryLabel: 'World & Knowledge',
    accent: '#4ADE80',
    hasDaily: true,
    multiplayer: true,
    description: 'Crisp vector flag recognition across global nations with streak tracking.',
    instructions: [
      'Inspect the displayed national flag.',
      'Pick the correct country from the four options.',
      'Keep your unbroken streak alive.'
    ]
  },
  {
    slug: 'country-guess',
    title: 'Country Guess',
    tagline: 'Deduce the nation from region & hints.',
    category: 'world',
    categoryLabel: 'World & Knowledge',
    accent: '#2DD4BF',
    hasDaily: true,
    multiplayer: true,
    maxAttempts: 6,
    description: 'Identify the target country using continent, capital clue, and hints.',
    instructions: [
      'Submit a country guess.',
      'Use unlocked region & landmark clues after each miss.',
      'Solve it within 6 guesses.'
    ]
  },
  {
    slug: 'higher-or-lower',
    title: 'Higher or Lower',
    tagline: 'Call the bigger number before the clock drops.',
    category: 'world',
    categoryLabel: 'World & Knowledge',
    accent: '#FACC15',
    hasDaily: false,
    multiplayer: false,
    description: 'Compare real-world populations, box office, and geography metrics.',
    instructions: [
      'Compare the challenger against the baseline stat.',
      'Tap Higher or Lower.',
      'Build the highest unbroken streak.'
    ]
  },
  {
    slug: 'memory-match',
    title: 'Memory Match',
    tagline: 'Clear the grid in minimal flips.',
    category: 'quick',
    categoryLabel: 'Quick Play',
    accent: '#A78BFA',
    hasDaily: false,
    multiplayer: false,
    description: 'Fast visual pair recall with move and elapsed-time scoring.',
    instructions: [
      'Flip two tiles at a time.',
      'Match identical arena emblems to lock them.',
      'Finish in fewer moves for a higher score.'
    ]
  },
  {
    slug: 'reaction-speed',
    title: 'Reaction Speed',
    tagline: 'Millisecond trigger discipline.',
    category: 'quick',
    categoryLabel: 'Quick Play',
    accent: '#FF2EA6',
    hasDaily: false,
    multiplayer: true,
    description: 'Wait for the Neon Magenta flash and strike instantly across 5 calibrated rounds.',
    instructions: [
      'Click Start to arm the panel.',
      'Strike the instant it flashes Neon Magenta.',
      'Your 5-round average reaction time decides your rank.'
    ]
  },
  {
    slug: 'would-you-rather',
    title: 'Would You Rather',
    tagline: 'Pick your side. See the split.',
    category: 'quick',
    categoryLabel: 'Quick Play',
    accent: '#FB923C',
    hasDaily: false,
    multiplayer: false,
    description: 'Rapid-fire dilemmas with instant split breakdowns and sharable cards.',
    instructions: [
      'Pick whichever option you stand behind.',
      'See how your choice compares.',
      'Share your verdict with friends.'
    ]
  },
  {
    slug: 'word-blanks',
    title: 'Word Blanks',
    tagline: 'Fill in the missing letters before lives run out.',
    category: 'word',
    categoryLabel: 'Word & Language',
    trending: true,
    accent: '#00E5FF',
    hasDaily: false,
    multiplayer: true,
    maxAttempts: 6,
    description: 'Guess hidden letters to reveal the secret word blank-by-blank — Solo, vs Bot, Pass & Play, or Online Rooms!',
    instructions: [
      'See the blank slots for the secret word (e.g. _ _ _ _).',
      'Guess one letter at a time — correct letters snap into all matching positions.',
      'In Pass & Play, Player 1 sets a secret word and Player 2 guesses it, then swap!'
    ]
  },
  {
    slug: 'dont-touch-color',
    title: "Don't Touch The Color",
    tagline: '3-minute reflex survival — avoid the forbidden color!',
    category: 'quick',
    categoryLabel: 'Quick Play',
    trending: true,
    accent: '#EF4444',
    hasDaily: false,
    multiplayer: false,
    description: 'Tap any safe color tile within 5 seconds while avoiding the announced forbidden color across a 3-minute survival rush.',
    instructions: [
      'Watch the announced Forbidden Color each round (e.g. DON’T TOUCH RED!).',
      'Tap any OTHER color tile within 5 seconds to earn points.',
      'Touching the forbidden color ends the game immediately; 5s timeout costs 1 life.'
    ]
  },
  {
    slug: 'tic-tac-toe',
    title: 'Tic-Tac-Toe',
    tagline: 'Classic 3×3 & Pro 5×5 neon duel.',
    category: 'board',
    categoryLabel: 'Board Games',
    accent: '#FF2EA6',
    hasDaily: false,
    multiplayer: true,
    description: 'Play 3×3 Classic or 5×5 (4-in-a-row) Tic-Tac-Toe against our Smart Bot or Pass & Play with a friend.',
    instructions: [
      'Choose 3×3 (3-in-a-row) or 5×5 (4-in-a-row) mode.',
      'Play solo vs Bot or 2-player Pass & Play on one screen.',
      'Complete a line horizontally, vertically, or diagonally to win.'
    ]
  },
  {
    slug: 'dots-and-boxes',
    title: 'Dots & Boxes',
    tagline: 'Connect dots, capture glowing boxes.',
    category: 'board',
    categoryLabel: 'Board Games',
    accent: '#00E5FF',
    hasDaily: false,
    multiplayer: true,
    description: 'Draw lines between glowing dots to close boxes, chain extra turns, and outscore your opponent.',
    instructions: [
      'Tap any faint edge between two dots to claim a line.',
      'Closing the 4th side of a box captures it and grants an extra turn.',
      'Player with the most captured boxes wins.'
    ]
  },
  {
    slug: 'chess',
    title: 'Chess',
    tagline: 'Full legal 8×8 strategy vs Bot or 2P.',
    category: 'board',
    categoryLabel: 'Board Games',
    trending: true,
    accent: '#F59E0B',
    hasDaily: false,
    multiplayer: true,
    description: 'Play full legal Chess with highlighted moves, check alerts, auto-Queen promotion, Smart Bot, and Pass & Play.',
    instructions: [
      'Tap any piece to highlight all legal destination squares.',
      'Protect your King from Check and trap the opponent King in Checkmate.',
      'Switch between vs Bot and 2-Player Pass & Play anytime.'
    ]
  },
  {
    slug: 'ludo',
    title: 'Ludo',
    tagline: 'Fast 5-minute dice race & captures.',
    category: 'board',
    categoryLabel: 'Board Games',
    trending: true,
    accent: '#A3E635',
    hasDaily: false,
    multiplayer: true,
    description: 'Roll the dice, unlock tokens on 6, capture rivals on unsafe tiles, and race home before the 5-minute clock ends.',
    instructions: [
      'Roll a 6 to bring a token out of your home yard.',
      'Land on rival tokens (outside star safe tiles) to send them back and earn a bonus roll.',
      'Bring all 4 tokens home or lead when the 5-minute clock ends.'
    ]
  },
  {
    slug: 'jackaroo',
    title: 'Jackaroo',
    tagline: '52-card marble strategy with custom rules.',
    category: 'board',
    categoryLabel: 'Board Games',
    trending: true,
    accent: '#F59E0B',
    hasDaily: false,
    multiplayer: true,
    description: 'Play 52-card Jackaroo (no jokers) with custom A, 2, 4 (-4), 5, 7 (split), 10, J (swap), Q (discard), and K (13 kill-all) rules.',
    instructions: [
      'Use A, 2, or K to bring a marble onto the track.',
      'Use special cards: 4 moves -4, 5 moves any ball, 7 splits across 2 balls, J swaps, Q discards opponent card, K kills along 13 steps.',
      'Equip custom Neon, Gold, Fire, or Emoji marbles in the TrendPlay Shop!'
    ]
  },
  {
    slug: 'undercover-imposter',
    title: 'Undercover / Imposter',
    tagline: 'Online room & pass-and-play social deduction.',
    category: 'quick',
    categoryLabel: 'Party Games',
    trending: true,
    accent: '#FF2EA6',
    hasDaily: false,
    multiplayer: true,
    description: 'Create a 3–6 player room or pass one phone! Vote on a topic, then N−1 Crew members see the secret word while 1 Imposter only gets a vague category hint. Write 2 rounds of 30s clues and vote out the Imposter!',
    instructions: [
      'Join a 3–6 player room (or Pass & Play) and vote on the round topic by majority.',
      'N−1 Crew members see the exact secret word; 1 Imposter is told they are the Imposter with only a vague category hint.',
      'Write a short clue in 2 rounds (30s each), then vote in the Majority Vote popup to catch the Imposter!'
    ]
  },
  {
    slug: 'name-place-animal-thing',
    title: 'Name, Place, Animal, Thing',
    tagline: '30-second desi letter race against the clock.',
    category: 'word',
    categoryLabel: 'Word Games',
    trending: true,
    accent: '#00E5FF',
    hasDaily: false,
    multiplayer: true,
    description: 'Spin a shared random letter and race to fill Name, Place, Animal, and Thing in solo vs Bot or online rooms with opponent word verification!',
    instructions: [
      'Get the shared round letter (simultaneously for all players in a room).',
      'Type a valid Name, Place, Animal, and Thing starting with that letter before the timer runs out.',
      'In rooms, opponents verify each other’s words: +10 unique, +5 duplicate, 0 if rejected!'
    ]
  },
  {
    slug: 'bollywood-cricket-trivia',
    title: 'Bollywood & Cricket Trivia',
    tagline: 'Rapid-fire desi cinema & IPL quiz.',
    category: 'movies',
    categoryLabel: 'Movies & Entertainment',
    trending: true,
    accent: '#F59E0B',
    hasDaily: false,
    multiplayer: false,
    description: 'Test your Bollywood dialogue and IPL/Cricket knowledge across 8 rapid-fire questions with streak multipliers.',
    instructions: [
      'Read each Bollywood or Cricket trivia question and tap your answer.',
      'Build consecutive correct streaks for bonus points.',
      'Score 750+ points to win the Trivia Trophy!'
    ]
  }
];

export const GAME_COUNT = GAMES.length;

export function getGameBySlug(slug) {
  return GAMES.find((g) => g.slug === slug) || null;
}

export function getRelatedGames(slug, count = 3) {
  const current = getGameBySlug(slug);
  if (!current) return GAMES.slice(0, count);
  const sameCategory = GAMES.filter((g) => g.slug !== slug && g.category === current.category);
  const others = GAMES.filter((g) => g.slug !== slug && g.category !== current.category);
  return [...sameCategory, ...others].slice(0, count);
}

export function getIstDateString(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

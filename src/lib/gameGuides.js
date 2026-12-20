/**
 * Structured, SEO-ready How to Play guides (100–150+ meaningful words each)
 * matching the actual implementation of all 16 games on TrendPlay.
 */
export const GAME_GUIDES = {
  'shabd-guess': {
    overview:
      'Shabd Guess is a 5-letter Hindi-English fusion word deduction game. Your objective is to uncover the hidden 5-letter word within five attempts using colour-coded tile clues.',
    steps: [
      'Type a 5-letter word on your physical or on-screen keyboard and press Enter to submit.',
      'Read the tile feedback: Neon Magenta means the letter is in the exact slot, Warm Amber means it belongs elsewhere in the word, and charcoal means it is absent.',
      'Refine your next guess using eliminated and discovered letters until you solve the word or exhaust five rows.'
    ],
    bullets: [
      'Scoring & Modes: Fewer attempts earn a higher Arena score. Play today’s shared Daily Challenge (00:00 IST reset), offline Practice Mode, Easy/Medium/Hard Computer AI, or 5-word Friend PvP.',
      'Tip: Open with vowel-rich words containing common consonants to rule out letters quickly.'
    ],
    replay: 'Tap Play Again to start a fresh round, or click Share Result / IG Share Card to post your score.'
  },
  'word-groups': {
    overview:
      'Word Groups is a 16-tile word-grouping puzzle. Your objective is to sort all 16 clues into four hidden thematic groups of four without making four mistakes.',
    steps: [
      'Tap four tiles that share a common category, wordplay, or cultural link.',
      'Press Submit to test your group; correct groups lock in and reveal their theme.',
      'Watch for the one-away warning when three of your four selected tiles belong to the same category.'
    ],
    bullets: [
      'Rules & Scoring: You have 4 mistakes allowed per board. Solving with fewer mistakes yields a higher score.',
      'Tip: Use Shuffle to break visual bias before locking in tricky overlapping clues.',
      'Modes: Compete on the shared Daily Challenge (00:00 IST reset) or replay in Local Practice Mode.'
    ],
    replay: 'Use Play Again after a win or loss to load a new board, and share your score card anytime.'
  },
  'word-ladder': {
    overview:
      'Word Ladder is a sequential vocabulary puzzle. Your objective is to transform the starting word into the target destination word by changing exactly one letter per move.',
    steps: [
      'Inspect the starting word and target word at the top of the board.',
      'Enter a valid dictionary word that differs from the current word by exactly one letter.',
      'Continue chaining valid one-letter hops until you reach the target within the 12-step limit.'
    ],
    bullets: [
      'Validation: Invalid words or multi-letter jumps are rejected immediately without advancing the chain.',
      'Scoring: Reaching the target in fewer steps than par awards bonus points.',
      'Tip: Work backward mentally from the target’s unusual letters to plan your bridge.'
    ],
    replay: 'Click Play Again for a new word pair and use Share Result or IG Share Card to challenge friends.'
  },
  'lock-code': {
    overview:
      'Lock Code is a 4-digit vault deduction game inspired by classic Mastermind. Your objective is to crack the secret 4-digit PIN (0–9) in eight attempts or fewer.',
    steps: [
      'Enter four digits using the on-screen vault keypad or your keyboard and submit your guess.',
      'Check the Exact count (right digit in the right slot) and Present count (right digit in the wrong slot).',
      'Use deductive elimination across rows until all four digits match in exact order.'
    ],
    bullets: [
      'Modes: Supports shared Daily Challenges (00:00 IST reset), unlimited Practice Mode, Easy/Medium/Hard Computer AI, and Friend PvP / Live Players.',
      'Tip: Start with four distinct digits like 1234 or 5678 to map active digits quickly.'
    ],
    replay: 'Hit Play Again to generate a new PIN, or share your vault-cracking score card.'
  },
  'sudoku-mini': {
    overview:
      'Sudoku Mini is a fast 4×4 logic grid designed for sharp speed-solving. Your objective is to fill every cell so each row, column, and 2×2 corner box contains digits 1 through 4 once.',
    steps: [
      'Tap any unlocked empty cell on the 4×4 grid to select it.',
      'Tap a digit (1–4) or press 1–4 on your keyboard to place it; locked starter digits cannot be changed.',
      'Complete all 16 cells without duplicate digits in any row, column, or 2×2 box.'
    ],
    bullets: [
      'Timer & Scoring: A live timer tracks your solve duration from your first move; faster clears earn higher scores.',
      'Progress: Daily Challenge progress (00:00 IST reset) saves automatically across browser reloads.',
      'Tip: Scan rows and boxes that already hold two or three clues first.'
    ],
    replay: 'Use Reset to clear unlocked cells, Play Again for a fresh grid, and Share Result to post your time.'
  },
  'number-wordle': {
    overview:
      'Number Wordle is an 8-character arithmetic deduction puzzle. Your objective is to uncover the hidden mathematical equation within six valid guesses.',
    steps: [
      'Build an 8-character equation using digits 0–9 and operators (+, -, *, =) where the left side equals the right side.',
      'Press Enter to submit; mathematically false or malformed equations are rejected before costing a row.',
      'Read Neon Magenta (exact slot) and Warm Amber (present elsewhere) cues to deduce the hidden equation.'
    ],
    bullets: [
      'Scoring: Solving in fewer attempts earns a higher Arena score.',
      'Modes: Play the server-validated Daily Challenge (00:00 IST reset) or practice unlimited equations locally.',
      'Tip: Place the equals sign (=) in slot 6 or 7 early to test 1-digit vs 2-digit results.'
    ],
    replay: 'Tap Play Again after finishing to try a new equation and share your score card.'
  },
  'emoji-film': {
    overview:
      'Emoji Film is a cinema trivia puzzle where emoji storyboards represent famous Indian and global movies. Your objective is to identify the film title within your allowed attempts.',
    steps: [
      'Study the emoji clue strip displayed at the centre of the stage.',
      'Pick or submit the matching movie title from the options.',
      'Use unlocked hints after a miss (such as era or genre) to narrow down the answer.'
    ],
    bullets: [
      'Scoring & Modes: Earlier correct guesses earn higher scores. Available in Daily Challenge (00:00 IST), Practice Mode, Easy/Medium/Hard Computer AI, and Multiplayer.',
      'Tip: Read the emojis literally and phonetically—some clues represent key plot twists or character names.'
    ],
    replay: 'Click Play Again for the next emoji puzzle and share your result card with movie buffs.'
  },
  'film-link': {
    overview:
      'Film Link is a cinema connection challenge where you bridge two movies across shared cast and director hops. Full dynamic TMDB puzzle generation is deferred, while built-in starter chains are playable locally.',
    steps: [
      'Check the starting film and target destination film shown at the top of the card.',
      'Read the hop prompt and choose the linking actor or director from the four options.',
      'Complete both hops to score points and finish the chain.'
    ],
    bullets: [
      'Scoring: Each correct hop awards 500 points; scoring 500+ counts as a round win.',
      'TMDB Search: An optional TMDB lookup bar is included and connects when TMDB_API_KEY is configured on the backend.'
    ],
    replay: 'Use Play Again to cycle to the next starter chain and share your score locally.'
  },
  'dialogue-guess': {
    overview:
      'Dialogue Guess tests your cinema recall with unforgettable lines from blockbuster films. Your objective is to name the movie from the featured quote before running out of tries.',
    steps: [
      'Read the featured movie dialogue displayed on the stage.',
      'Select or submit the matching movie title.',
      'If you miss, inspect the newly revealed context clue and try again.'
    ],
    bullets: [
      'Scoring: Locking in the movie on your first attempt preserves the maximum score multiplier.',
      'Modes: Play today’s shared Daily Challenge (00:00 IST reset) or practice additional iconic lines locally.',
      'Tip: Pay attention to character tone and era clues if the quote is unfamiliar.'
    ],
    replay: 'Tap Play Again to cycle to another dialogue and share your score card.'
  },
  'song-guess': {
    overview:
      'Song Guess is a soundtrack recognition game built around short lyric hooks and mood cues. Your objective is to identify the exact song title within four attempts.',
    steps: [
      'Read the opening lyric cue shown on the card.',
      'Type or select the matching song title and submit.',
      'On a miss, use the newly unlocked lyric line or soundtrack hint to narrow your guess.'
    ],
    bullets: [
      'Scoring: Guessing correctly on earlier clues awards higher points.',
      'Modes: Compete in the shared Daily Challenge (00:00 IST reset) or play unlimited rounds in Local Practice Mode.',
      'Tip: Notice recurring chorus words and film mood hints before committing a guess.'
    ],
    replay: 'Click Play Again for a new track and share your result via text or IG Share Card.'
  },
  'flag-guess': {
    overview:
      'Flag Guess is a fast visual geography challenge. Your objective is to identify the displayed national flag by choosing the correct country from four options.',
    steps: [
      'Examine the flag’s colours, stripes, emblems, and proportions.',
      'Tap the matching country name from the four choices.',
      'Build an unbroken streak in Practice Mode or lock in your single Daily Challenge answer.'
    ],
    bullets: [
      'Modes: Supports Daily Challenge (00:00 IST reset), Practice streaks, Easy/Medium/Hard Computer AI, and Friend PvP / Live Players.',
      'Tip: Distinguish similar tricolours by checking vertical vs horizontal band order and central crests.'
    ],
    replay: 'Select Play Again to continue practicing flags or share your streak score card.'
  },
  'country-guess': {
    overview:
      'Country Guess challenges you to identify a mystery nation within six attempts using progressive geographic hints. Your objective is to deduce the country in as few guesses as possible.',
    steps: [
      'Type or select a starting country name and submit your guess.',
      'Inspect the revealed continent, hemisphere, or regional clues after each miss.',
      'Narrow down neighbouring nations until you pinpoint the mystery country.'
    ],
    bullets: [
      'Scoring: Fewer attempts earn a higher Arena score.',
      'Modes: Play the shared Daily Challenge (00:00 IST reset) with server-side validation, or practice locally anytime.',
      'Tip: Start with a central country to quickly identify the correct continent.'
    ],
    replay: 'Hit Play Again to try a new country and share your solve count.'
  },
  'higher-or-lower': {
    overview:
      'Higher or Lower is an endless stat-comparison streak game featuring real-world populations, box office figures, and geography metrics. Your objective is to build the longest streak of accurate calls.',
    steps: [
      'Compare the left baseline card (with its revealed figure) against the right challenger card.',
      'Tap Higher or Lower to predict whether the challenger’s stat is bigger or smaller.',
      'Each correct call extends your streak and promotes the challenger into the baseline slot; one wrong call ends the run.'
    ],
    bullets: [
      'Scoring: Every accurate prediction adds points to your run total.',
      'Tip: Anchor your estimates around familiar landmarks like national populations or blockbuster gross ranges.'
    ],
    replay: 'Click Play Again after a miss to reset and chase a higher personal best, then share your streak card.'
  },
  'memory-match': {
    overview:
      'Memory Match is a 4×4 visual recall sprint with eight hidden pairs of Arena emblems. Your objective is to match all eight pairs in the fewest possible moves.',
    steps: [
      'Tap any face-down tile to reveal its Arena symbol.',
      'Tap a second tile; matching symbols lock open in neon highlight, while mismatched tiles flip back after 650 ms.',
      'Continue until all 16 tiles (8 pairs) are matched.'
    ],
    bullets: [
      'Scoring: Base completion rewards minimal moves above the 8-pair minimum (1400 minus 80 per extra move, minimum 200).',
      'Tip: Reveal corners and edges systematically rather than tapping randomly.'
    ],
    replay: 'Tap Play Again after clearing the grid to shuffle a new deck and share your move score.'
  },
  'reaction-speed': {
    overview:
      'Reaction Speed measures your millisecond trigger discipline across five calibrated rounds. Your objective is to strike as fast as possible the instant the panel flashes Neon Magenta.',
    steps: [
      'Tap the main arena panel to arm Round 1 and hold steady during the randomized wait.',
      'Click or tap immediately when the panel turns Neon Magenta.',
      'Complete all 5 valid rounds to calculate your average reaction time in milliseconds.'
    ],
    bullets: [
      'Rules & Scoring: Tapping before the flash triggers a false start and resets that round. Lower average milliseconds earn higher scores.',
      'Modes: Play solo, duel Easy/Medium/Hard Computer AI, or compete in server-anchored Multiplayer rooms.'
    ],
    replay: 'Hit Play Again to run a fresh 5-round test and share your millisecond average.'
  },
  'would-you-rather': {
    overview:
      'Would You Rather is a casual, non-competitive party-poll experience built for quick debate. Your objective is simply to pick your side on tough gaming and pop-culture dilemmas and compare splits.',
    steps: [
      'Read the two dilemma cards presented side by side.',
      'Tap the option you stand behind to lock in your pick.',
      'View the starter sample split percentage and tap Next Dilemma to continue.'
    ],
    bullets: [
      'Poll-Only Policy: Would You Rather is strictly for entertainment and does not award competitive leaderboard points or ranked wins.',
      'Controls: Use Reset Poll anytime to clear your session tally.'
    ],
    replay: 'Cycle through dilemmas with Next Dilemma or Reset Poll to debate with friends.'
  },
  'word-blanks': {
    overview:
      'Word Blanks is a fast-paced letter-by-letter word deduction duel. Whether playing solo against the Word Bank or passing one phone between friends, your goal is to fill every blank slot before your lives run out.',
    steps: [
      'Check the blank letter slots for the secret word (for example, _ _ _ _ for a 4-letter word).',
      'Tap or type any letter A–Z. If the letter is in the word, every matching position lights up immediately.',
      'Wrong guesses cost 1 life (6 lives total). Solve the full word before running out of lives.',
      'In Pass & Play (1 Phone), Player 1 secretly types a word behind a privacy screen, hands the phone to Player 2 to solve, and then both players swap roles.'
    ],
    bullets: [
      'Modes: Solo Practice, Pass & Play (1 Phone), and Online Friend PvP / Live Players.',
      'Scoring: Fewer wrong guesses award higher points (up to 1,200 pts per round).'
    ],
    replay: 'Tap New Word in Practice or Play Rematch in Pass & Play to start a fresh duel immediately.'
  },
  'dont-touch-color': {
    overview:
      "Don't Touch The Color is a 3-minute reflex survival arcade game. Every round announces a Forbidden Color and shuffles 7 color tiles — tap any safe color within 5 seconds to stay alive and stack points.",
    steps: [
      'Press Start 3-Min Challenge to begin the 180-second survival timer.',
      'Read the Forbidden Color banner (e.g. DON’T TOUCH RED!) and tap any OTHER color within 5 seconds.',
      'Tiles shuffle after every round so stay sharp — touching the forbidden color ends the run immediately.'
    ],
    bullets: [
      '5-Second Rule: Missing the 5-second window costs 1 of your 3 lives.',
      'Scoring: Faster taps earn up to 130 points per round.'
    ],
    replay: 'Hit Play Again to beat your 3-minute survival high score.'
  },
  'tic-tac-toe': {
    overview: 'Play 3×3 Classic or 5×5 (4-in-a-row) Tic-Tac-Toe against our Smart Bot or Pass & Play with a friend on one screen.',
    steps: ['Pick 3×3 or 5×5 grid size.', 'Tap any empty square to place X or O.', 'Align 3 (or 4 in 5×5) in any row, column, or diagonal to win.'],
    bullets: ['Modes: Play vs Smart Bot or 2-Player Pass & Play.', 'Scoring: 400 pts on 3×3 win, 600 pts on 5×5 win.'],
    replay: 'Tap Play Again anytime for a quick rematch.'
  },
  'dots-and-boxes': {
    overview: 'Connect adjacent dots with neon lines to close square boxes. Every completed box scores a point and grants a bonus turn.',
    steps: ['Tap any edge between two dots to draw a line.', 'Close the 4th side of any box to capture it.', 'Chain consecutive boxes with bonus turns to win.'],
    bullets: ['Modes: Smart Bot or 2-Player Pass & Play.', 'Scoring: 120 pts per captured box.'],
    replay: 'Tap Play Again to reset the dot grid.'
  },
  chess: {
    overview: 'Full legal 8×8 Chess in your browser with legal move indicators, check alerts, auto-Queen promotion, Smart Bot, and 2-Player Pass & Play.',
    steps: ['Tap a piece to reveal all legal destination squares.', 'Tap any highlighted square to move or capture.', 'Trap the opponent King in Checkmate to win.'],
    bullets: ['Shop Integration: Equip Void Dark, Cyber Neon, or Classic Wood board themes in the TrendPlay Shop.', 'Scoring: 1,000 pts for Checkmate.'],
    replay: 'Tap Play Again to start a fresh match.'
  },
  ludo: {
    overview: 'Fast 5-Minute Ludo! Roll the dice, unlock tokens on 6, capture opponents on non-star squares, and race home before time runs out.',
    steps: ['Roll a 6 to bring a token out of your yard.', 'Tap glowing tokens to advance and capture opponents.', 'Lead in home tokens or progress when the 5-minute clock ends.'],
    bullets: ['Star Tiles: Star squares keep your tokens safe from capture.', 'Bonus Roll: Rolling a 6 or capturing grants an extra roll.'],
    replay: 'Tap Play Again to launch a fresh 5-minute race.'
  },
  jackaroo: {
    overview: '52-card Jackaroo (no jokers) with classic marble track rules: A (1/11 or new ball), 2 (2 or new ball), 4 (-4), 5 (any ball), 7 (split), 10 (10 or discard), J (swap), Q (discard), K (13 kill-all or new ball).',
    steps: ['Select a card from your 4-card hand.', 'Read its custom rule and choose which marble to move or swap.', 'Get all 4 marbles into your safe home zone first to win.'],
    bullets: ['Shop Skins: Equip Neon, Gold, Fire, or Emoji marbles from the TrendPlay Shop.', 'Scoring: 1,200 pts for winning a Jackaroo match.'],
    replay: 'Tap Play Again to deal a fresh 52-card deck.'
  },
  'undercover-imposter': {
    overview: 'Pass-and-play social deduction for 3 to 6 players! Crew members share a secret word while 1 hidden Imposter gets a closely related decoy word.',
    steps: ['Pass the phone so each player secretly views their word.', 'Give 1-word clues around the circle.', 'Vote out the suspected Imposter before they blend in.'],
    bullets: ['Players: Supports 3, 4, 5, or 6 players on one device.', 'Scoring: 950 pts if the crew catches the Imposter.'],
    replay: 'Tap Play Again for a fresh secret word pair.'
  },
  'name-place-animal-thing': {
    overview: 'The classic Indian 30-second pen-and-paper race, now digital! Spin a random letter and fill Name, Place, Animal, and Thing before time runs out.',
    steps: ['Spin to reveal your random starting letter.', 'Type one word per category starting with that letter.', 'Lock your answers before the 30-second timer hits zero.'],
    bullets: ['Unique Bonus: +250 pts per unique answer vs Bot, +100 pts on ties.', 'Speed: Fast typing beats the clock.'],
    replay: 'Tap Play Again to spin a new letter.'
  },
  'bollywood-cricket-trivia': {
    overview: 'Rapid-fire desi quiz combining iconic Bollywood movies, dialogues, and unforgettable Cricket & IPL moments.',
    steps: ['Read the question and pick 1 of 4 options.', 'Chain consecutive correct answers for streak bonuses.', 'Complete all 8 questions to claim your Trivia score.'],
    bullets: ['Streaks: Each consecutive right answer adds +25 bonus pts.', 'Win Target: Score 750+ pts to win.'],
    replay: 'Tap Play Again to replay the trivia rush.'
  }
};

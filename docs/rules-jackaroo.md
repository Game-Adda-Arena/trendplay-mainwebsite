# Jackaroo Rules (TRENDPLAY)

This document specifies the Jackaroo rules implemented in `src/lib/jackarooRules.js` and `src/components/games/JackarooGame.js`.

## Deck, Shuffle & Deal *(defaults flagged)*
- **Deck [Default]**: One standard 52-card deck (no jokers), shuffled using Fisher–Yates (`buildDeck52`). For online matches, the server shuffles, deals, keeps hands private, and validates moves.
- **Deal [Default]**: Each active player is dealt **4 cards**.
- **Turn & Reshuffle [Default]**: Players play one card per turn clockwise. When all active players' hands are empty, 4 new cards are dealt to each player from the deck. When the deck runs out, the discard pile is reshuffled into a new deck.
- **Players & Teams [Default]**:
  - **2 Players**: 1v1 on opposite sides of the board.
  - **4 Players**: 2 teams of 2 (partners sit opposite: `P1 + P3` vs `P2 + P4`).
- **Marbles & Base [Default]**: Each player has **4 marbles**, starting in base (`-1`). A marble can only enter the track using an entry card (`A`, `2`, or `K`). Landing on an opponent's marble sends it back to base (`-1`).
- **No Legal Move [Default]**: If a player has no legal move for any card in hand, they must discard one card.
- **Win Condition [Default]**: First player (in 2P) or team (in 4P, when both partners have all 4 marbles in their home lane) to get all marbles into their home lane (`100–103`) wins.

## Card Rules
| Card | Effect |
| --- | --- |
| **A** | Move **1** or **11** steps forward, OR bring a new marble into play. |
| **2** | Move **2** steps forward, OR bring a new marble into play. |
| **3, 6, 8, 9** *(Default)* | Move **3, 6, 8, or 9** steps forward (owner did not list these; standard forward movement assumed). |
| **4** | Move **4 steps backwards**. |
| **5** | Move **any open marble** (yours or another player's) **5 steps forward**. |
| **7** | Move **7 steps** split between two of your open marbles (e.g., `3 + 4`, totaling exactly 7). |
| **10** | Move **10 steps forward**, OR discard to force an opponent to discard. |
| **J** | **Swap** one of your open marbles with an opponent's open marble. |
| **Q** | Force an opponent to **discard** one card. |
| **K** | Move **13 steps forward** and **kill (send home) all marbles along the path**, OR bring a new marble into play. |

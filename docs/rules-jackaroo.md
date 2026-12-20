# Jackaroo Rules (TRENDPLAY)

This document specifies the Jackaroo rules implemented in `src/lib/jackarooRules.js` (`BOARDS` and `CARD_RULES`) and `src/components/games/JackarooGame.js`.

## Board Geometry & Movement *(defaults flagged)*
- **2-Player Board**: **56** outer track holes (`starts: { p1: 0, p2: 28 }`), plus a **4-hole home lane** (`100–103`) per player.
- **4-Player Plus Board**: **76** outer track holes (`starts: { p1: 0, p2: 19, p3: 38, p4: 57 }`), plus a **4-hole home lane** (`100–103`) per player. Partners sit opposite (`P1 + P3` vs `P2 + P4`).
- **Home Lane Entry**: Each player enters their 4-hole home lane from the **middle hole of their tip row**, which is **2 holes before their start hole** (`(start - 2 + trackLen) % trackLen`).
- **Exact Count [Default]**: Entering and advancing inside the home lane requires the exact step count; you cannot overshoot slot 4 or jump over your own stone inside the home lane. No second lap.
- **Start-Hole Lock**: While a player's stone sits on their own start hole, no stone can pass through or land on that start hole.
- **Star Shortcut (2P)**: Star holes `47` and `19` connect via dashed bridges to the 5th-position star holes (`5` and `33`), letting a trapped stone jump across a locked start hole.
- **4P Team Rule [Default]**: Once a player brings all 4 stones home, they play their partner's stones on their turn. First team with all 8 stones home wins.

## Deck, Shuffle & Deal *(defaults flagged)*
- **Deck [Default]**: One standard 52-card deck (no jokers), shuffled with Fisher–Yates.
- **Deal [Default]**: 4 cards dealt per player; when all hands are empty, deal 4 more. Discard pile reshuffles into a new deck when short.
- **No Legal Move [Default]**: If no card has a legal move, the player must discard one card.

## Card Rules (`CARD_RULES`)
| Card | Rule |
| --- | --- |
| **A** | Move **1** or **11** steps forward, OR bring a new stone out. |
| **2** | Move **2** steps forward, OR bring a new stone out. |
| **3, 6, 8, 9** *(Default)* | Move **3, 6, 8, or 9** steps forward. |
| **4** | Move **4 steps backward** (outer track only). |
| **5** | Move **any open stone** (yours or opponent's) **5 steps forward**. |
| **7** | **7 steps** split across two of your stones (or all 7 on one). |
| **10** | Move **10 steps forward**, OR opponent discards one card from their hand. |
| **J** | **Swap** one of your outer-track stones with an opponent's outer-track stone. |
| **Q** | Opponent **discards** one card from their hand. |
| **K** | Move **13 steps forward** killing every opponent stone along the path, OR bring a new stone out. |

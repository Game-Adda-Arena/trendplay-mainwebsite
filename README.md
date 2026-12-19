# TRENDPLAY — Main Website (`gameadda-main-website`)

Public-facing Next.js App Router gaming platform for **TRENDPLAY** (*THINK FAST. PLAY SMART. OWN THE GAME.*).

## Features

- Dark neon interface (Deep Black `#07060B`, Surface `#110F1A`, Neon Magenta `#FF2EA6`, Electric Cyan `#00E5FF`, Warm Sunset Amber `#FF9F1C`, Warm White `#F6F3EE`, Space Grotesk + Inter)
- 16 playable mini-games dynamically code-split via `next/dynamic` (zero game-bundle bloat on homepage)
- Guest-first local progress with optional Supabase anonymous/account cloud linking (auto-reads legacy `gameadda_arena_local_v1` key)
- IST (`Asia/Kolkata`) daily reset countdown
- Verified leaderboard & multiplayer room lobby wired to `gameadda-backend`
- PWA manifest, service worker (versioned static cache only — never caches `/api/` or auth data), and offline fallback

## Local Development

```bash
cp .env.example .env.local
npm install
npm run dev   # runs on http://localhost:3000
```

## Branding Note

`public/brand/tp-mark-placeholder.svg` is a temporary **TP** placeholder mark. Replace with the final approved TRENDPLAY logo, favicon, and PNG PWA icon exports when ready.

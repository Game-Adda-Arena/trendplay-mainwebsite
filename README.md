# GAMEADDA ARENA — Main Website (`gameadda-main-website`)

Public-facing Next.js App Router gaming platform for **GAMEADDA ARENA** (*ENTER THE ARENA. OWN THE GAME.*).

## Features

- Cinematic dark AAA interface (`#080909`, `#141616`, `#C5F36A`, `#F2F0E9`, Space Grotesk + Inter)
- 16 playable mini-games dynamically code-split via `next/dynamic` (zero game-bundle bloat on homepage)
- Guest-first local progress with optional Supabase anonymous/account cloud linking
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

Replace `public/icon.svg` and `src/components/BrandMark.js` with your approved final GAMEADDA ARENA logo/favicon files when ready.

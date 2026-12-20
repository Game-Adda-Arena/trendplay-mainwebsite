import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { GAMES } from '../src/lib/games.js';

const BASE_URL = 'https://jovxgygorvwkksiwsywa.supabase.co/storage/v1/object/public/game-assets';
const OUT_GAMES = path.resolve('public/artwork/games');
const OUT_BANNERS = path.resolve('public/artwork/banners');

await fs.mkdir(OUT_GAMES, { recursive: true });
await fs.mkdir(OUT_BANNERS, { recursive: true });

async function downloadAndOptimize(remoteRel, destPath, width, height, maxBytes) {
  const url = `${BASE_URL}/${remoteRel}`;
  const res = await fetch(url);
  if (!res.ok) return { status: res.status, url };
  const buf = Buffer.from(await res.arrayBuffer());
  let outBuf = buf;
  if (buf.length > maxBytes) {
    outBuf = await sharp(buf)
      .resize(width, height, { fit: 'cover', position: 'centre' })
      .webp({ quality: 82 })
      .toBuffer();
  }
  await fs.writeFile(destPath, outBuf);
  return { status: 200, bytes: outBuf.length, resized: outBuf !== buf };
}

let coversOk = 0;
let bannersOk = 0;

for (const game of GAMES) {
  const remoteSlug = game.slug === 'word-groups' ? 'connections' : game.slug;
  const coverRes = await downloadAndOptimize(
    `artwork/games/${remoteSlug}.webp`,
    path.join(OUT_GAMES, `${game.slug}.webp`),
    374,
    246,
    35 * 1024
  );
  if (coverRes.status === 200) {
    coversOk += 1;
    console.log(`cover ${game.slug}: ${Math.round(coverRes.bytes / 1024)}KB${coverRes.resized ? ' (optimized)' : ''}`);
  } else {
    console.log(`cover ${game.slug}: HTTP ${coverRes.status}`);
  }

  const bannerRes = await downloadAndOptimize(
    `artwork/banners/${remoteSlug}.webp`,
    path.join(OUT_BANNERS, `${game.slug}.webp`),
    1200,
    480,
    95 * 1024
  );
  if (bannerRes.status === 200) {
    bannersOk += 1;
    console.log(`banner ${game.slug}: ${Math.round(bannerRes.bytes / 1024)}KB${bannerRes.resized ? ' (optimized)' : ''}`);
  }
}

console.log(`Done: ${coversOk}/${GAMES.length} covers, ${bannersOk} banners cached.`);

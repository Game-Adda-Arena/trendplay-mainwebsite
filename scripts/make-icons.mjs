import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SRC_ROOT = path.join(process.cwd(), 'artwork-src');
const OUT_ROOT = path.join(process.cwd(), 'public', 'artwork');

const SMALL_FOLDERS = new Set(['nav', 'categories', 'menu', 'ui', 'lobby', 'reactions', 'results', 'avatars', 'tasks']);
const CARD_2_3_BASES = new Set(['jk-back-neon', 'jk-frame-red', 'jk-frame-black', 'jk-frame-special']);

async function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...(await walk(full)));
    else if (e.isFile() && e.name.toLowerCase().endsWith('.png')) files.push(full);
  }
  return files;
}

async function main() {
  if (!fs.existsSync(SRC_ROOT)) {
    throw new Error(`Missing source directory: ${SRC_ROOT}`);
  }
  const pngs = await walk(SRC_ROOT);
  let generated = 0;
  let overBudget = 0;

  for (const file of pngs) {
    const rel = path.relative(SRC_ROOT, file);
    const parts = rel.split(path.sep);
    const topFolder = parts[0];
    const baseName = path.basename(file, '.png');
    const outDir = path.join(OUT_ROOT, path.dirname(rel));
    fs.mkdirSync(outDir, { recursive: true });

    if (CARD_2_3_BASES.has(baseName)) {
      await sharp(file).resize(480, 720, { fit: 'cover' }).webp({ quality: 84 }).toFile(path.join(outDir, `${baseName}.webp`));
      await sharp(file).resize(192, 288, { fit: 'cover' }).webp({ quality: 82 }).toFile(path.join(outDir, `${baseName}-192.webp`));
      await sharp(file).resize(384, 576, { fit: 'cover' }).webp({ quality: 82 }).toFile(path.join(outDir, `${baseName}-384.webp`));
      generated += 3;
      continue;
    }

    let sizes = [192, 384];
    if (SMALL_FOLDERS.has(topFolder)) {
      sizes = topFolder === 'avatars' ? [96, 192, 256] : [96, 192];
    }

    for (const sz of sizes) {
      const outPath = path.join(outDir, `${baseName}-${sz}.webp`);
      await sharp(file)
        .resize(sz, sz, { fit: 'cover' })
        .webp({ quality: 82 })
        .toFile(outPath);
      generated += 1;

      if (sz === 96) {
        const stat = fs.statSync(outPath);
        if (stat.size > 12 * 1024) {
          overBudget += 1;
          console.warn(`Over 12KB at 96px: ${outPath} (${stat.size} B)`);
        }
      }
    }
  }

  console.log(`Generated ${generated} WebP icons from ${pngs.length} PNGs. Over 12KB@96px: ${overBudget}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

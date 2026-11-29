/**
 * Shrink oversized character plates to a height the game can actually show.
 *
 * Villager plates draw at NPC_DISPLAY_HEIGHT (60 design px) and the camera
 * zooms to at most 2×, so no more than ~120 source rows ever reach the canvas.
 * Imagine exports are 280–520 rows tall: the extra rows cost download and GPU
 * memory and only add shimmer when Phaser samples them nearest-neighbour.
 *
 * Every pose of one character shares a scale (taken from idle) so poses stay
 * aligned. Colour is area-averaged over opaque pixels and alpha is re-hardened
 * at 50%, which keeps the plates' crisp cut-out edge. Scale math reads the
 * texture height at runtime, so on-screen size does not change.
 *
 *   npm run sprite:shrink-plates                 # all villager plates
 *   npm run sprite:shrink-plates -- --height 200 # different target
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { CLASSIC_FRAME_MAX_HEIGHT, parseTargetHeight } from './lib/shrink-plates-args.mjs';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs') as typeof import('pngjs');
type Png = InstanceType<typeof PNG>;

// Validate before touching any file: a bad target would overwrite every plate.
const parsed = parseTargetHeight(process.argv.slice(2));
if ('error' in parsed) {
  console.error(parsed.error);
  process.exit(1);
}
const TARGET_HEIGHT = parsed.height;

// fileURLToPath, not .pathname: a checkout path with a space would keep %20.
const ROOT = fileURLToPath(new URL('../public/assets/npc/', import.meta.url));
const CHARACTER_DIRS = [
  ...readdirSync(join(ROOT, 'miniteen')).map((id) => join(ROOT, 'miniteen', id)),
  join(ROOT, 'bongbongee'),
];

export function shrink(src: Png, scale: number): Png {
  const w = Math.max(1, Math.round(src.width * scale));
  const h = Math.max(1, Math.round(src.height * scale));
  const out = new PNG({ width: w, height: h });
  const sx = src.width / w;
  const sy = src.height / h;
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * sy);
    const y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * sx);
      const x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx));
      let r = 0, g = 0, b = 0, opaque = 0, total = 0;
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (src.width * yy + xx) << 2;
          total++;
          if (src.data[i + 3] < 128) continue;
          opaque++;
          r += src.data[i];
          g += src.data[i + 1];
          b += src.data[i + 2];
        }
      }
      const o = (w * y + x) << 2;
      if (opaque * 2 < total) {
        out.data[o + 3] = 0;
        continue;
      }
      out.data[o] = Math.round(r / opaque);
      out.data[o + 1] = Math.round(g / opaque);
      out.data[o + 2] = Math.round(b / opaque);
      out.data[o + 3] = 255;
    }
  }
  return out;
}

let before = 0;
let after = 0;
for (const dir of CHARACTER_DIRS) {
  const idle = join(dir, 'idle.png');
  if (!existsSync(idle)) continue;
  const idleHeight = PNG.sync.read(readFileSync(idle)).height;
  if (idleHeight <= TARGET_HEIGHT) continue;
  const scale = TARGET_HEIGHT / idleHeight;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.png'))) {
    const path = join(dir, file);
    const raw = readFileSync(path);
    const src = PNG.sync.read(raw);
    // Classic grid frames stay as they are. Targets are always above this
    // height, so a plate this script shrank is never mistaken for one.
    if (src.height <= CLASSIC_FRAME_MAX_HEIGHT) continue;
    const out = PNG.sync.write(shrink(src, scale), { colorType: 6, deflateLevel: 9 });
    before += raw.length;
    after += out.length;
    writeFileSync(path, out);
  }
  console.log(`${dir.replace(ROOT, '')}: ${idleHeight} → ${TARGET_HEIGHT} rows`);
}
console.log(`${(before / 1e6).toFixed(2)} MB → ${(after / 1e6).toFixed(2)} MB`);

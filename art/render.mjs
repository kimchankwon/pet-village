import { readFileSync } from 'node:fs';
import { here, openStudio, save } from './lib.mjs';

const out = process.argv[2];
const props = JSON.parse(readFileSync(new URL('props.json', here), 'utf8'));
const { page, close } = await openStudio();
const flat = new Set(['item-rug', 'door-mat', 'window', 'wall-art', 'heart', 'coin', 'star']);
for (const [key, { draw, density }] of Object.entries(props)) {
  const ink = (key.startsWith('item-') ? 1.7 : draw[0] <= 130 && density > 1.02 ? 2.2 : 2) / Math.max(1, density * 0.75);
  save(`${out}/props/${key}.webp`, await page.evaluate(([key, draw, density, more]) => window.studio.prop(key, draw[0], draw[1], density, more, 1), [key, draw, density, { ink, shadow: flat.has(key) || density === 1.05 ? 0 : 1 }]));
}
for (const id of await page.evaluate(() => window.studio.critterKeys())) for (const pose of ['neutral1', 'neutral2', 'walk1', 'walk2', 'sad', 'happy', 'sleep', 'jump']) {
  save(`${out}/critters/${id}/${pose}.webp`, await page.evaluate(([id, pose]) => window.studio.critter(id, pose, 56, 2.5), [id, pose]));
}
for (const layer of await page.evaluate(() => window.studio.layers)) {
  save(`${out}/penguin/${layer}.webp`, await page.evaluate((layer) => window.studio.penguinSheet(layer), layer));
  if (layer !== 'body') save(`${out}/garments/${layer}.webp`, await page.evaluate((layer) => window.studio.garment(layer, 96), layer));
}
save(`${out}/hero.webp`, await page.evaluate(() => window.studio.hero('down', 900)));
await close();

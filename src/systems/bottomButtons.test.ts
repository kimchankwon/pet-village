import assert from 'node:assert/strict';
import test from 'node:test';
import { designSizeForHost } from '../game/viewport';
import {
  CHIP_STYLE,
  chipText,
  chipTiersFor,
  isBottomButtonsCompact,
  pickChipTier,
  type ChipLabel,
  type ChipTier,
} from './bottomButtonsPolicy';
import { hudRightEdge, sceneUiScale } from './hudLayout';

test('bottom chips stay full-size on a wide desktop canvas', () => {
  assert.equal(isBottomButtonsCompact({ touch: false, width: 800, height: 600 }), false);
  assert.equal(isBottomButtonsCompact({ touch: false, width: 1200, height: 700 }), false);
});

test('bottom chips compact on touch, portrait, or a narrow canvas', () => {
  assert.equal(isBottomButtonsCompact({ touch: true, width: 1200, height: 700 }), true);
  assert.equal(isBottomButtonsCompact({ touch: false, width: 640, height: 900 }), true);
  assert.equal(isBottomButtonsCompact({ touch: false, width: 700, height: 500 }), true);
});

const INV: ChipLabel = { name: 'Inventory', short: 'Inv', key: 'I' };
const HOUSE: ChipLabel[] = [INV, { name: 'Pet', key: 'P' }, { name: 'Quest', key: 'Q' }];
const TOWN: ChipLabel[] = [...HOUSE, { name: 'Chat', key: 'T' }, { name: 'Moves', key: 'N' }];

test('desktop shortens the words before it shrinks the type', () => {
  const tiers = chipTiersFor({ touch: false, width: 1000, height: 600 });
  assert.deepEqual(
    tiers.map((t) => chipText(INV, t)),
    ['[ Inventory · I ]', '[ Inv · I ]', '[Inv]', 'Inventory'],
  );
  const sizes = tiers.map((t) => CHIP_STYLE[t].fontSize);
  assert.equal(sizes.at(-1)! < sizes[0]!, true, 'only the last resort is smaller');
  assert.equal(new Set(sizes.slice(0, -1)).size, 1, 'every other tier keeps one type size');
});

test('touch and portrait keep the compact row', () => {
  assert.deepEqual(chipTiersFor({ touch: true, width: 1100, height: 600 }), ['compact', 'tight']);
  assert.deepEqual(chipTiersFor({ touch: false, width: 640, height: 1380 }), ['compact', 'tight']);
});

test('the first tier that fits wins, and the last is the fallback', () => {
  assert.equal(pickChipTier(['full', 'keyed', 'short', 'compact'], (t) => t !== 'full'), 'keyed');
  assert.equal(pickChipTier(['full', 'keyed', 'short', 'compact'], () => false), 'compact');
});

// Monospace glyphs are ~0.6em wide; the shell leaves ~16px of chrome around the canvas.
function rowFits(chips: ChipLabel[], tier: ChipTier, canvasWidth: number): boolean {
  const st = CHIP_STYLE[tier];
  const width = chips.reduce(
    (sum, c) => sum + chipText(c, tier).length * st.fontSize * 0.6 + st.padX * 2,
    st.gap * (chips.length - 1),
  );
  return canvasWidth - st.edge - width >= hudRightEdge() + 12;
}

for (const [w, h] of [[1280, 800], [1440, 900], [1920, 1080]] as const) {
  test(`House and Town chips share one type size at ${w}x${h}`, () => {
    const canvas = designSizeForHost(w - 16, h - 48);
    const tiers = chipTiersFor({ touch: false, ...canvas });
    const house = pickChipTier(tiers, (t) => rowFits(HOUSE, t, canvas.width));
    const town = pickChipTier(tiers, (t) => rowFits(TOWN, t, canvas.width));
    assert.equal(CHIP_STYLE[town].fontSize, CHIP_STYLE[house].fontSize);
    assert.notEqual(town, 'compact');
  });
}

test('touch chips drop key hints and brackets', () => {
  const tiers = chipTiersFor({ touch: true, width: 640, height: 1385 });
  // The whole word when the row has room; the short one only as the fallback.
  assert.deepEqual(tiers.map((t) => chipText(INV, t)), ['Inventory', 'Inv']);
  assert.deepEqual(TOWN.map((c) => chipText(c, tiers[0]!)), ['Inventory', 'Pet', 'Quest', 'Chat', 'Moves']);
});

for (const [w, h] of [[440, 956], [390, 844], [375, 667], [360, 740]] as const) {
  test(`all five Town chips fit one legible, tappable row on a ${w}x${h} phone`, () => {
    const canvas = designSizeForHost(w, h);
    const k = sceneUiScale({ displaySize: { width: w }, width: canvas.width });
    const tiers = chipTiersFor({ touch: true, ...canvas });
    const tier = tiers[0]!;
    const st = CHIP_STYLE[tier];
    // Portrait rows span the whole bottom edge, so the limit is the far edge inset.
    const width = TOWN.reduce(
      (sum, c) => sum + (chipText(c, tier).length * st.fontSize * 0.6 + st.padX * 2) * k,
      st.gap * k * (TOWN.length - 1),
    );
    assert.ok(width <= canvas.width - 2 * st.edge * k, `${width} fits in ${canvas.width}`);
    const css = w / canvas.width;
    assert.ok(Math.round(st.fontSize * k) * css >= 11, 'type reads at 11+ CSS px');
    assert.ok((st.rowH ?? 0) * k * css >= 40 - 1e-6, 'chips are 40+ CSS px tall');
  });
}

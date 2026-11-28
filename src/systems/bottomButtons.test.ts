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
import { hudRightEdge } from './hudLayout';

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
    ['[ Inventory · I ]', '[ Inv · I ]', '[Inv]', '[Inv]'],
  );
  const sizes = tiers.map((t) => CHIP_STYLE[t].fontSize);
  assert.equal(sizes.at(-1)! < sizes[0]!, true, 'only the last resort is smaller');
  assert.equal(new Set(sizes.slice(0, -1)).size, 1, 'every other tier keeps one type size');
});

test('touch and portrait keep the compact row', () => {
  assert.deepEqual(chipTiersFor({ touch: true, width: 1100, height: 600 }), ['compact']);
  assert.deepEqual(chipTiersFor({ touch: false, width: 640, height: 1380 }), ['compact']);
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

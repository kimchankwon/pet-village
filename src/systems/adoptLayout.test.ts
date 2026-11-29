import test from 'node:test';
import assert from 'node:assert/strict';
import { ADOPT_GROUP_SIZES, adoptLayout, type AdoptGroup } from './adoptLayout';

const GROUPS: AdoptGroup[] = ['classic', 'mascot', 'puffle'];

test('landscape keeps the original 800x600 layout', () => {
  const plan = adoptLayout(1011, 600, false, 1);
  assert.equal(plan.k, 1);
  assert.deepEqual([plan.title, plan.choose, plan.sub, plan.nameInput, plan.start], [36, 68, 90, 500, 568]);
  assert.deepEqual(plan.groups.classic.rows, [168]);
  assert.deepEqual(plan.groups.mascot.rows, [288]);
  assert.deepEqual(plan.groups.puffle.rows, [408]);
  assert.equal(plan.groups.puffle.perRow, 10);
});

for (const [label, w, h, ui] of [
  ['390x780 phone', 640, 1280, 1.71],
  ['360x740 phone', 640, 1316, 1.85],
] as const) {
  test(`portrait ${label}: bigger, wrapped, and inside the canvas`, () => {
    const plan = adoptLayout(w, h, true, ui);
    assert.ok(plan.k > 1, `scaled up (k=${plan.k})`);
    assert.ok(plan.title - 20 * plan.k >= 0, 'title on screen');
    assert.ok(plan.start + 26 * plan.k <= h, 'start button on screen');
    for (const g of GROUPS) {
      const r = plan.groups[g];
      assert.ok(r.perRow * r.spacing <= w - 16 + 1e-6, `${g} row fits the width`);
      assert.equal(r.rows.length, Math.ceil(ADOPT_GROUP_SIZES[g] / r.perRow));
      assert.ok(r.cardW > 0);
    }
    // Rows are evenly split rather than leaving one card alone.
    assert.equal(plan.groups.classic.perRow, 4);
    assert.equal(plan.groups.puffle.perRow, 5);
  });
}

test('a tablet-shaped portrait canvas fits at 1x, and a squarish one falls back to the original layout', () => {
  const tablet = adoptLayout(640, 900, true, 1);
  assert.equal(tablet.k, 1);
  assert.ok(tablet.start + 26 <= 900);
  assert.equal(tablet.groups.puffle.perRow, 5);

  const squarish = adoptLayout(640, 620, true, 1.2);
  assert.equal(squarish.groups.puffle.rows.length, 1);
  assert.ok(squarish.start + 26 <= 620);
});

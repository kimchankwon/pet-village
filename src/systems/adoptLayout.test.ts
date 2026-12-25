import test from 'node:test';
import assert from 'node:assert/strict';
import { ADOPT_GROUP_SIZES, adoptLayout, type AdoptGroup, type AdoptPlan } from './adoptLayout';

const GROUPS: AdoptGroup[] = ['classic', 'mascot', 'puffle'];

function boxes(plan: AdoptPlan) {
  return GROUPS.flatMap((group) => plan.cells[group].map(({ x, y }) => ({
    left: x - plan.cards[group].w / 2,
    right: x + plan.cards[group].w / 2,
    top: y - plan.cards[group].h / 2,
    bottom: y + plan.cards[group].h / 2,
  })));
}

function assertTidy(plan: AdoptPlan, w: number, h: number) {
  const cards = boxes(plan);
  assert.equal(cards.length, 20);
  for (const [i, card] of cards.entries()) {
    assert.ok(card.left >= 0 && card.right <= w && card.top >= 0 && card.bottom <= h, `card ${i} on screen`);
    for (const other of cards.slice(i + 1)) {
      const apart = card.right <= other.left || other.right <= card.left || card.bottom <= other.top || other.bottom <= card.top;
      assert.ok(apart, 'cards never overlap');
    }
  }
  assert.ok(plan.form.start + 26 * plan.k <= h, 'start button on screen');
  assert.ok(plan.back.x >= 0 && plan.back.y - 16 * plan.k >= 0, 'back button on screen');
  assert.ok(plan.back.y + 16 * plan.k <= Math.min(...cards.map((card) => card.top)), 'back button clears the pets');
}

for (const [label, w, h, ui, side] of [
  ['844x390 phone', 1298, 600, 1.54, 91],
  ['667x375 phone', 1067, 600, 1.6, 0],
  ['desktop', 1067, 600, 1, 0],
  ['tablet', 800, 600, 1, 0],
] as const) {
  test(`landscape ${label}: pets on the left, the name form on the right`, () => {
    const plan = adoptLayout(w, h, false, ui, false, { left: side, right: side });
    assertTidy(plan, w, h);
    const gridRight = Math.max(...boxes(plan).map((card) => card.right));
    assert.ok(plan.form.x - plan.form.wide / 2 >= gridRight, 'the form clears the pets');
    assert.ok(plan.form.x + plan.form.wide / 2 <= w - side, 'the form clears the notch');
    assert.ok(Math.min(...boxes(plan).map((card) => card.left)) >= side, 'the pets clear the notch');
    assert.ok(plan.preview !== null && plan.preview.y < plan.form.label);
  });
}

for (const [label, w, h, ui] of [
  ['390x780 phone', 640, 1280, 1.71],
  ['360x740 phone', 640, 1316, 1.85],
] as const) {
  test(`portrait ${label}: bigger, wrapped, and inside the canvas`, () => {
    const plan = adoptLayout(w, h, true, ui);
    assert.ok(plan.k > 1, `scaled up (k=${plan.k})`);
    assert.ok(plan.title !== null && plan.title.y - 20 * plan.k >= 0, 'title on screen');
    assertTidy(plan, w, h);
    for (const group of GROUPS) assert.equal(plan.cells[group].length, ADOPT_GROUP_SIZES[group]);
  });
}

test('a squarish portrait canvas falls back to the side-by-side layout', () => {
  assertTidy(adoptLayout(640, 900, true, 1), 640, 900);
  const squarish = adoptLayout(640, 620, true, 1.2);
  assert.ok(squarish.preview !== null);
  assertTidy(squarish, 640, 620);
});

test('a host that shows the title leaves more room for the pets', () => {
  const [w, h, ui] = [640, 1022, 640 / 375] as const;
  const web = adoptLayout(w, h, true, ui, false);
  const app = adoptLayout(w, h, true, ui, true);
  assert.equal(app.title, null);
  assert.ok(app.k > web.k);
  assert.ok(app.form.start + (22 * w) / 375 <= h);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { designSizeForHost, isPortraitDesign } from '../game/viewport';
import {
  bottomClearance,
  chipBandTop,
  chipRow,
  hudObstacles,
  hudPanel,
  HUD_PANEL_W,
  JOYSTICK_RADIUS,
  joystickCaptures,
  joystickCenter,
  promptCenterY,
  sceneUiScale,
  type Rect,
  type View,
} from './hudLayout';

const NOTCH = { left: 59, right: 59, top: 0, bottom: 21 };
const FLAT = { left: 0, right: 0, top: 0, bottom: 0 };

function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function viewOf(w: number, h: number, touch: boolean, safe = FLAT): View {
  const design = designSizeForHost(w, h);
  return { w: design.width, h: design.height, k: sceneUiScale({ displaySize: { width: w }, width: design.width }), touch, safe };
}

const SCREENS = [
  ['iPhone landscape', 844, 390, true, NOTCH],
  ['large iPhone landscape', 932, 430, true, NOTCH],
  ['iPhone SE landscape', 667, 375, true, FLAT],
  ['short landscape', 844, 300, true, FLAT],
  ['iPad landscape', 1180, 820, true, FLAT],
  ['phone portrait', 390, 844, true, { left: 0, right: 0, top: 59, bottom: 34 }],
  ['small phone portrait', 320, 568, true, FLAT],
  ['desktop', 1264, 750, false, FLAT],
] as const;

for (const [label, w, h, touch, safe] of SCREENS) {
  const view = viewOf(w, h, touch, safe);
  const css = (n: number) => (n * w) / view.w;

  test(`${label}: the panel, joystick and buttons stay on screen and apart`, () => {
    const rects = hudObstacles(view);
    for (const [i, rect] of rects.entries()) {
      assert.ok(css(rect.x) >= safe.left - 1e-6 && css(rect.x + rect.w) <= w - safe.right + 1e-6, `${i} clears the notch`);
      assert.ok(rect.y >= 0 && rect.y + rect.h <= view.h + 1e-6, `${i} on screen`);
      for (const other of rects.slice(i + 1)) assert.equal(overlaps(rect, other), false);
    }
    assert.ok(Math.abs(css(hudPanel(view).w) - HUD_PANEL_W) < 1e-6 || view.k === 1, 'the panel reads at its design size');
  });

  test(`${label}: six buttons are thumb-sized and a prompt never covers them`, () => {
    const row = chipRow(view, 6);
    if (touch) assert.ok(css(row.size) >= 40, `${css(row.size)} CSS px`);
    assert.ok(row.step > row.size);
    for (const wide of [160, 300]) {
      const promptW = Math.min(wide * view.k, view.w - 24);
      const promptH = 44 * view.k;
      const y = promptCenterY(view, promptW, promptH);
      const prompt = { x: (view.w - promptW) / 2, y: y - promptH / 2, w: promptW, h: promptH };
      assert.ok(prompt.y >= 0);
      for (const rect of hudObstacles(view)) assert.equal(overlaps(prompt, rect), false);
    }
  });
}

test('landscape puts the buttons bottom-right, opposite the joystick', () => {
  const view = viewOf(844, 390, true, NOTCH);
  const row = chipRow(view, 6);
  const stick = joystickCenter(view);
  assert.ok(row.left > stick.cx + JOYSTICK_RADIUS * view.k);
  assert.ok(row.left + row.step * 5 + row.size > view.w * 0.85);
  assert.equal(chipBandTop(view), view.h);
});

test('portrait centres the buttons and the joystick stands above them', () => {
  const view = viewOf(390, 844, true);
  assert.ok(isPortraitDesign(view.w, view.h));
  const row = chipRow(view, 6);
  assert.ok(Math.abs(row.left + (row.step * 5 + row.size) / 2 - view.w / 2) < 1);
  const { cx, cy } = joystickCenter(view);
  assert.ok(cy + JOYSTICK_RADIUS * view.k <= row.top);
  assert.ok(joystickCaptures(cx, cy, view));
  assert.equal(joystickCaptures(cx, chipBandTop(view) + 2, view), false, 'a touch on the buttons is never the joystick');
});

test('a wide bar is lifted above the joystick and buttons', () => {
  const view = viewOf(390, 780, true);
  const lift = bottomClearance(view, 24, view.w - 48);
  for (const rect of hudObstacles(view).slice(1)) assert.ok(view.h - lift <= rect.y);
});

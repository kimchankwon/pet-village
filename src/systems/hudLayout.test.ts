import test from 'node:test';
import assert from 'node:assert/strict';
import { designSizeForHost } from '../game/viewport';
import {
  HUD_PANEL_H,
  HUD_PANEL_H_COMPACT,
  HUD_PANEL_W,
  JOYSTICK_RADIUS,
  PROMPT_BOTTOM_OFFSET,
  bottomClearance,
  chipBandHeight,
  hudObstacles,
  hudPanel,
  joystickCaptures,
  joystickCenter,
  promptCenterY,
  sceneUiScale,
  type Rect,
} from './hudLayout';

function promptRect(camW: number, centerY: number, w: number, h: number): Rect {
  return { x: camW / 2 - w / 2, y: centerY - h / 2, w, h };
}

function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Canvas size and UI scale a phone (or desktop) host of `w`×`h` CSS px gets. */
function host(w: number, h: number) {
  const design = designSizeForHost(w, h);
  const k = sceneUiScale({ displaySize: { width: w }, width: design.width });
  return { camW: design.width, camH: design.height, k };
}

test('desktop layout is the plain design geometry', () => {
  const { camW, camH, k } = host(1264, 750);
  assert.equal(k, 1);
  assert.deepEqual(hudPanel(camW, camH, false, k), { x: 10, y: camH - HUD_PANEL_H - 10, w: HUD_PANEL_W, h: HUD_PANEL_H });
  assert.equal(promptCenterY(camW, camH, false, 300, 27, k), camH - PROMPT_BOTTOM_OFFSET);
  assert.equal(chipBandHeight(camW, camH, k), 0);
});

test('touch landscape stacks the HUD above the corner joystick', () => {
  assert.deepEqual(joystickCenter(750, 600), { cx: 22 + 54, cy: 600 - 22 - 54 });
  assert.equal(hudPanel(750, 600, true).y, 600 - 22 - 108 - HUD_PANEL_H - 10);
});

for (const [w, h] of [[390, 844], [390, 780], [360, 740], [320, 568]] as const) {
  test(`phone ${w}x${h}: HUD and joystick read at design size and sit above the chip row`, () => {
    const { camW, camH, k } = host(w, h);
    const css = (n: number) => (n * w) / camW;
    const panel = hudPanel(camW, camH, true, k);
    assert.ok(Math.abs(css(panel.w) - HUD_PANEL_W) < 1e-6, 'panel is its design width in CSS px');
    assert.ok(css(JOYSTICK_RADIUS * k) * 2 >= 100, 'joystick is thumb-sized');

    const [hud, stick, band] = hudObstacles(camW, camH, true, k);
    assert.ok(band && band.y + band.h === camH && band.w === camW, 'chip row spans the bottom edge');
    assert.ok(css(band.h) >= 40 + 8 - 1e-6, 'chip row leaves a 40 CSS px tap target');
    for (const r of [hud!, stick!]) {
      assert.ok(r.x >= 0 && r.x + r.w <= camW && r.y >= 0, `${JSON.stringify(r)} on screen`);
      assert.ok(!overlaps(r, band), `${JSON.stringify(r)} clear of the chip row`);
    }
    assert.ok(!overlaps(hud!, stick!), 'HUD and joystick do not overlap');
  });

  test(`phone ${w}x${h}: the joystick sits in the bottom-left corner, just above the chip row`, () => {
    const { camW, camH, k } = host(w, h);
    const css = (n: number) => (n * w) / camW;
    const [, stick, band] = hudObstacles(camW, camH, true, k);
    assert.ok(css(stick!.x) <= 12, `left edge at ${css(stick!.x)} CSS px`);
    assert.ok(band!.y - (stick!.y + stick!.h) <= 12 * k, 'bottom edge hugs the chip row');
    const hud = hudPanel(camW, camH, true, k);
    // Wide enough phones keep the HUD on the same row, to the joystick's right.
    if (w >= 360) {
      assert.ok(hud.x >= stick!.x + stick!.w, 'HUD is right of the joystick');
      assert.ok(Math.abs(hud.y + hud.h - (stick!.y + stick!.h)) < 1e-6, 'HUD and joystick share a bottom edge');
    } else {
      assert.ok(hud.y + hud.h <= stick!.y, 'narrow phone: HUD stacks above the joystick');
    }
  });
}

for (const [label, camW, camH, touch, k] of [
  ['desktop 4:3', 800, 600, false, 1],
  ['touch 5:4 landscape', 750, 600, true, 1],
  ['touch landscape phone', 1298, 600, true, 1.54],
  ['touch portrait', 640, 1338, true, 1],
  ['touch portrait phone', 640, 1385, true, 640 / 390],
  ['desktop portrait', 640, 1338, false, 1],
] as const) {
  test(`a long prompt clears the HUD, joystick and chips (${label})`, () => {
    const w = 430 * k;
    const h = 27 * k;
    const y = promptCenterY(camW, camH, touch, w, h, k);
    const rect = promptRect(camW, y, w, h);
    for (const obstacle of hudObstacles(camW, camH, touch, k)) {
      assert.equal(overlaps(rect, obstacle), false, `${JSON.stringify(rect)} hits ${JSON.stringify(obstacle)}`);
    }
    assert.ok(rect.y > 0);
  });
}

test('a bar wide enough to reach the HUD is lifted above it; a centred desktop bar is not', () => {
  // Phone portrait: the chat line spans nearly the full width.
  const { camW, camH, k } = host(390, 780);
  const lift = bottomClearance(camW, camH, true, 24, camW - 48, k);
  for (const obstacle of hudObstacles(camW, camH, true, k)) {
    assert.ok(camH - lift <= obstacle.y, 'bar bottom sits above every HUD obstacle');
  }
  // Desktop: a 520-wide bar centred on a 1010-wide camera starts right of the HUD.
  assert.equal(bottomClearance(1010, 600, false, 245, 520), 0);
});

test('short touch landscape puts the HUD beside the joystick instead of off the top', () => {
  // 844x240 CSS host -> 2110x600 design at k = 2.5 (stacking needs ~670px).
  const [camW, camH, k] = [2110, 600, 2.5];
  const hud = hudPanel(camW, camH, true, k);
  const stick = joystickCenter(camW, camH, k);
  const r = 54 * k;
  assert.ok(hud.y >= 0 && hud.y + hud.h <= camH, `HUD on screen (y=${hud.y})`);
  assert.ok(hud.x >= stick.cx + r, 'HUD clears the joystick to its right');
  assert.ok(hud.x + hud.w <= camW);
  // A normal landscape phone still stacks the HUD above the joystick.
  const tall = hudPanel(750, 600, true, 1);
  assert.equal(tall.x, 10);
  assert.ok(tall.y + tall.h <= joystickCenter(750, 600, 1).cy - 54);
});

test('touches in the portrait chip row never go to the joystick', () => {
  const { camW, camH, k } = host(390, 844);
  const { cx, cy } = joystickCenter(camW, camH, k);
  const bandTop = camH - chipBandHeight(camW, camH, k);
  assert.ok(joystickCaptures(cx, cy, camW, camH, k), 'centre is captured');
  // Straight down from the centre, still inside the 1.4x ring but in the chip row.
  const inBand = bandTop + 2 * k;
  assert.ok(Math.hypot(0, inBand - cy) <= JOYSTICK_RADIUS * k * 1.4, 'the ring does reach the chip row');
  assert.equal(joystickCaptures(cx, inBand, camW, camH, k), false);
  assert.ok(joystickCaptures(cx, bandTop - 1, camW, camH, k), 'just above the row is still the joystick');
  // Landscape has no chip band under the joystick.
  const stick = joystickCenter(750, 600);
  assert.ok(joystickCaptures(stick.cx, stick.cy + 54 * 1.3, 750, 600));
});

test('in the app the HUD is the three bars only, and everything else moves down with it', () => {
  const { camW, camH, k } = host(375, 599);
  const full = hudPanel(camW, camH, true, k, false);
  const compact = hudPanel(camW, camH, true, k, true);
  assert.equal(compact.h, HUD_PANEL_H_COMPACT * k);
  assert.equal(compact.y + compact.h, full.y + full.h, 'same bottom edge');
  assert.equal(compact.x, full.x);
  // A prompt wide enough to sit over the panel lands lower, nearer the thumb.
  const w = 300 * k;
  const h = 44 * k;
  assert.ok(promptCenterY(camW, camH, true, w, h, k, true) > promptCenterY(camW, camH, true, w, h, k, false));
  for (const obstacle of hudObstacles(camW, camH, true, k, true)) {
    assert.equal(overlaps(promptRect(camW, promptCenterY(camW, camH, true, w, h, k, true), w, h), obstacle), false);
  }
});

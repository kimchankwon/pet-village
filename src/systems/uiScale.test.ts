import test from 'node:test';
import assert from 'node:assert/strict';
import { designSizeForHost, playBandTop, uiScaleFor } from '../game/viewport';

test('desktop hosts keep UI chrome at its design size', () => {
  const design = designSizeForHost(1280, 740);
  assert.equal(uiScaleFor(1280, design.width), 1);
});

test('portrait phones scale UI chrome so design px are at least CSS px', () => {
  const design = designSizeForHost(370, 760);
  const k = uiScaleFor(370, design.width);
  assert.ok(Math.abs(k * (370 / design.width) - 1) < 1e-9);
  // A 14px label then reads as 14 CSS px instead of ~8.
  assert.ok(14 * k * (370 / design.width) >= 14 - 1e-9);
});

test('unknown display size falls back to no scaling', () => {
  assert.equal(uiScaleFor(0, 640), 1);
  assert.equal(uiScaleFor(Number.NaN, 640), 1);
});

test('play band centres the 600px design in tall canvases only', () => {
  assert.equal(playBandTop(600), 0);
  assert.equal(playBandTop(designSizeForHost(1280, 740).height), 0);
  assert.equal(playBandTop(1400), 400);
});

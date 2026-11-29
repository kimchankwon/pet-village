import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSIC_FRAME_MAX_HEIGHT, DEFAULT_PLATE_HEIGHT, parseTargetHeight } from './shrink-plates-args.mjs';

test('no flag uses the default height', () => {
  assert.deepEqual(parseTargetHeight([]), { height: DEFAULT_PLATE_HEIGHT });
  assert.equal(DEFAULT_PLATE_HEIGHT, 180);
});

test('a whole number above a classic frame is accepted', () => {
  assert.deepEqual(parseTargetHeight(['--height', '200']), { height: 200 });
  assert.deepEqual(parseTargetHeight(['--height', String(CLASSIC_FRAME_MAX_HEIGHT + 1)]), { height: 65 });
});

test('missing, non-numeric, fractional, zero and negative heights are refused', () => {
  for (const argv of [['--height'], ['--height', ''], ['--height', 'tall'], ['--height', '120.5'], ['--height', '0'], ['--height', '-180'], ['--height', 'NaN']]) {
    assert.ok('error' in parseTargetHeight(argv), `${JSON.stringify(argv)} should be refused`);
  }
});

test('heights that would read as classic frames are refused', () => {
  assert.ok('error' in parseTargetHeight(['--height', '64']));
  assert.ok('error' in parseTargetHeight(['--height', '48']));
});

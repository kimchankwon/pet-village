import assert from 'node:assert/strict';
import test from 'node:test';
import {
  emoteAnimationFrame,
  isPenguinEmote,
  isPenguinEmoteTexture,
  PENGUIN_EMOTE_CONFIG,
  PENGUIN_EMOTE_MENU,
  PENGUIN_EMOTES,
} from './penguinEmotes';

test('emote ids and menu config stay in sync', () => {
  assert.equal(isPenguinEmote('dance'), true);
  assert.equal(isPenguinEmote('hiphop'), true);
  assert.equal(isPenguinEmote(''), false);
  assert.equal(isPenguinEmote('spin'), false);
  assert.deepEqual([...PENGUIN_EMOTE_MENU].sort(), [...PENGUIN_EMOTES].sort());
  for (const id of PENGUIN_EMOTES) {
    assert.ok(PENGUIN_EMOTE_CONFIG[id].frameCount > 1);
  }
});

test('wave is a one-shot; dance and sit loop', () => {
  const { wave } = PENGUIN_EMOTE_CONFIG;
  assert.equal(emoteAnimationFrame('wave', 0), 0);
  assert.equal(emoteAnimationFrame('wave', wave.frameMs * (wave.frameCount - 1)), wave.frameCount - 1);
  assert.equal(emoteAnimationFrame('wave', wave.frameMs * wave.frameCount), null);
  for (const id of ['dance', 'sit', 'breakdance', 'hiphop'] as const) {
    const { frameMs, frameCount } = PENGUIN_EMOTE_CONFIG[id];
    assert.equal(emoteAnimationFrame(id, frameMs * frameCount), 0);
  }
});

test('emote texture keys are recognised for dance-scale drawing', () => {
  assert.equal(isPenguinEmoteTexture('penguin-wave'), true);
  assert.equal(isPenguinEmoteTexture('penguin-breakdance'), true);
  assert.equal(isPenguinEmoteTexture('penguin-remote-pink-hiphop'), true);
  assert.equal(isPenguinEmoteTexture('penguin-down'), false);
});

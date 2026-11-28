import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGameToNative, parseNativeToGame } from './protocol';

test('native messages round-trip through JSON and malformed ones are dropped', () => {
  const session = { type: 'session', session: { mode: 'cloud', token: 'jwt' } } as const;
  assert.deepEqual(parseNativeToGame(JSON.stringify(session)), session);
  assert.deepEqual(parseNativeToGame({ type: 'session', session: { mode: 'guest', token: 'x' } }), {
    type: 'session',
    session: { mode: 'guest' },
  });
  assert.equal(parseNativeToGame({ type: 'session', session: { mode: 'cloud' } }), null);
  assert.equal(parseNativeToGame({ type: 'penguinColor', id: 3 }), null);
  assert.equal(parseNativeToGame('not json'), null);
  assert.equal(parseNativeToGame({ type: 'evil' }), null);
});

test('game messages are validated before native acts on them', () => {
  const profile = { petName: 'Mochi', displayName: '', penguinColor: 'blue', coins: 30 };
  assert.deepEqual(parseGameToNative(JSON.stringify({ type: 'profile', profile })), { type: 'profile', profile });
  assert.equal(parseGameToNative({ type: 'profile', profile: { ...profile, coins: '30' } }), null);
  assert.deepEqual(parseGameToNative({ type: 'haptic', style: 'success' }), { type: 'haptic', style: 'success' });
  assert.equal(parseGameToNative({ type: 'haptic', style: 'explode' }), null);
  assert.deepEqual(parseGameToNative({ type: 'renameResult', requestId: 'r1', error: null }), {
    type: 'renameResult',
    requestId: 'r1',
    error: null,
  });
});

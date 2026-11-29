import test from 'node:test';
import assert from 'node:assert/strict';
import { SWEEP_SCENES, planScenes, scenesForShard, shardCount } from './sweepPlan.mjs';

test('main sweeps every scene', () => {
  assert.deepEqual(planScenes([], { full: true }), SWEEP_SCENES);
});

test('a scene file sweeps just that scene', () => {
  assert.deepEqual(planScenes(['src/scenes/CafeBoardScene.ts']), ['cafe-board']);
  assert.deepEqual(planScenes(['src/scenes/PetFlapScene.ts', 'src/systems/petFlapRules.ts']), ['pet-flap']);
  assert.deepEqual(planScenes(['src/scenes/TownScene.ts']), ['town', 'menu']);
});

test('a mini-game the sweep does not play checks the park with its booth', () => {
  assert.deepEqual(planScenes(['src/scenes/GetScene.ts']), ['east-green']);
});

test('shared code, assets and config sweep everything', () => {
  for (const file of ['src/systems/UI.ts', 'public/assets/npc/bongbongee/idle.png', 'package.json', 'index.html', 'src/game/startGame.ts', '.github/workflows/ci.yml', 'scripts/sweep.mjs']) {
    assert.deepEqual(planScenes([file]), SWEEP_SCENES, file);
  }
});

test('docs, tests, the native app, the backend and notes sweep nothing', () => {
  assert.deepEqual(
    planScenes(['README.md', 'guide.html', 'src/systems/petFlapRules.test.ts', 'mobile/src/app/play.tsx', 'convex/world.ts', 'changelog.d/x.md', '.github/workflows/deploy.yml', 'scripts/release-version.mjs']),
    [],
  );
});

test('scenes come back in sweep order without duplicates', () => {
  assert.deepEqual(planScenes(['src/scenes/ShoreScene.ts', 'src/scenes/ParkScene.ts', 'src/scenes/FishingScene.ts']), ['west-green', 'east-green', 'shore']);
});

test('shards: about six scenes each, at most four, none when there is nothing to do', () => {
  assert.equal(shardCount(0), 0);
  assert.equal(shardCount(1), 1);
  assert.equal(shardCount(SWEEP_SCENES.length), 2);
  assert.equal(shardCount(40), 4);
});

test('shards split the scenes evenly and cover each exactly once', () => {
  const total = 3;
  const parts = [1, 2, 3].map((i) => scenesForShard(SWEEP_SCENES, i, total));
  assert.deepEqual(parts.flat().sort(), [...SWEEP_SCENES].sort());
  assert.ok(Math.max(...parts.map((p) => p.length)) - Math.min(...parts.map((p) => p.length)) <= 1);
  assert.throws(() => scenesForShard(SWEEP_SCENES, 0, 2));
});

// THROWAWAY: proves `ci` fails on a failing test. Reverted in the next commit.
test('throwaway failing test (reverted next)', () => {
  assert.equal(1 + 1, 3);
});

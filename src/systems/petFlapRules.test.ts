import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PET_FLAP_DIFFICULTIES,
  PET_FLAP_PHYSICS,
  PET_FLAP_WIN_REWARDS,
  flap,
  gapHeight,
  newPetFlap,
  petFlapConsolationCoins,
  advancePillars,
  crashesAt,
  movePet,
  stepPetFlap,
  type PetFlapDifficulty,
  type PetFlapState,
} from './petFlapRules';

const DIFFICULTIES: PetFlapDifficulty[] = ['easy', 'normal', 'hard'];
const DT = 1 / 60;
// Every arena PetFlapScene can hand the rules: desktop 4:3 and wide, and the
// 640-wide portrait arena from its shortest (420) to its tallest (1200).
const ARENAS = [
  { width: 800, height: 600 },
  { width: 1280, height: 600 },
  { width: 640, height: 420 },
  { width: 640, height: 900 },
  { width: 640, height: 1200 },
];

test('the pet hovers until the first flap', () => {
  const s = newPetFlap('easy', 800, 600, 1);
  const after = stepPetFlap(s, 1);
  assert.equal(after, s);
  const flapped = flap(s);
  assert.equal(flapped.started, true);
  assert.equal(flapped.vy, -PET_FLAP_PHYSICS.flapSpeed);
});

test('without flapping the pet falls and crashes into the ground', () => {
  let s = flap(newPetFlap('easy', 800, 600, 1));
  for (let i = 0; i < 600 && !s.over; i++) s = stepPetFlap(s, DT);
  assert.equal(s.over, true);
  assert.equal(s.won, false);
  assert.equal(s.y + PET_FLAP_PHYSICS.radius, 600 - PET_FLAP_PHYSICS.groundHeight);
});

test('a finished run ignores flaps and steps', () => {
  let s = flap(newPetFlap('easy', 800, 600, 1));
  for (let i = 0; i < 600 && !s.over; i++) s = stepPetFlap(s, DT);
  assert.equal(flap(s), s);
  assert.equal(stepPetFlap(s, DT), s);
});

test('gaps narrow from the start gap to the minimum by the last pillar', () => {
  for (const d of DIFFICULTIES) {
    const cfg = PET_FLAP_DIFFICULTIES[d];
    assert.equal(gapHeight(d, 0), cfg.startGap);
    assert.equal(gapHeight(d, cfg.pillars - 1), cfg.minGap);
    assert.ok(cfg.minGap > PET_FLAP_PHYSICS.radius * 2 * 3, `${d} gap must fit the pet with room`);
  }
});

test('runs are deterministic for a seed', () => {
  const play = () => {
    let s = flap(newPetFlap('normal', 800, 600, 42));
    for (let i = 0; i < 300; i++) s = stepPetFlap(s, DT);
    return s.pillars.map((p) => p.gapTop);
  };
  assert.deepEqual(play(), play());
});

/** A player can tap about ten times a second; the solver may flap at most that often. */
const TAP_FRAMES = 6;

/**
 * Prove a seed can be cleared: walk every flap / no-flap choice at each tap
 * window, keeping one representative per (height, speed) bucket. The pillars
 * do not depend on the pet, so they are simulated once and shared.
 */
function clearable(difficulty: PetFlapDifficulty, width: number, height: number, seed: number): { ok: boolean; passed: number } {
  const target = PET_FLAP_DIFFICULTIES[difficulty].pillars;
  const start = flap(newPetFlap(difficulty, width, height, seed));
  let world = start;
  let frontier = new Map<string, { y: number; vy: number }>([['start', { y: start.y, vy: start.vy }]]);
  for (let frame = 0; frame < 60 * 240; frame += TAP_FRAMES) {
    const next = new Map<string, { y: number; vy: number }>();
    let w = world;
    const worlds: PetFlapState[] = [];
    for (let i = 0; i < TAP_FRAMES; i++) {
      w = advancePillars(w, DT);
      worlds.push(w);
    }
    for (const pet of frontier.values()) {
      for (const tap of [false, true]) {
        let { y, vy } = pet;
        if (tap) vy = -PET_FLAP_PHYSICS.flapSpeed;
        let alive = true;
        for (const view of worlds) {
          ({ y, vy } = movePet(y, vy, DT));
          if (crashesAt(view, y)) {
            alive = false;
            break;
          }
        }
        if (alive) next.set(`${Math.round(y / 3)},${Math.round(vy / 40)}`, { y, vy });
      }
    }
    world = w;
    frontier = next;
    if (frontier.size === 0) return { ok: false, passed: world.passed };
    if (world.passed >= target) return { ok: true, passed: world.passed };
  }
  return { ok: false, passed: world.passed };
}

test('every difficulty can be cleared, on every seed, in every arena', () => {
  for (const arena of ARENAS) {
    for (const d of DIFFICULTIES) {
      for (let seed = 1; seed <= 10; seed++) {
        const result = clearable(d, arena.width, arena.height, seed);
        assert.ok(result.ok, `${d} seed ${seed} in ${arena.width}×${arena.height}: no way past pillar ${result.passed + 1}`);
      }
    }
  }
});

test('gaps stay inside the arena and within reach of the gap before', () => {
  for (const arena of ARENAS) {
    for (const d of DIFFICULTIES) {
      let world = flap(newPetFlap(d, arena.width, arena.height, 7));
      const gaps = new Map<number, { gapTop: number; gapHeight: number }>();
      for (let i = 0; i < 60 * 240 && world.spawned < PET_FLAP_DIFFICULTIES[d].pillars; i++) {
        world = advancePillars(world, DT);
        for (const p of world.pillars) gaps.set(p.id, p);
      }
      const list = [...gaps.values()];
      assert.equal(list.length, PET_FLAP_DIFFICULTIES[d].pillars);
      for (const [i, p] of list.entries()) {
        assert.ok(p.gapTop >= PET_FLAP_PHYSICS.edgeMargin);
        assert.ok(p.gapTop + p.gapHeight <= arena.height - PET_FLAP_PHYSICS.groundHeight - PET_FLAP_PHYSICS.edgeMargin + 1);
        if (i > 0) {
          assert.ok(list[i - 1]!.gapTop - p.gapTop <= PET_FLAP_PHYSICS.maxRise + 1);
          assert.ok(p.gapTop - list[i - 1]!.gapTop <= PET_FLAP_PHYSICS.maxDrop + 1);
        }
      }
    }
  }
});

test('a crash banks less than a clear', () => {
  for (const d of DIFFICULTIES) {
    const target = PET_FLAP_DIFFICULTIES[d].pillars;
    assert.equal(petFlapConsolationCoins(d, 0), 0);
    assert.ok(petFlapConsolationCoins(d, target - 1) < PET_FLAP_WIN_REWARDS[d].coins);
    assert.ok(petFlapConsolationCoins(d, target - 1) > 0);
  }
});

test('harder runs are longer, faster and pay more', () => {
  const [e, n, h] = DIFFICULTIES.map((d) => PET_FLAP_DIFFICULTIES[d]);
  assert.ok(e!.pillars < n!.pillars && n!.pillars < h!.pillars);
  assert.ok(e!.startSpeed < n!.startSpeed && n!.startSpeed < h!.startSpeed);
  assert.ok(PET_FLAP_WIN_REWARDS.easy.coins < PET_FLAP_WIN_REWARDS.normal.coins);
  assert.ok(PET_FLAP_WIN_REWARDS.normal.coins < PET_FLAP_WIN_REWARDS.hard.coins);
});

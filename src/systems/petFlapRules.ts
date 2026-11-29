// Pet Flap: tap to flap your pet through the gaps between snowy pillars.
// Clear the difficulty's pillar count to win; a crash still banks a little.
//
// Pure, frame-rate-independent state machine: each step takes a state and a
// dt in seconds and returns the next state. y grows downward, as on screen.
// Mechanics adapted from The SHED's Flap (gravity / flap impulse, a gap that
// never rises further than a flap can climb), retuned for short pet runs.

export type PetFlapDifficulty = 'easy' | 'normal' | 'hard';

export const PET_FLAP_PHYSICS = {
  /** The pet's x, as a share of the arena width. */
  xShare: 0.3,
  /** Collision radius; a little smaller than the drawn pet so grazes feel fair. */
  radius: 15,
  gravity: 1500,
  flapSpeed: 470,
  pillarWidth: 62,
  groundHeight: 56,
  /** Distance between one pillar's arrival and the next. */
  spacing: 240,
  /** How far a gap may sit above / below the one before it, so the next gap is always reachable. */
  maxRise: 170,
  maxDrop: 200,
  /** Keep gaps this far from the ceiling and the ground. */
  edgeMargin: 50,
} as const;

export const PET_FLAP_DIFFICULTIES: Record<
  PetFlapDifficulty,
  { label: string; pillars: number; startSpeed: number; speedPerPillar: number; startGap: number; minGap: number }
> = {
  easy: { label: 'Easy', pillars: 10, startSpeed: 140, speedPerPillar: 2, startGap: 200, minGap: 180 },
  normal: { label: 'Normal', pillars: 15, startSpeed: 160, speedPerPillar: 3, startGap: 180, minGap: 155 },
  hard: { label: 'Hard', pillars: 20, startSpeed: 185, speedPerPillar: 2.5, startGap: 170, minGap: 150 },
};

/** Coins and happiness for clearing a run. Held to the economy band in gameEnergy.test.ts. */
export const PET_FLAP_WIN_REWARDS: Record<PetFlapDifficulty, { coins: number; happiness: number }> = {
  easy: { coins: 7, happiness: 5 },
  normal: { coins: 14, happiness: 9 },
  hard: { coins: 25, happiness: 14 },
};

/** A crash still banks a coin for every this-many pillars passed. */
export const PET_FLAP_CONSOLATION_PILLARS = 4;

export type Pillar = { id: number; x: number; gapTop: number; gapHeight: number; passed: boolean };

export type PetFlapState = {
  difficulty: PetFlapDifficulty;
  width: number;
  height: number;
  /** Before the first flap the pet hovers in place; gravity starts on the first tap. */
  started: boolean;
  over: boolean;
  won: boolean;
  time: number;
  passed: number;
  y: number;
  vy: number;
  pillars: Pillar[];
  /** Distance until the next pillar enters at the right edge. */
  nextIn: number;
  nextId: number;
  /** Pillars spawned so far; spawning stops once the target is out. */
  spawned: number;
  seed: number;
};

/** mulberry32: small, fast and deterministic, so runs replay exactly in tests. */
export function nextRandom(seed: number): { value: number; seed: number } {
  let t = (seed + 0x6d2b79f5) >>> 0;
  const next = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, seed: next };
}

export function newPetFlap(difficulty: PetFlapDifficulty, width: number, height: number, seed: number): PetFlapState {
  return {
    difficulty,
    width,
    height,
    started: false,
    over: false,
    won: false,
    time: 0,
    passed: 0,
    y: height * 0.42,
    vy: 0,
    pillars: [],
    nextIn: width * 0.6,
    nextId: 1,
    spawned: 0,
    seed: seed >>> 0,
  };
}

export const petX = (state: Pick<PetFlapState, 'width'>) => state.width * PET_FLAP_PHYSICS.xShare;

export function flap(state: PetFlapState): PetFlapState {
  if (state.over) return state;
  return { ...state, started: true, vy: -PET_FLAP_PHYSICS.flapSpeed };
}

export function pillarSpeed(difficulty: PetFlapDifficulty, passed: number): number {
  const cfg = PET_FLAP_DIFFICULTIES[difficulty];
  return cfg.startSpeed + Math.max(0, passed) * cfg.speedPerPillar;
}

export function gapHeight(difficulty: PetFlapDifficulty, index: number): number {
  const cfg = PET_FLAP_DIFFICULTIES[difficulty];
  const t = cfg.pillars <= 1 ? 1 : Math.min(1, Math.max(0, index) / (cfg.pillars - 1));
  return Math.round(cfg.startGap + (cfg.minGap - cfg.startGap) * t);
}

/** Lowest and highest gapTop a gap of this height may take in this arena. */
export function gapBounds(height: number, gap: number): { top: number; bottom: number } {
  const top = PET_FLAP_PHYSICS.edgeMargin;
  const bottom = Math.max(top + 1, height - PET_FLAP_PHYSICS.groundHeight - PET_FLAP_PHYSICS.edgeMargin - gap);
  return { top, bottom };
}

/**
 * How far the gap after pillar `index` may move. Between pillars the pet has
 * (spacing - pillar - pet) / speed seconds; a free fall covers ½gt² in that
 * time, and we only ask for part of it so the drop stays comfortable as the
 * run speeds up. Rising is flap-powered (~470px/s), so it scales linearly.
 */
export function gapReach(difficulty: PetFlapDifficulty, index: number): { rise: number; drop: number } {
  const P = PET_FLAP_PHYSICS;
  const seconds = (P.spacing - P.pillarWidth - P.radius * 2) / pillarSpeed(difficulty, index);
  return {
    rise: Math.min(P.maxRise, 0.5 * P.flapSpeed * seconds),
    drop: Math.min(P.maxDrop, 0.5 * (0.5 * P.gravity * seconds * seconds)),
  };
}

function spawnPillar(state: PetFlapState): void {
  const gap = gapHeight(state.difficulty, state.spawned);
  const { top, bottom } = gapBounds(state.height, gap);
  const previous = state.pillars.at(-1)?.gapTop;
  let r = nextRandom(state.seed);
  state.seed = r.seed;
  let gapTop: number;
  if (previous === undefined) {
    gapTop = top + (bottom - top) * (0.3 + 0.4 * r.value);
  } else {
    const reach = gapReach(state.difficulty, state.spawned);
    const lo = Math.max(top, previous - reach.rise);
    const hi = Math.min(bottom, previous + reach.drop);
    gapTop = lo + (hi - lo) * r.value;
  }
  state.pillars.push({
    id: state.nextId++,
    x: state.width + 4 + Math.min(0, state.nextIn),
    gapTop: Math.round(gapTop),
    gapHeight: gap,
    passed: false,
  });
  state.spawned += 1;
}

function hitsPillar(state: Pick<PetFlapState, 'width'>, y: number, pillar: Pillar): boolean {
  const x = petX(state);
  const r = PET_FLAP_PHYSICS.radius;
  if (x + r < pillar.x || x - r > pillar.x + PET_FLAP_PHYSICS.pillarWidth) return false;
  return y - r < pillar.gapTop || y + r > pillar.gapTop + pillar.gapHeight;
}

/** Whether a pet at height y would be touching the ground or a pillar in this world. */
export function crashesAt(state: Pick<PetFlapState, 'width' | 'height' | 'pillars'>, y: number): boolean {
  if (y + PET_FLAP_PHYSICS.radius >= state.height - PET_FLAP_PHYSICS.groundHeight) return true;
  return state.pillars.some((p) => hitsPillar(state, y, p));
}

/**
 * Scroll the pillars, count the ones passed and spawn the next. None of this
 * depends on the pet's height, so every surviving run sees the same pillars at
 * the same time — which is what lets the tests prove each seed is clearable.
 */
export function advancePillars(previous: PetFlapState, dt: number): PetFlapState {
  const state: PetFlapState = { ...previous, pillars: previous.pillars.map((p) => ({ ...p })) };
  const target = PET_FLAP_DIFFICULTIES[state.difficulty].pillars;
  state.time += dt;
  const travelled = pillarSpeed(state.difficulty, state.passed) * dt;
  const x = petX(state);
  for (const pillar of state.pillars) pillar.x -= travelled;
  state.pillars = state.pillars.filter((p) => p.x + PET_FLAP_PHYSICS.pillarWidth > -4);
  for (const pillar of state.pillars) {
    if (!pillar.passed && pillar.x + PET_FLAP_PHYSICS.pillarWidth < x - PET_FLAP_PHYSICS.radius) {
      pillar.passed = true;
      state.passed += 1;
    }
  }
  state.nextIn -= travelled;
  if (state.nextIn <= 0 && state.spawned < target) {
    spawnPillar(state);
    state.nextIn += PET_FLAP_PHYSICS.spacing;
  }
  return state;
}

/** One step of the pet's own motion: gravity, and the ceiling stops a climb. */
export function movePet(y: number, vy: number, dt: number): { y: number; vy: number } {
  let nextVy = vy + PET_FLAP_PHYSICS.gravity * dt;
  let nextY = y + nextVy * dt;
  if (nextY < PET_FLAP_PHYSICS.radius) {
    nextY = PET_FLAP_PHYSICS.radius;
    nextVy = Math.max(0, nextVy);
  }
  return { y: nextY, vy: nextVy };
}

export function stepPetFlap(previous: PetFlapState, dt: number): PetFlapState {
  if (previous.over || !previous.started || dt <= 0) return previous;
  const state = advancePillars(previous, dt);
  const moved = movePet(previous.y, previous.vy, dt);
  state.y = moved.y;
  state.vy = moved.vy;
  const floor = state.height - PET_FLAP_PHYSICS.groundHeight;
  if (crashesAt(state, state.y)) {
    if (state.y + PET_FLAP_PHYSICS.radius >= floor) state.y = floor - PET_FLAP_PHYSICS.radius;
    state.over = true;
    return state;
  }
  if (state.passed >= PET_FLAP_DIFFICULTIES[state.difficulty].pillars) {
    state.over = true;
    state.won = true;
  }
  return state;
}

/** What a crashed run banks: a coin per few pillars, always below a clear. */
export function petFlapConsolationCoins(difficulty: PetFlapDifficulty, passed: number): number {
  const coins = Math.floor(Math.max(0, passed) / PET_FLAP_CONSOLATION_PILLARS);
  return Math.min(coins, PET_FLAP_WIN_REWARDS[difficulty].coins - 1);
}

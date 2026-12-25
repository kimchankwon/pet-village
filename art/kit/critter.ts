import { Sculpt, forms as f, type Triple } from './sculpt';
import { INK, ROSE, SNOW } from './palette';

export const POSES = ['neutral1', 'neutral2', 'walk1', 'walk2', 'sad', 'happy', 'sleep', 'jump'] as const;
export type Pose = (typeof POSES)[number];

export interface Stance {
  pose: Pose;
  lift: number;
  squash: number;
  lean: number;
  nod: number;
  feet: [number, number];
  arms: [number, number];
  tail: number;
  ears: number;
  eyes: 'open' | 'shut' | 'glad' | 'low';
  mouth: 'smile' | 'laugh' | 'frown' | 'none';
}

const calm: Stance = { pose: 'neutral1', lift: 0, squash: 1, lean: 0, nod: 0, feet: [0, 0], arms: [0.25, 0.25], tail: 0, ears: 0, eyes: 'open', mouth: 'smile' };

export const STANCES: Record<Pose, Stance> = {
  neutral1: calm,
  neutral2: { ...calm, pose: 'neutral2', squash: 0.95, tail: 0.3, ears: 0.12, arms: [0.4, 0.4] },
  walk1: { ...calm, pose: 'walk1', lift: 0.08, lean: 0.07, feet: [1, -1], arms: [-0.6, 0.9], tail: 0.45, ears: 0.2 },
  walk2: { ...calm, pose: 'walk2', lift: 0.08, lean: -0.07, feet: [-1, 1], arms: [0.9, -0.6], tail: -0.45, ears: -0.1 },
  sad: { ...calm, pose: 'sad', squash: 0.93, nod: 0.16, arms: [0.05, 0.05], tail: -0.5, ears: -0.55, eyes: 'low', mouth: 'frown' },
  happy: { ...calm, pose: 'happy', lift: 0.06, squash: 1.03, arms: [2.3, 2.3], tail: 0.6, ears: 0.3, eyes: 'glad', mouth: 'laugh' },
  sleep: { ...calm, pose: 'sleep', squash: 0.84, nod: 0.12, arms: [0.1, 0.1], tail: -0.2, ears: -0.35, eyes: 'shut', mouth: 'none' },
  jump: { ...calm, pose: 'jump', lift: 0.2, squash: 1.06, feet: [0.7, 0.7], arms: [1.9, 1.9], tail: 0.8, ears: 0.55, mouth: 'laugh' },
};

export interface Critter {
  coat: number;
  coatTop?: number;
  belly?: number;
  feet?: number;
  hands?: number;
  cheek?: number;
  eye?: number;
  muzzle?: number;
  nose?: number;
  head?: Triple;
  body?: Triple;
  eyes?: { x?: number; y?: number; size?: number };
  noArms?: boolean;
  noFeet?: boolean;
  fluff?: boolean;
  onHead?: (s: Sculpt, stance: Stance) => void;
  onBody?: (s: Sculpt, stance: Stance) => void;
  behind?: (s: Sculpt, stance: Stance) => void;
}

const HEAD: Triple = [0.66, 0.58, 0.56];
const BODY: Triple = [0.44, 0.42, 0.38];

export function face(s: Sculpt, stance: Stance, [w, h, d]: Triple, look: { eye?: number; cheek?: number; muzzle?: number; nose?: number; x?: number; y?: number; size?: number }) {
  const depth = (x: number, y: number) => d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2 - (y / h) ** 2));
  const place = (x: number, y: number, out = 0): { at: Triple; turn: Triple } => ({ at: [x, y, depth(x, y) + out], turn: [-Math.asin(Math.max(-1, Math.min(1, y / h))) * 0.8, Math.asin(Math.max(-1, Math.min(1, x / w))) * 0.8, 0] });
  const eye = look.eye ?? INK;
  const ex = look.x ?? 0.27;
  const ey = look.y ?? -0.03;
  const size = look.size ?? 0.105;
  if (look.muzzle !== undefined) s.add(f.ball, { color: look.muzzle, bare: true, at: [0, -0.2, depth(0, -0.2) - 0.05], scale: [0.21, 0.15, 0.12] });
  const front = look.muzzle !== undefined ? 0.07 : 0;
  for (const side of [-1, 1]) {
    const spot = place(ex * side, ey, 0.005);
    if (stance.eyes === 'open' || stance.eyes === 'low') {
      const tall = stance.eyes === 'low' ? 0.92 : 1.28;
      s.add(f.ball, { color: eye, bare: true, ...spot, scale: [size, size * tall, 0.045] });
      s.add(f.ball, { color: SNOW, bare: true, glow: 1, at: [spot.at[0] - size * 0.28, spot.at[1] + size * 0.48, spot.at[2] + 0.04], scale: [size * 0.36, size * 0.4, 0.02] });
      s.add(f.ball, { color: SNOW, bare: true, glow: 1, at: [spot.at[0] + size * 0.3, spot.at[1] - size * 0.45, spot.at[2] + 0.04], scale: [size * 0.17, size * 0.17, 0.02] });
      if (stance.eyes === 'low') s.add(f.box, { color: eye, bare: true, at: [spot.at[0], spot.at[1] + size * 1.75, spot.at[2] - 0.02], scale: [size * 1.7, 0.035, 0.05], turn: [0, 0, side * -0.38] });
    } else {
      const up = stance.eyes === 'glad';
      s.add(f.arc, { color: eye, bare: true, at: [spot.at[0], spot.at[1] + (up ? -0.03 : 0.03), spot.at[2] + 0.015], scale: [size, size * (up ? 0.95 : 0.6), 0.12], turn: [0, spot.turn[1], up ? 0 : Math.PI] });
    }
    const cheek = place(ex * side * 1.5, ey - 0.15, 0.002);
    s.add(f.ball, { color: look.cheek ?? ROSE, bare: true, glow: 0.4, ...cheek, scale: [0.085, 0.052, 0.022] });
  }
  if (look.nose !== undefined) s.add(f.ball, { color: look.nose, bare: true, at: [0, -0.12, depth(0, -0.12) + front + 0.01], scale: [0.055, 0.04, 0.035] });
  const my = look.nose !== undefined ? -0.215 : -0.16;
  const mz = depth(0, my) + front + 0.012;
  if (stance.mouth === 'smile') s.add(f.arc, { color: eye, bare: true, at: [0, my + 0.03, mz], scale: [0.06, 0.05, 0.1], turn: [0.1, 0, Math.PI] });
  if (stance.mouth === 'frown') s.add(f.arc, { color: eye, bare: true, at: [0, my - 0.03, mz], scale: [0.055, 0.045, 0.1], turn: [0.1, 0, 0] });
  if (stance.mouth === 'laugh') {
    s.add(f.ball, { color: 0x8a3650, bare: true, at: [0, my, mz - 0.01], scale: [0.09, 0.082, 0.035] });
    s.add(f.ball, { color: 0xff8fa3, bare: true, glow: 0.4, at: [0, my - 0.03, mz + 0.008], scale: [0.055, 0.038, 0.026] });
  }
}

const POM: Triple = [0.86, 0.76, 0.76];
const TUFTS = 120;

function pom(spec: Critter, stance: Stance) {
  const s = new Sculpt();
  const walking = stance.pose === 'walk1' || stance.pose === 'walk2';
  const top = spec.coatTop ?? spec.coat;
  s.group({ at: [0, stance.lift * 1.3, 0], turn: [0, walking ? 0.42 : 0, stance.lean * 1.6], scale: [2 - stance.squash, stance.squash, 2 - stance.squash] }, () => {
    s.group({ at: [0, 0.86, 0], turn: [stance.nod * 0.5, 0, 0] }, () => {
      s.add(f.ball, { color: spec.coat, top, scale: POM });
      for (let i = 0; i < TUFTS; i++) {
        const y = 1 - (2 * (i + 0.5)) / TUFTS;
        const around = i * Math.PI * (3 - Math.sqrt(5));
        const x = Math.cos(around) * Math.sqrt(1 - y * y);
        const z = Math.sin(around) * Math.sqrt(1 - y * y);
        if (z > 0.2 && (x / 0.72) ** 2 + ((y + 0.1) / 0.62) ** 2 < 1) continue;
        const tuft = 0.19 + 0.03 * Math.sin(i * 2.4);
        const shade = y > 0.1 ? top : spec.coat;
        s.group({ at: [x * POM[0] * 0.9, y * POM[1] * 0.9, z * POM[2] * 0.9], turn: [0, Math.atan2(x, z), 0] }, () => {
          s.add(f.drop, { color: spec.coat, top: shade, turn: [Math.acos(y) + 0.3, 0, 0], scale: [tuft, 0.165, tuft] });
        });
      }
      if (spec.belly !== undefined) s.add(f.ball, { color: spec.belly, bare: true, at: [0, -0.09, 0.2], scale: [0.66, 0.53, 0.62] });
      s.group({ at: [0, -0.02, 0.05] }, () => face(s, stance, [POM[0], POM[1], POM[2]], { eye: spec.eye, cheek: spec.cheek, x: 0.27, y: 0.03, size: 0.15, ...spec.eyes }));
      s.group({ at: [0, 0.16, 0], scale: 1.05 }, () => spec.onHead?.(s, stance));
    });
  });
  return s.build();
}

export function critter(spec: Critter, stance: Stance) {
  if (spec.fluff) return pom(spec, stance);
  const s = new Sculpt();
  const head = spec.head ?? HEAD;
  const body = spec.body ?? BODY;
  const foot = 0.1;
  const walking = stance.pose === 'walk1' || stance.pose === 'walk2';
  s.group({ at: [0, stance.lift, 0], turn: [0, walking ? 0.5 : 0, 0] }, () => {
    if (!spec.noFeet) for (const [i, side] of ([-1, 1] as const).entries()) {
      const step = stance.feet[i]!;
      s.add(f.ball, { color: spec.feet ?? spec.coat, at: [side * 0.2, foot + Math.max(0, step) * (stance.pose === 'jump' ? -0.05 : 0.1), 0.08 + (walking ? step * 0.17 : 0)], scale: [0.15, foot, 0.19], turn: [stance.pose === 'jump' ? 0.5 : 0, side * 0.2, 0] });
    }
    s.group({ at: [0, 0.1, 0], turn: [0, 0, stance.lean], scale: [2 - stance.squash, stance.squash, 2 - stance.squash] }, () => {
      const hip = body[1] * 0.92;
      spec.behind?.(s, stance);
      s.group({ at: [0, hip, 0] }, () => {
        s.add(f.ball, { color: spec.coat, top: spec.coatTop ?? spec.coat, scale: body });
        if (spec.belly !== undefined) s.add(f.ball, { color: spec.belly, bare: true, at: [0, -0.03, body[2] * 0.3], scale: [body[0] * 0.7, body[1] * 0.76, body[2] * 0.76] });
        if (!spec.noArms) for (const [i, side] of ([-1, 1] as const).entries()) {
          const swing = stance.arms[i]!;
          s.group({ at: [side * body[0] * 0.86, body[1] * 0.42, 0.06], turn: [walking ? -swing * 0.5 : 0, 0, side * (walking ? 0.45 : swing)] }, () => {
            s.add(f.ball, { color: spec.hands ?? spec.coat, at: [side * 0.02, -0.15, 0.02], scale: [0.095, 0.19, 0.105] });
          });
        }
        spec.onBody?.(s, stance);
      });
      s.group({ at: [0, hip + body[1] * 0.62 + head[1] * 0.78, 0.04], turn: [stance.nod, 0, -stance.lean * 0.6] }, () => {
        s.add(f.ball, { color: spec.coat, top: spec.coatTop ?? spec.coat, scale: head });
        face(s, stance, head, { eye: spec.eye, cheek: spec.cheek, muzzle: spec.muzzle, nose: spec.nose, ...spec.eyes });
        spec.onHead?.(s, stance);
      });
    });
  });
  return s.build();
}

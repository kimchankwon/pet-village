import { Sculpt, forms as f, type Triple } from './sculpt';
import { CREAM, INK, MINT, PAPER, ROSE, SKY, SNOW } from './palette';

export const COAT = 0x3f8fe0;
const COAT_TOP = 0x5aa8f0;
const BEAK = 0xffa53d;
const FOOT = 0xff9a3c;

export interface Pose {
  yaw?: number;
  lift?: number;
  squash?: number;
  roll?: number;
  pitch?: number;
  nod?: number;
  tilt?: number;
  flippers?: [number, number];
  sweep?: [number, number];
  feet?: [number, number];
  spread?: number;
  spin?: number;
  sit?: boolean;
  upside?: boolean;
  glad?: boolean;
}

export const FACINGS = { down: 0, up: Math.PI, side: Math.PI / 2, se: Math.PI / 4, sw: -Math.PI / 4, ne: (Math.PI * 3) / 4, nw: (-Math.PI * 3) / 4 } as const;

const wave = (t: number, beat = 1) => Math.sin(t * Math.PI * 2 * beat);

export function walkPose(facing: keyof typeof FACINGS, frame: number): Pose {
  if (!frame) return { yaw: FACINGS[facing], flippers: [0.28, 0.28] };
  const t = (frame - 1) / 8;
  const step = wave(t);
  return { yaw: FACINGS[facing], lift: Math.abs(wave(t + 0.125)) * 0.07, roll: step * 0.1, feet: [step, -step], flippers: [0.42 + step * 0.12, 0.42 - step * 0.12], sweep: [-step * 0.6, step * 0.6] };
}

export const EMOTES: Record<string, { frames: number; pose: (t: number) => Pose }> = {
  dance: {
    frames: 24,
    pose: (t) => {
      const beat = wave(t, 3);
      const spin = t > 0.72 ? ((t - 0.72) / 0.28) * Math.PI * 2 : 0;
      return { yaw: spin + wave(t, 1.5) * 0.4, lift: Math.abs(beat) * 0.12, roll: beat * 0.16, tilt: -beat * 0.12, flippers: [1.1 + beat * 1.1, 1.1 - beat * 1.1], feet: [Math.max(0, beat), Math.max(0, -beat)], glad: t > 0.4 };
    },
  },
  wave: { frames: 8, pose: (t) => ({ roll: -0.05, tilt: 0.1, flippers: [0.3, 2.35 + wave(t, 2) * 0.35], glad: true }) },
  breakdance: {
    frames: 16,
    pose: (t) => (t < 0.25 ? { lift: 0, squash: 1 - t * 0.5, yaw: t * 4, flippers: [1.2, 1.2] } : { upside: true, spin: (t - 0.25) * (Math.PI * 4) / 0.75, spread: 0.6 + wave(t, 2) * 0.2, feet: [wave(t, 2), -wave(t, 2)], flippers: [1.4, 1.4] }),
  },
  sit: { frames: 2, pose: (t) => ({ sit: true, squash: t ? 0.985 : 1, flippers: [0.4, 0.4] }) },
  hiphop: {
    frames: 16,
    pose: (t) => {
      const beat = wave(t, 2);
      return { lift: 0, squash: 0.94 + Math.abs(beat) * 0.06, yaw: wave(t) * 0.55, nod: Math.abs(beat) * 0.2, roll: wave(t) * 0.1, flippers: [0.9 + beat * 0.5, 0.9 + beat * 0.5], sweep: [-0.8 * beat - 0.4, 0.8 * beat - 0.4], spread: 0.3, feet: [Math.max(0, wave(t)), Math.max(0, -wave(t))] };
    },
  },
};

type Layer = 'body' | 'red-scarf' | 'blue-toque' | 'miner-helmet' | 'ninja-mask' | 'pizza-apron';

const HEAD: Triple = [0.5, 0.47, 0.47];

function headOf(s: Sculpt, layer: Layer, pose: Pose) {
  if (layer === 'body') {
    s.add(f.ball, { color: COAT, top: COAT_TOP, scale: HEAD });
    s.add(f.ball, { color: PAPER, bare: true, at: [0, -0.1, 0.13], scale: [0.36, 0.31, 0.36] });
    for (const side of [-1, 1]) {
      s.add(f.ball, { color: PAPER, bare: true, at: [side * 0.17, 0.05, 0.15], scale: [0.2, 0.22, 0.33] });
      if (pose.glad) s.add(f.arc, { color: INK, bare: true, at: [side * 0.18, 0.02, 0.475], scale: [0.075, 0.075, 0.1], turn: [-0.1, side * 0.3, 0] });
      else {
        s.add(f.ball, { color: INK, bare: true, at: [side * 0.18, 0.04, 0.452], scale: [0.068, 0.096, 0.04], turn: [0, side * 0.3, 0] });
        s.add(f.ball, { color: SNOW, glow: 1, bare: true, at: [side * 0.18 - 0.02, 0.08, 0.49], scale: [0.025, 0.03, 0.014] });
      }
      s.add(f.ball, { color: ROSE, glow: 0.4, bare: true, at: [side * 0.29, -0.09, 0.37], scale: [0.062, 0.038, 0.03], turn: [0, side * 0.6, 0] });
      s.add(f.drop, { color: COAT, top: COAT_TOP, at: [side * 0.05, 0.5, -0.02], scale: [0.055, 0.11, 0.055], turn: [-0.2, 0, side * -0.55] });
    }
    s.add(f.drop, { color: COAT, top: COAT_TOP, at: [0, 0.53, -0.02], scale: [0.06, 0.14, 0.06], turn: [-0.25, 0, 0] });
    s.add(f.ball, { color: BEAK, top: 0xffc168, at: [0, -0.07, 0.49], scale: [0.115, 0.062, 0.12] });
  }
  if (layer === 'blue-toque') {
    s.add(f.dome, { color: 0x4f74c8, top: SKY, at: [0, 0.14, -0.03], scale: [0.53, 0.5, 0.51], turn: [-0.12, 0, 0] });
    s.add(f.ring, { color: PAPER, at: [0, 0.17, -0.02], scale: [0.49, 0.47, 0.62], turn: [Math.PI / 2 - 0.12, 0, 0] });
    s.add(f.ball, { color: PAPER, at: [0, 0.66, -0.09], scale: 0.13 });
  }
  if (layer === 'miner-helmet') {
    s.add(f.dome, { color: 0xf0b13c, top: 0xffdd78, at: [0, 0.15, -0.02], scale: [0.54, 0.44, 0.53], turn: [-0.08, 0, 0] });
    s.add(f.tube, { color: 0xf0b13c, at: [0, 0.16, 0.03], scale: [0.59, 0.05, 0.6], turn: [-0.08, 0, 0] });
    s.add(f.tube, { color: 0x6b5872, at: [0, 0.34, 0.46], scale: [0.13, 0.12, 0.13], turn: [Math.PI / 2 - 0.2, 0, 0] });
    s.add(f.ball, { color: 0xfff3b8, glow: 1, bare: true, at: [0, 0.35, 0.53], scale: [0.1, 0.1, 0.04] });
  }
  if (layer === 'ninja-mask') {
    s.add(f.ball, { color: 0x4a4468, top: 0x625c86, at: [0, 0.04, -0.12], scale: [0.53, 0.5, 0.47] });
    s.add(f.ball, { color: 0x4a4468, at: [0, -0.2, 0.1], scale: [0.44, 0.24, 0.42] });
    s.add(f.box, { color: ROSE, at: [0, 0.27, 0.33], scale: [0.62, 0.11, 0.2], turn: [-0.5, 0, 0] });
    for (const side of [-1, 1]) s.add(f.pillow, { color: ROSE, at: [side * 0.1, 0.16, -0.62], scale: [0.12, 0.34, 0.06], turn: [0.35, 0, side * 0.5] });
  }
}

export function penguin(pose: Pose, layer: Layer = 'body') {
  const s = new Sculpt();
  const feet = pose.feet ?? [0, 0];
  const sweep = pose.sweep ?? [0, 0];
  const flippers = pose.flippers ?? [0.28, 0.28];
  const spread = pose.spread ?? 0;
  const draw = () => {
    if (layer === 'body') for (const [i, side] of ([-1, 1] as const).entries()) {
      const step = feet[i]!;
      const seat: Triple = pose.sit ? [side * 0.27, 0.16, 0.5] : [side * (0.2 + spread * 0.2), 0.075 + Math.max(0, step) * 0.12, 0.1 + step * 0.16];
      s.group({ at: seat, turn: [pose.sit ? -1.15 : -Math.max(0, step) * 0.35, side * 0.28, 0] }, () => {
        s.add(f.ball, { color: FOOT, top: 0xffb964, scale: [0.17, 0.08, 0.22] });
        for (const toe of [-1, 0, 1]) s.add(f.ball, { color: FOOT, top: 0xffb964, at: [toe * 0.09, -0.01, 0.16], scale: [0.062, 0.055, 0.075] });
      });
    }
    const squash = pose.squash ?? 1;
    s.group({ at: [0, pose.sit ? 0 : 0.09, 0], turn: [pose.pitch ?? 0, 0, pose.roll ?? 0], scale: [2 - squash, squash, 2 - squash] }, () => {
      s.group({ at: [0, 0.46, 0] }, () => {
        if (layer === 'body') {
          s.add(f.ball, { color: COAT, top: COAT_TOP, scale: [0.58, 0.49, 0.52] });
          s.add(f.ball, { color: PAPER, bare: true, at: [0, -0.02, 0.15], scale: [0.44, 0.42, 0.41] });
          s.add(f.drop, { color: COAT, at: [0, -0.26, -0.5], scale: [0.13, 0.15, 0.08], turn: [-1.9, 0, 0] });
          for (const [i, side] of ([-1, 1] as const).entries()) s.group({ at: [side * 0.47, 0.22, 0], turn: [sweep[i]!, 0, side * flippers[i]!] }, () => {
            s.add(f.ball, { color: COAT, top: COAT_TOP, at: [side * 0.05, -0.23, 0], scale: [0.085, 0.29, 0.16], turn: [0, 0, side * 0.1] });
          });
        }
        if (layer === 'red-scarf') {
          s.add(f.ring, { color: 0xe25d72, top: ROSE, at: [0, 0.31, 0.02], scale: [0.4, 0.39, 0.75], turn: [Math.PI / 2 + 0.1, 0, 0] });
          s.add(f.pillow, { color: 0xe25d72, top: ROSE, at: [0.22, 0.07, 0.51], scale: [0.17, 0.42, 0.09], turn: [-0.15, 0.3, 0.12] });
          s.add(f.box, { color: CREAM, bare: true, at: [0.24, -0.06, 0.555], scale: [0.16, 0.05, 0.06], turn: [-0.05, 0.3, 0.12] });
        }
        if (layer === 'pizza-apron') {
          s.add(f.ball, { color: MINT, top: 0xc4ecdc, at: [0, -0.03, 0.17], scale: [0.47, 0.43, 0.42] });
          s.add(f.hoop, { color: PAPER, at: [0, -0.06, 0], scale: [0.585, 0.525, 0.8], turn: [Math.PI / 2, 0, 0] });
          s.add(f.heart, { color: ROSE, at: [0, 0.02, 0.58], scale: [0.12, 0.12, 0.08] });
          s.add(f.heart, { color: PAPER, at: [0, -0.06, -0.55], scale: [0.14, 0.12, 0.08] });
        }
      });
      s.group({ at: [0, 1.1, 0.02], turn: [pose.nod ?? 0, 0, pose.tilt ?? 0] }, () => headOf(s, layer, pose));
    });
  };
  s.group({ at: [0, pose.lift ?? 0, 0], turn: [0, (pose.yaw ?? 0) + (pose.spin ?? 0), 0] }, () => {
    if (pose.upside) s.group({ at: [0, 1.68, 0], turn: [Math.PI, 0, 0] }, draw);
    else draw();
  });
  return s.build();
}

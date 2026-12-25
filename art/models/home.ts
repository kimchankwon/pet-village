import { forms as f, type Sculpt } from '../kit/sculpt';
import {
  BARK,
  BLUSH,
  CREAM,
  CRYSTAL,
  DEEP,
  GOLD,
  INK,
  LAMP,
  LEAF,
  LEAFTOP,
  LILAC,
  MINT,
  PALE,
  PAPER,
  PEBBLE,
  PLANK,
  ROSE,
  SKY,
  SNOW,
  STONE,
  WATER,
  WOOD,
} from '../kit/palette';

const legs = (
  s: Sculpt,
  dx: number,
  dz: number,
  h: number,
  r: number,
  color: number,
  top: number,
  tilt = 0,
) => {
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as [number, number][]) {
    s.add(f.taper, {
      color,
      top,
      at: [sx * dx, h / 2, sz * dz],
      scale: [r, h, r],
      turn: [sz * tilt, 0, -sx * tilt],
    });
  }
};

const roseBloom = (s: Sculpt, at: [number, number, number], sc: number, color: number, top: number) => {
  s.group({ at, scale: sc }, (g) => {
    g.add(f.ball, { color, top, at: [0, 0, 0], scale: [0.22, 0.18, 0.22] });
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      g.add(f.ball, {
        color,
        top,
        at: [Math.cos(a) * 0.16, 0.03, Math.sin(a) * 0.16],
        scale: [0.16, 0.15, 0.11],
        turn: [0.35 * Math.sin(a), -a, -0.35 * Math.cos(a)],
      });
    }
    g.add(f.ball, { color: top, top: SNOW, at: [0, 0.09, 0.02], scale: [0.1, 0.08, 0.1], bare: true });
  });
};

const fairyLights = (s: Sculpt, pts: [number, number, number][]) => {
  const cols: number[] = [LAMP, ROSE, CRYSTAL, GOLD, LILAC];
  for (let i = 0; i < pts.length; i++) {
    const [x, y, z] = pts[i]!;
    s.add(f.ball, { color: cols[i % cols.length], top: SNOW, glow: 1, at: [x, y, z], scale: 0.055 });
  }
};

const mug = (s: Sculpt, at: [number, number, number], color: number, top: number, turnY = 0) => {
  s.group({ at, turn: [0, turnY, 0] }, (g) => {
    g.add(f.tube, { color, top, at: [0, 0.11, 0], scale: [0.11, 0.22, 0.11] });
    g.add(f.tube, { color: BARK, top: WOOD, at: [0, 0.2, 0], scale: [0.09, 0.03, 0.09], bare: true });
    g.add(f.ball, { color: SNOW, at: [0.02, 0.225, 0.02], scale: [0.035, 0.025, 0.035], bare: true });
    g.add(f.arc, { color, top, at: [0.11, 0.11, 0], scale: [0.075, 0.075, 0.075], turn: [0, 0, -Math.PI / 2] });
  });
};

const smallPlant = (s: Sculpt, at: [number, number, number], sc: number, potColor: number) => {
  s.group({ at, scale: sc }, (g) => {
    g.add(f.taper, { color: potColor, top: BLUSH, at: [0, 0.14, 0], scale: [0.17, 0.28, 0.17], turn: [Math.PI, 0, 0] });
    g.add(f.tube, { color: potColor, top: PAPER, at: [0, 0.27, 0], scale: [0.19, 0.06, 0.19] });
    for (const [x, y, z, rx, rz] of [
      [-0.1, 0.4, 0.06, 0.3, 0.5],
      [0.11, 0.42, 0.04, 0.2, -0.5],
      [0, 0.48, -0.05, -0.3, 0.1],
      [0.02, 0.38, 0.12, 0.6, -0.1],
    ] as [number, number, number, number, number][]) {
      g.add(f.ball, { color: LEAF, top: LEAFTOP, at: [x, y, z], scale: [0.13, 0.06, 0.13], turn: [rx, 0, rz] });
    }
  });
};

const ribbonBow = (s: Sculpt, at: [number, number, number], sc: number, color: number, top: number) => {
  s.group({ at, scale: sc }, (g) => {
    g.add(f.drop, { color, top, at: [-0.14, 0, 0], scale: [0.12, 0.16, 0.09], turn: [0, 0, -1.35] });
    g.add(f.drop, { color, top, at: [0.14, 0, 0], scale: [0.12, 0.16, 0.09], turn: [0, 0, 1.35] });
    g.add(f.ball, { color: top, top: SNOW, at: [0, 0, 0.03], scale: 0.08 });
  });
};

export const HOME: Record<string, (s: Sculpt) => void> = {
  'item-plant': (s) => {
    s.add(f.taper, { color: ROSE, top: BLUSH, at: [0, 0.34, 0], scale: [0.46, 0.68, 0.46], turn: [Math.PI, 0, 0] });
    s.add(f.tube, { color: ROSE, top: PAPER, at: [0, 0.67, 0], scale: [0.51, 0.13, 0.51] });
    s.add(f.tube, { color: BARK, top: WOOD, at: [0, 0.72, 0], scale: [0.43, 0.05, 0.43], bare: true });
    s.add(f.gem, { color: CREAM, top: SNOW, at: [0, 0.36, 0.41], scale: [0.15, 0.2, 0.04], bare: true });
    s.add(f.gem, { color: CRYSTAL, top: SNOW, at: [0, 0.36, 0.43], scale: [0.09, 0.13, 0.03], bare: true });
    for (const [x, y, z, h, rx, rz, lx, ly, lz, ls] of [
      [-0.14, 0.9, 0.05, 0.46, 0.15, 0.38, -0.32, 1.12, 0.14, 0.26],
      [0.16, 0.94, 0.04, 0.5, 0.1, -0.36, 0.34, 1.18, 0.12, 0.28],
      [0, 1.04, -0.06, 0.62, -0.18, 0.05, -0.02, 1.36, -0.16, 0.29],
      [-0.22, 0.84, 0.18, 0.36, 0.42, 0.55, -0.42, 0.96, 0.32, 0.22],
      [0.2, 0.84, 0.18, 0.38, 0.45, -0.48, 0.38, 0.96, 0.34, 0.23],
      [0.02, 0.92, 0.16, 0.42, 0.52, -0.08, 0.04, 1.08, 0.36, 0.25],
      [-0.08, 0.98, -0.14, 0.52, -0.35, 0.26, -0.22, 1.24, -0.28, 0.24],
    ] as [number, number, number, number, number, number, number, number, number, number][]) {
      s.add(f.stick, { color: LEAF, top: LEAFTOP, at: [x, y, z], scale: [0.035, h, 0.035], turn: [rx, 0, rz] });
      s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [lx, ly, lz], scale: [ls, ls * 0.34, ls], turn: [rx * 1.4, 0, rz * 1.2] });
      s.add(f.ball, { color: LEAFTOP, top: SNOW, at: [lx, ly + 0.05, lz + 0.04], scale: [ls * 0.45, ls * 0.14, ls * 0.45], turn: [rx * 1.4, 0, rz * 1.2], bare: true });
    }
    s.add(f.ball, { color: BLUSH, top: SNOW, at: [0.18, 1.26, 0.16], scale: 0.08 });
  },

  'item-chair': (s) => {
    legs(s, 0.36, 0.34, 0.54, 0.065, WOOD, PLANK, 0.1);
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as [number, number][]) {
      s.add(f.ball, { color: GOLD, top: LAMP, at: [sx * 0.39, 0.055, sz * 0.37], scale: [0.068, 0.055, 0.068] });
    }
    s.add(f.pillow, { color: PLANK, top: CREAM, at: [0, 0.54, 0], scale: [0.92, 0.14, 0.88] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.67, 0.02], scale: [0.88, 0.24, 0.84] });
    s.add(f.pillow, { color: BLUSH, top: PAPER, at: [0, 0.78, 0.02], scale: [0.68, 0.06, 0.64], bare: true });
    for (const sx of [-0.26, 0.26] as number[]) {
      s.add(f.stick, { color: WOOD, top: PLANK, at: [sx, 0.92, -0.34], scale: [0.055, 0.5, 0.055], turn: [-0.12, 0, 0] });
    }
    s.add(f.heart, { color: ROSE, top: BLUSH, at: [0, 1.24, -0.36], scale: [0.44, 0.44, 0.32], turn: [-0.08, 0, 0] });
    s.add(f.heart, { color: CREAM, top: SNOW, at: [0, 1.24, -0.26], scale: [0.24, 0.24, 0.14], turn: [-0.08, 0, 0], bare: true });
    s.add(f.gem, { color: CRYSTAL, top: SNOW, at: [0, 1.24, -0.22], scale: [0.08, 0.11, 0.04], bare: true });
    ribbonBow(s, [0, 0.94, -0.28], 0.55, SKY, PALE);
  },

  'item-table': (s) => {
    s.add(f.tube, { color: WOOD, top: PLANK, at: [0, 0.08, 0], scale: [0.46, 0.16, 0.46] });
    s.add(f.taper, { color: WOOD, top: PLANK, at: [0, 0.48, 0], scale: [0.2, 0.72, 0.2] });
    s.add(f.ball, { color: PLANK, top: CREAM, at: [0, 0.44, 0], scale: [0.22, 0.15, 0.22] });
    s.add(f.tube, { color: WOOD, top: PLANK, at: [0, 0.86, 0], scale: [0.84, 0.12, 0.84] });
    s.add(f.tube, { color: CREAM, top: SNOW, at: [0, 0.92, 0], scale: [0.76, 0.06, 0.76] });
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      s.add(f.ball, {
        color: i % 2 === 0 ? CREAM : BLUSH,
        top: SNOW,
        at: [Math.cos(a) * 0.74, 0.83, Math.sin(a) * 0.74],
        scale: [0.18, 0.14, 0.18],
      });
    }
    s.add(f.drop, { color: PALE, top: SNOW, at: [0.04, 1.15, -0.02], scale: [0.17, 0.22, 0.17] });
    s.add(f.tube, { color: SKY, top: PALE, at: [0.04, 1.36, -0.02], scale: [0.09, 0.08, 0.09] });
    s.add(f.stick, { color: LEAF, top: LEAFTOP, at: [0.01, 1.46, -0.02], scale: [0.025, 0.22, 0.025], turn: [0.08, 0, 0.18] });
    s.add(f.stick, { color: LEAF, top: LEAFTOP, at: [0.08, 1.46, 0.02], scale: [0.025, 0.2, 0.025], turn: [0.12, 0, -0.22] });
    roseBloom(s, [-0.03, 1.56, 0.01], 0.55, ROSE, BLUSH);
    roseBloom(s, [0.12, 1.54, 0.04], 0.48, LILAC, PAPER);
    s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [0.17, 1.43, 0.06], scale: [0.11, 0.04, 0.07], turn: [0.3, 0, -0.4] });
  },

  'item-rug': (s) => {
    s.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 0.026, 0], scale: [1.18, 0.052, 0.84] });
    s.add(f.tube, { color: BLUSH, top: PAPER, at: [0, 0.055, 0], scale: [0.98, 0.014, 0.68], bare: true });
    s.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 0.062, 0], scale: [0.88, 0.012, 0.6], bare: true });
    s.add(f.box, { color: CREAM, top: SNOW, at: [0, 0.068, 0], scale: [0.46, 0.012, 0.46], turn: [0, Math.PI / 4, 0], bare: true });
    s.add(f.box, { color: CRYSTAL, top: SNOW, at: [0, 0.072, 0], scale: [0.22, 0.01, 0.22], turn: [0, Math.PI / 4, 0], bare: true });
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      s.add(f.ball, {
        color: i % 2 === 0 ? BLUSH : CREAM,
        top: SNOW,
        at: [Math.cos(a) * 1.18, 0.028, Math.sin(a) * 0.84],
        scale: [0.09, 0.028, 0.09],
      });
    }
  },

  'item-lamp': (s) => {
    s.add(f.tube, { color: GOLD, top: LAMP, at: [0, 0.06, 0], scale: [0.42, 0.12, 0.42] });
    s.add(f.dome, { color: ROSE, top: BLUSH, at: [0, 0.12, 0], scale: [0.32, 0.14, 0.32] });
    s.add(f.stick, { color: GOLD, top: CREAM, at: [0, 0.82, 0], scale: [0.055, 1.32, 0.055] });
    s.add(f.ball, { color: CRYSTAL, top: SNOW, at: [0, 0.72, 0], scale: [0.11, 0.14, 0.11] });
    s.add(f.ball, { color: GOLD, top: LAMP, at: [0, 1.32, 0], scale: [0.1, 0.08, 0.1] });
    s.add(f.taper, { color: LAMP, top: SNOW, glow: 1, at: [0, 1.66, 0], scale: [0.56, 0.56, 0.56] });
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      s.add(f.ball, {
        color: i % 2 === 0 ? ROSE : BLUSH,
        top: LAMP,
        glow: 0.8,
        at: [Math.cos(a) * 0.52, 1.38, Math.sin(a) * 0.52],
        scale: [0.13, 0.1, 0.13],
      });
    }
    s.add(f.ring, { color: GOLD, top: LAMP, at: [0, 1.94, 0], scale: [0.35, 0.35, 0.35], turn: [Math.PI / 2, 0, 0] });
    s.add(f.crystal, { color: CRYSTAL, top: SNOW, glow: 0.6, at: [0, 2.08, 0], scale: 0.16, turn: [Math.PI, 0, 0] });
    s.add(f.stick, { color: GOLD, at: [0.22, 1.24, 0.12], scale: [0.018, 0.24, 0.018] });
    s.add(f.heart, { color: ROSE, top: BLUSH, at: [0.22, 1.1, 0.12], scale: 0.08 });
  },

  'item-bed': (s) => {
    legs(s, 0.78, 0.92, 0.28, 0.09, WOOD, PLANK);
    s.add(f.box, { color: PLANK, top: CREAM, at: [0, 0.36, 0], scale: [1.74, 0.26, 2.06] });
    s.add(f.pillow, { color: PAPER, top: SNOW, at: [0, 0.58, 0], scale: [1.62, 0.28, 1.94] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.66, 0.34], scale: [1.72, 0.32, 1.32] });
    s.add(f.pillow, { color: PALE, top: SNOW, at: [0, 0.78, -0.22], scale: [1.74, 0.18, 0.34], turn: [0.18, 0, 0] });
    s.add(f.pillow, { color: SKY, top: PALE, at: [-0.38, 0.82, -0.62], scale: [0.64, 0.24, 0.44], turn: [0.28, 0.08, 0.06] });
    s.add(f.pillow, { color: LILAC, top: PAPER, at: [0.38, 0.82, -0.62], scale: [0.64, 0.24, 0.44], turn: [0.28, -0.08, -0.06] });
    s.add(f.heart, { color: GOLD, top: LAMP, at: [0, 0.86, 0.35], scale: [0.18, 0.18, 0.08], turn: [-Math.PI / 2, 0, 0], bare: true });
    for (const [x, y, r] of [
      [-0.64, 1.04, 0.32],
      [-0.28, 1.24, 0.38],
      [0.14, 1.3, 0.4],
      [0.54, 1.18, 0.35],
      [0.72, 0.96, 0.28],
    ] as [number, number, number][]) {
      s.add(f.ball, { color: PALE, top: SNOW, at: [x, y, -0.98], scale: [r, r * 0.92, 0.18] });
    }
    s.add(f.box, { color: PALE, top: SNOW, at: [0, 0.84, -0.98], scale: [1.56, 0.56, 0.24] });
    s.add(f.box, { color: CREAM, top: SNOW, at: [0, 0.52, 1.02], scale: [1.72, 0.42, 0.14] });
    s.add(f.star, { color: GOLD, top: LAMP, at: [0, 0.54, 1.1], scale: [0.14, 0.14, 0.06], bare: true });
  },

  'item-bookshelf': (s) => {
    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 0.1, 0], scale: [1.5, 0.2, 0.62] });
    s.add(f.box, { color: PLANK, top: CREAM, at: [-0.69, 1.02, 0], scale: [0.14, 1.76, 0.56] });
    s.add(f.box, { color: PLANK, top: CREAM, at: [0.69, 1.02, 0], scale: [0.14, 1.76, 0.56] });
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 1.02, -0.24], scale: [1.34, 1.72, 0.08] });
    for (const y of [0.62, 1.18, 1.74] as number[]) {
      s.add(f.box, { color: PLANK, top: CREAM, at: [0, y, 0], scale: [1.34, 0.1, 0.54] });
    }
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 1.9, 0], scale: [1.58, 0.18, 0.64] });
    for (const [x, w, h, col, tilt] of [
      [-0.48, 0.12, 0.36, ROSE, 0],
      [-0.35, 0.11, 0.32, SKY, 0],
      [-0.22, 0.13, 0.38, LILAC, 0],
      [-0.08, 0.11, 0.34, MINT, 0.08],
      [0.12, 0.12, 0.35, GOLD, -0.18],
      [0.34, 0.13, 0.37, BLUSH, 0],
      [0.48, 0.12, 0.33, PALE, 0],
    ] as [number, number, number, number, number][]) {
      s.add(f.box, { color: col, top: PAPER, at: [x, 0.2 + h / 2, 0.04], scale: [w, h, 0.34], turn: [0, 0, tilt] });
    }
    for (const [x, w, h, col] of [
      [-0.48, 0.12, 0.38, SKY],
      [-0.35, 0.12, 0.34, ROSE],
      [-0.22, 0.12, 0.36, CREAM],
    ] as [number, number, number, number][]) {
      s.add(f.box, { color: col, top: SNOW, at: [x, 0.67 + h / 2, 0.04], scale: [w, h, 0.34] });
    }
    s.add(f.tube, { color: GOLD, top: LAMP, at: [0.32, 0.72, 0.06], scale: [0.14, 0.08, 0.14] });
    s.add(f.arc, { color: GOLD, top: LAMP, at: [0.32, 0.94, 0.06], scale: [0.19, 0.19, 0.19], turn: [0, 0, -Math.PI / 2 - 0.3] });
    s.add(f.ball, { color: SKY, top: CRYSTAL, at: [0.32, 0.94, 0.06], scale: 0.15 });
    s.add(f.ball, { color: MINT, top: LEAFTOP, at: [0.37, 0.98, 0.17], scale: [0.08, 0.06, 0.04], bare: true });
    s.add(f.ball, { color: MINT, top: LEAFTOP, at: [0.24, 0.9, 0.17], scale: [0.06, 0.07, 0.04], bare: true });
    s.add(f.box, { color: LILAC, top: PAPER, at: [-0.36, 1.32, 0.04], scale: [0.38, 0.16, 0.32] });
    s.add(f.box, { color: ROSE, top: BLUSH, at: [-0.34, 1.46, 0.04], scale: [0.32, 0.12, 0.28], turn: [0, 0.14, 0] });
    s.add(f.tube, { color: GOLD, top: LAMP, at: [0.22, 1.27, 0.06], scale: [0.13, 0.08, 0.13] });
    s.add(f.crystal, { color: CRYSTAL, top: SNOW, glow: 0.65, at: [0.22, 1.48, 0.06], scale: 0.19, turn: [Math.PI, 0, 0] });
    s.add(f.crystal, { color: ROSE, top: BLUSH, glow: 0.4, at: [0.42, 1.38, 0.08], scale: 0.11, turn: [Math.PI, 0, -0.3] });
  },

  'item-tv': (s) => {
    legs(s, 0.68, 0.26, 0.24, 0.065, WOOD, PLANK, 0.12);
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 0.42, 0], scale: [1.62, 0.38, 0.68] });
    s.add(f.box, { color: BLUSH, top: PAPER, at: [-0.46, 0.42, 0.33], scale: [0.56, 0.24, 0.06], bare: true });
    s.add(f.box, { color: PALE, top: SNOW, at: [0.46, 0.42, 0.33], scale: [0.56, 0.24, 0.06], bare: true });
    s.add(f.ball, { color: GOLD, at: [-0.46, 0.42, 0.38], scale: 0.045 });
    s.add(f.ball, { color: GOLD, at: [0.46, 0.42, 0.38], scale: 0.045 });
    s.add(f.tube, { color: STONE, top: PEBBLE, at: [0, 0.66, 0], scale: [0.24, 0.1, 0.18] });
    s.add(f.pillow, { color: SKY, top: PALE, at: [0, 1.12, 0], scale: [1.34, 0.88, 0.5] });
    s.add(f.pillow, { color: CRYSTAL, top: SNOW, glow: 1, at: [-0.08, 1.13, 0.23], scale: [0.92, 0.64, 0.08] });
    s.add(f.star, { color: LAMP, top: SNOW, glow: 1, at: [-0.08, 1.14, 0.28], scale: [0.16, 0.16, 0.04], bare: true });
    s.add(f.ball, { color: ROSE, top: BLUSH, at: [0.5, 1.28, 0.24], scale: 0.065 });
    s.add(f.ball, { color: GOLD, top: LAMP, at: [0.5, 1.12, 0.24], scale: 0.065 });
    s.add(f.box, { color: INK, at: [0.5, 0.94, 0.24], scale: [0.14, 0.14, 0.04], bare: true });
    s.add(f.stick, { color: GOLD, at: [-0.18, 1.66, -0.02], scale: [0.024, 0.32, 0.024], turn: [0, 0, 0.42] });
    s.add(f.stick, { color: GOLD, at: [0.18, 1.66, -0.02], scale: [0.024, 0.32, 0.024], turn: [0, 0, -0.42] });
    s.add(f.ball, { color: ROSE, top: BLUSH, at: [-0.31, 1.8, -0.02], scale: 0.065 });
    s.add(f.ball, { color: ROSE, top: BLUSH, at: [0.31, 1.8, -0.02], scale: 0.065 });
  },

  'item-flower': (s) => {
    s.add(f.tube, { color: PALE, top: SNOW, at: [0, 0.06, 0], scale: [0.36, 0.12, 0.36] });
    s.add(f.drop, { color: SKY, top: PALE, at: [0, 0.56, 0], scale: [0.42, 0.52, 0.42] });
    s.add(f.tube, { color: PALE, top: SNOW, at: [0, 0.96, 0], scale: [0.22, 0.24, 0.22] });
    s.add(f.ring, { color: GOLD, top: LAMP, at: [0, 1.07, 0], scale: [0.24, 0.24, 0.24], turn: [Math.PI / 2, 0, 0] });
    ribbonBow(s, [0, 0.88, 0.24], 0.55, ROSE, BLUSH);
    for (const [x, y, z, h, rx, rz] of [
      [-0.14, 1.24, 0.04, 0.52, 0.14, 0.3],
      [0.16, 1.26, 0.02, 0.54, 0.12, -0.32],
      [0, 1.34, -0.04, 0.64, -0.1, 0.04],
      [-0.06, 1.2, 0.12, 0.44, 0.36, 0.16],
      [0.12, 1.18, 0.12, 0.42, 0.38, -0.22],
    ] as [number, number, number, number, number, number][]) {
      s.add(f.stick, { color: LEAF, top: LEAFTOP, at: [x, y, z], scale: [0.028, h, 0.028], turn: [rx, 0, rz] });
    }
    for (const [x, y, z, rx, rz] of [
      [-0.36, 1.22, 0.1, 0.2, 0.6],
      [0.36, 1.24, 0.1, 0.2, -0.6],
      [-0.24, 1.38, -0.12, -0.3, 0.4],
      [0.26, 1.4, -0.12, -0.3, -0.4],
    ] as [number, number, number, number, number][]) {
      s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [x, y, z], scale: [0.18, 0.06, 0.11], turn: [rx, 0, rz] });
    }
    roseBloom(s, [0, 1.68, -0.04], 0.92, ROSE, BLUSH);
    roseBloom(s, [-0.28, 1.5, 0.1], 0.8, DEEP, ROSE);
    roseBloom(s, [0.3, 1.52, 0.08], 0.82, BLUSH, PAPER);
    roseBloom(s, [-0.14, 1.38, 0.24], 0.72, ROSE, PAPER);
    roseBloom(s, [0.18, 1.36, 0.24], 0.7, DEEP, BLUSH);
  },

  'item-lightstick': (s) => {
    s.add(f.tube, { color: PALE, top: SNOW, at: [0, 0.08, 0], scale: [0.46, 0.16, 0.46] });
    s.add(f.ring, { color: ROSE, top: BLUSH, at: [0, 0.16, 0], scale: [0.42, 0.42, 0.42], turn: [Math.PI / 2, 0, 0] });
    s.add(f.taper, { color: SKY, top: PALE, at: [0, 0.28, 0], scale: [0.22, 0.24, 0.22] });
    s.add(f.taper, { color: PAPER, top: SNOW, at: [0, 0.74, 0], scale: [0.17, 0.86, 0.17], turn: [Math.PI, 0, 0] });
    s.add(f.ball, { color: BLUSH, top: SNOW, at: [0, 0.3, 0], scale: [0.12, 0.1, 0.12] });
    s.add(f.heart, { color: ROSE, top: BLUSH, at: [0, 0.76, 0.15], scale: [0.09, 0.09, 0.05], bare: true });
    s.add(f.ring, { color: ROSE, top: BLUSH, at: [0, 1.14, 0], scale: [0.22, 0.22, 0.22], turn: [Math.PI / 2, 0, 0] });
    s.add(f.ring, { color: SKY, top: PALE, at: [0, 1.24, 0], scale: [0.26, 0.26, 0.26], turn: [Math.PI / 2, 0, 0] });
    s.add(f.dome, { color: PALE, top: SNOW, at: [0, 1.32, 0], scale: [0.3, 0.14, 0.3], turn: [Math.PI, 0, 0] });
    s.add(f.dome, { color: CRYSTAL, top: SNOW, at: [0, 1.66, -0.02], scale: [0.46, 0.46, 0.42], turn: [-Math.PI / 2, 0, 0] });
    s.add(f.crystal, { color: ROSE, top: CRYSTAL, glow: 1, at: [0, 1.68, 0.04], scale: 0.32, turn: [Math.PI, 0.2, 0] });
    s.add(f.gem, { color: SNOW, top: CRYSTAL, glow: 1, at: [0, 1.72, 0.1], scale: [0.14, 0.2, 0.12], bare: true });
    s.add(f.hoop, { color: CRYSTAL, top: SNOW, at: [0, 1.66, 0], scale: [0.48, 0.48, 0.48] });
    s.add(f.hoop, { color: SNOW, top: CRYSTAL, at: [0, 1.66, 0], scale: [0.48, 0.48, 0.48], turn: [0.28, 0.9, 0] });
    s.add(f.hoop, { color: ROSE, top: SKY, at: [0, 1.66, 0], scale: [0.48, 0.48, 0.48], turn: [Math.PI / 2 + 0.18, 0.1, 0] });
    s.add(f.star, { color: GOLD, top: LAMP, glow: 0.8, at: [0, 2.18, 0], scale: [0.11, 0.11, 0.08] });
  },

  'item-sofa': (s) => {
    legs(s, 0.86, 0.34, 0.22, 0.075, WOOD, PLANK, 0.08);
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.34, 0], scale: [2.04, 0.32, 0.96] });
    s.add(f.pillow, { color: BLUSH, top: PAPER, at: [-0.44, 0.56, 0.06], scale: [0.84, 0.28, 0.78] });
    s.add(f.pillow, { color: BLUSH, top: PAPER, at: [0.44, 0.56, 0.06], scale: [0.84, 0.28, 0.78] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [-0.44, 0.98, -0.34], scale: [0.88, 0.76, 0.32], turn: [-0.1, 0, 0] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0.44, 0.98, -0.34], scale: [0.88, 0.76, 0.32], turn: [-0.1, 0, 0] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [-0.94, 0.72, 0.02], scale: [0.32, 0.62, 0.92], turn: [0, 0, 0.08] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0.94, 0.72, 0.02], scale: [0.32, 0.62, 0.92], turn: [0, 0, -0.08] });
    s.add(f.pillow, { color: SKY, top: PALE, at: [-0.58, 0.84, -0.04], scale: [0.38, 0.38, 0.18], turn: [-0.2, 0.25, 0.14] });
    s.add(f.pillow, { color: CREAM, top: SNOW, at: [0.58, 0.84, -0.04], scale: [0.38, 0.38, 0.18], turn: [-0.2, -0.25, -0.14] });
    s.add(f.heart, { color: LILAC, top: PAPER, at: [0, 0.82, -0.06], scale: [0.22, 0.22, 0.18], turn: [-0.16, 0, 0] });
    for (const x of [-0.44, 0.44] as number[]) {
      s.add(f.ball, { color: DEEP, top: ROSE, at: [x, 1.02, -0.18], scale: [0.055, 0.055, 0.04], bare: true });
    }
  },

  'item-piano': (s) => {
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 0.74, -0.24], scale: [1.66, 1.48, 0.54] });
    s.add(f.box, { color: ROSE, top: BLUSH, at: [0, 1.16, -0.01], scale: [1.46, 0.46, 0.08], bare: true });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 1.5, -0.24], scale: [1.74, 0.14, 0.62] });
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 0.74, 0.12], scale: [1.64, 0.18, 0.46] });
    for (const sx of [-0.74, 0.74] as number[]) {
      s.add(f.taper, { color: CREAM, top: PAPER, at: [sx, 0.34, 0.24], scale: [0.08, 0.68, 0.08] });
    }
    s.add(f.box, { color: SNOW, at: [0, 0.85, 0.16], scale: [1.42, 0.08, 0.34] });
    for (const x of [-0.56, -0.44, -0.2, -0.08, 0.04, 0.28, 0.4, 0.52] as number[]) {
      s.add(f.box, { color: INK, at: [x, 0.9, 0.09], scale: [0.06, 0.05, 0.18], bare: true });
    }
    for (const x of [-0.14, 0, 0.14] as number[]) {
      s.add(f.box, { color: GOLD, top: LAMP, at: [x, 0.09, 0.04], scale: [0.06, 0.08, 0.14] });
    }
    s.add(f.box, { color: PAPER, top: SNOW, at: [0, 1.16, 0.06], scale: [0.54, 0.34, 0.04], turn: [-0.24, 0, 0] });
    s.add(f.heart, { color: GOLD, top: LAMP, at: [0, 1.18, 0.09], scale: [0.09, 0.09, 0.03], turn: [-0.24, 0, 0], bare: true });
    s.group({ at: [0, 0, 0.74] }, (g) => {
      legs(g, 0.32, 0.18, 0.48, 0.055, CREAM, PAPER, 0.08);
      g.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.54, 0], scale: [0.8, 0.18, 0.48] });
    });
  },

  'item-guitar': (s) => {
    s.add(f.tube, { color: STONE, top: PEBBLE, at: [0, 0.05, 0.02], scale: [0.38, 0.1, 0.34] });
    s.add(f.stick, { color: STONE, top: PEBBLE, at: [-0.2, 0.24, 0.18], scale: [0.035, 0.36, 0.035], turn: [0.7, 0, 0.25] });
    s.add(f.stick, { color: STONE, top: PEBBLE, at: [0.2, 0.24, 0.18], scale: [0.035, 0.36, 0.035], turn: [0.7, 0, -0.25] });
    s.add(f.stick, { color: STONE, top: PEBBLE, at: [0, 0.46, -0.2], scale: [0.04, 0.88, 0.04], turn: [0.18, 0, 0] });
    s.group({ at: [0, 0.16, 0.02], turn: [-0.14, 0, -0.06] }, (g) => {
      g.add(f.tube, { color: PLANK, top: CREAM, at: [0, 0.42, 0], scale: [0.44, 0.24, 0.44], turn: [Math.PI / 2, 0, 0] });
      g.add(f.tube, { color: PLANK, top: CREAM, at: [0, 0.86, 0], scale: [0.32, 0.24, 0.32], turn: [Math.PI / 2, 0, 0] });
      g.add(f.box, { color: PLANK, top: CREAM, at: [0, 0.64, 0], scale: [0.54, 0.3, 0.24] });
      g.add(f.tube, { color: BARK, at: [0, 0.72, 0.12], scale: [0.14, 0.04, 0.14], turn: [Math.PI / 2, 0, 0], bare: true });
      g.add(f.ring, { color: ROSE, top: BLUSH, at: [0, 0.72, 0.13], scale: [0.16, 0.16, 0.16], bare: true });
      g.add(f.box, { color: BARK, at: [0, 0.4, 0.13], scale: [0.28, 0.08, 0.05] });
      g.add(f.box, { color: WOOD, top: BARK, at: [0, 1.4, 0.04], scale: [0.14, 0.86, 0.1] });
      g.add(f.box, { color: ROSE, top: BLUSH, at: [0, 1.88, 0.04], scale: [0.22, 0.26, 0.1] });
      for (const sx of [-0.14, 0.14] as number[]) {
        for (const y of [1.8, 1.88, 1.96] as number[]) {
          g.add(f.ball, { color: GOLD, top: LAMP, at: [sx, y, 0.04], scale: 0.036 });
        }
      }
      g.add(f.star, { color: GOLD, top: LAMP, at: [0, 1.88, 0.1], scale: [0.08, 0.08, 0.04], bare: true });
    });
  },

  'item-jukebox': (s) => {
    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 0.12, 0], scale: [1.18, 0.24, 0.72] });
    s.add(f.box, { color: ROSE, top: BLUSH, at: [0, 0.86, 0], scale: [1.1, 1.32, 0.64] });
    s.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 1.52, 0], scale: [0.55, 0.64, 0.55], turn: [Math.PI / 2, 0, 0] });
    s.add(f.arc, { color: LAMP, top: SNOW, glow: 1, at: [0, 1.52, 0.3], scale: [0.52, 0.52, 0.32] });
    s.add(f.arc, { color: CRYSTAL, top: SNOW, glow: 1, at: [0, 1.52, 0.32], scale: [0.38, 0.38, 0.28] });
    for (const sx of [-0.52, 0.52] as number[]) {
      s.add(f.stick, { color: LAMP, top: GOLD, glow: 1, at: [sx, 0.88, 0.3], scale: [0.07, 1.24, 0.07] });
    }
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 1.48, 0.3], scale: [0.62, 0.38, 0.08] });
    s.add(f.tube, { color: INK, at: [-0.08, 1.5, 0.35], scale: [0.15, 0.04, 0.15], turn: [Math.PI / 2, 0, 0], bare: true });
    s.add(f.tube, { color: ROSE, at: [-0.08, 1.5, 0.37], scale: [0.05, 0.04, 0.05], turn: [Math.PI / 2, 0, 0], bare: true });
    s.add(f.box, { color: GOLD, top: LAMP, at: [0, 1.12, 0.33], scale: [0.82, 0.12, 0.08] });
    for (let i = 0; i < 5; i++) {
      s.add(f.box, {
        color: i % 2 === 0 ? SKY : ROSE,
        top: SNOW,
        glow: 0.7,
        at: [-0.28 + i * 0.14, 1.12, 0.37],
        scale: [0.08, 0.06, 0.04],
        bare: true,
      });
    }
    s.add(f.box, { color: PALE, top: SNOW, at: [0, 0.58, 0.31], scale: [0.74, 0.64, 0.08] });
    for (const x of [-0.22, 0, 0.22] as number[]) {
      s.add(f.box, { color: GOLD, top: LAMP, at: [x, 0.58, 0.36], scale: [0.06, 0.54, 0.04], bare: true });
    }
    s.add(f.gem, { color: CRYSTAL, top: SNOW, glow: 0.9, at: [0, 2.04, 0.28], scale: [0.12, 0.16, 0.08] });
  },

  'item-fishtank': (s) => {
    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 0.36, 0], scale: [1.56, 0.72, 0.76] });
    s.add(f.box, { color: CREAM, top: PAPER, at: [-0.36, 0.36, 0.37], scale: [0.62, 0.52, 0.06], bare: true });
    s.add(f.box, { color: CREAM, top: PAPER, at: [0.36, 0.36, 0.37], scale: [0.62, 0.52, 0.06], bare: true });
    s.add(f.ball, { color: GOLD, at: [-0.14, 0.36, 0.42], scale: 0.045 });
    s.add(f.ball, { color: GOLD, at: [0.14, 0.36, 0.42], scale: 0.045 });
    s.add(f.box, { color: WATER, top: CRYSTAL, glow: 0.35, at: [0, 1.18, -0.28], scale: [1.44, 0.86, 0.08] });
    s.add(f.box, { color: CREAM, top: LAMP, at: [0, 0.78, 0], scale: [1.42, 0.1, 0.64] });
    for (const sx of [-0.71, 0.71] as number[]) {
      s.add(f.box, { color: PALE, top: SNOW, at: [sx, 1.18, 0.31], scale: [0.08, 0.9, 0.08] });
      s.add(f.box, { color: PALE, top: SNOW, at: [sx, 1.18, -0.31], scale: [0.08, 0.9, 0.08] });
      s.add(f.box, { color: WATER, top: CRYSTAL, at: [sx, 1.18, 0], scale: [0.05, 0.84, 0.56], bare: true });
    }
    s.add(f.box, { color: SKY, top: PALE, at: [0, 1.65, 0], scale: [1.54, 0.12, 0.74] });
    s.add(f.box, { color: LAMP, top: SNOW, glow: 1, at: [0, 1.57, 0.06], scale: [1.1, 0.05, 0.12] });
    s.add(f.box, { color: LILAC, top: PAPER, at: [0.36, 0.98, -0.02], scale: [0.28, 0.34, 0.24] });
    s.add(f.tube, { color: LILAC, top: PAPER, at: [0.2, 1.04, 0.04], scale: [0.09, 0.42, 0.09] });
    s.add(f.cone, { color: ROSE, top: BLUSH, at: [0.2, 1.32, 0.04], scale: [0.12, 0.2, 0.12] });
    s.add(f.cone, { color: ROSE, top: BLUSH, at: [0.46, 1.24, -0.02], scale: [0.11, 0.18, 0.11] });
    for (const [x, h] of [
      [-0.52, 0.46],
      [-0.38, 0.36],
      [-0.24, 0.42],
    ] as [number, number][]) {
      s.add(f.drop, { color: LEAF, top: MINT, at: [x, 0.84 + h / 2, -0.04], scale: [0.08, h * 0.5, 0.08] });
    }
    s.group({ at: [-0.22, 1.32, 0.08], turn: [0, 0.1, 0.08] }, (g) => {
      g.add(f.ball, { color: ROSE, top: BLUSH, at: [0, 0, 0], scale: [0.16, 0.11, 0.08] });
      g.add(f.cone, { color: BLUSH, top: SNOW, at: [-0.18, 0, 0], scale: [0.09, 0.14, 0.05], turn: [0, 0, -Math.PI / 2] });
      g.add(f.ball, { color: INK, at: [0.09, 0.03, 0.06], scale: 0.025, bare: true });
    });
    s.group({ at: [0.16, 1.4, 0.12], turn: [0, -0.1, -0.06] }, (g) => {
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0, 0], scale: [0.14, 0.1, 0.07] });
      g.add(f.cone, { color: LAMP, top: SNOW, at: [0.16, 0, 0], scale: [0.08, 0.13, 0.05], turn: [0, 0, Math.PI / 2] });
      g.add(f.ball, { color: INK, at: [-0.08, 0.02, 0.05], scale: 0.024, bare: true });
    });
    for (const [x, y] of [
      [-0.02, 1.44],
      [0.04, 1.52],
    ] as [number, number][]) {
      s.add(f.ball, { color: SNOW, glow: 0.5, at: [x, y, 0.14], scale: 0.035, bare: true });
    }
  },

  'item-dresser': (s) => {
    legs(s, 0.58, 0.28, 0.2, 0.07, WOOD, PLANK);
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 0.58, 0], scale: [1.38, 0.84, 0.7] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 1.03, 0.02], scale: [1.46, 0.12, 0.76] });
    for (const [y, col] of [
      [0.34, BLUSH],
      [0.58, PALE],
      [0.82, BLUSH],
    ] as [number, number][]) {
      s.add(f.box, { color: col, top: PAPER, at: [0, y, 0.34], scale: [1.18, 0.2, 0.06], bare: true });
      s.add(f.ball, { color: GOLD, top: LAMP, at: [-0.32, y, 0.4], scale: 0.048 });
      s.add(f.ball, { color: GOLD, top: LAMP, at: [0.32, y, 0.4], scale: 0.048 });
    }
    for (const sx of [-0.46, 0.46] as number[]) {
      s.add(f.stick, { color: CREAM, top: PAPER, at: [sx, 1.38, -0.18], scale: [0.055, 0.64, 0.055] });
    }
    s.add(f.tube, { color: GOLD, top: LAMP, at: [0, 1.54, -0.18], scale: [0.46, 0.1, 0.54], turn: [Math.PI / 2, 0, 0] });
    s.add(f.tube, { color: CRYSTAL, top: SNOW, glow: 0.45, at: [0, 1.54, -0.13], scale: [0.38, 0.04, 0.46], turn: [Math.PI / 2, 0, 0], bare: true });
    s.add(f.box, { color: SNOW, at: [-0.1, 1.66, -0.1], scale: [0.1, 0.26, 0.02], turn: [0, 0, -0.45], bare: true });
    ribbonBow(s, [0, 2.08, -0.14], 0.55, ROSE, BLUSH);
    s.add(f.drop, { color: LILAC, top: PAPER, at: [0.48, 1.18, 0.14], scale: [0.1, 0.12, 0.1] });
    s.add(f.ball, { color: GOLD, at: [0.48, 1.31, 0.14], scale: 0.05 });
  },

  'item-kitchen': (s) => {
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 0.48, 0], scale: [1.74, 0.96, 0.8] });
    s.add(f.box, { color: PLANK, top: CREAM, at: [0, 1.0, 0.02], scale: [1.82, 0.12, 0.86] });
    s.add(f.box, { color: BLUSH, top: PAPER, at: [0, 1.34, -0.36], scale: [1.76, 0.62, 0.1] });
    s.add(f.box, { color: PALE, top: SNOW, at: [-0.36, 0.46, 0.39], scale: [0.76, 0.56, 0.06], bare: true });
    s.add(f.box, { color: INK, at: [-0.36, 0.48, 0.42], scale: [0.54, 0.34, 0.04], bare: true });
    s.add(f.box, { color: GOLD, top: LAMP, at: [-0.36, 0.7, 0.44], scale: [0.5, 0.045, 0.05] });
    for (const x of [-0.62, -0.44, -0.26, -0.08] as number[]) {
      s.add(f.ball, { color: ROSE, top: BLUSH, at: [x, 0.84, 0.42], scale: 0.045 });
    }
    s.add(f.box, { color: MINT, top: PAPER, at: [0.46, 0.46, 0.39], scale: [0.64, 0.72, 0.06], bare: true });
    s.add(f.ball, { color: GOLD, at: [0.24, 0.48, 0.44], scale: 0.048 });
    s.add(f.tube, { color: INK, at: [-0.42, 1.07, 0.02], scale: [0.22, 0.03, 0.22], bare: true });
    s.add(f.tube, { color: INK, at: [0.06, 1.07, 0.04], scale: [0.18, 0.03, 0.18], bare: true });
    s.add(f.tube, { color: ROSE, top: BLUSH, at: [-0.42, 1.24, 0.02], scale: [0.24, 0.3, 0.24] });
    s.add(f.dome, { color: BLUSH, top: PAPER, at: [-0.42, 1.38, 0.02], scale: [0.25, 0.1, 0.25] });
    s.add(f.ball, { color: GOLD, at: [-0.42, 1.5, 0.02], scale: 0.055 });
    for (const sx of [-0.26, 0.26] as number[]) {
      s.add(f.box, { color: GOLD, at: [-0.42 + sx, 1.3, 0.02], scale: [0.09, 0.05, 0.08] });
    }
    s.add(f.ball, { color: SKY, top: PALE, at: [0.06, 1.22, 0.04], scale: [0.2, 0.18, 0.2] });
    s.add(f.arc, { color: GOLD, top: LAMP, at: [0.06, 1.38, 0.04], scale: [0.15, 0.15, 0.15] });
    s.add(f.cone, { color: SKY, top: PALE, at: [0.24, 1.26, 0.06], scale: [0.055, 0.18, 0.055], turn: [0, 0, -0.95] });
    s.add(f.ball, { color: SNOW, at: [0.06, 1.41, 0.04], scale: 0.045 });
    s.add(f.box, { color: PLANK, top: CREAM, at: [0.46, 1.38, -0.26], scale: [0.68, 0.08, 0.2] });
    s.add(f.tube, { color: LILAC, top: PAPER, at: [0.34, 1.52, -0.24], scale: [0.08, 0.18, 0.08] });
    s.add(f.tube, { color: GOLD, top: LAMP, at: [0.58, 1.5, -0.24], scale: [0.07, 0.14, 0.07] });
  },

  'item-teaset': (s) => {
    s.add(f.pillow, { color: PLANK, top: CREAM, at: [0, 0.06, 0], scale: [1.56, 0.12, 0.96] });
    s.add(f.pillow, { color: PAPER, top: SNOW, at: [0, 0.13, 0], scale: [1.34, 0.04, 0.78], bare: true });
    for (const sx of [-0.82, 0.82] as number[]) {
      s.add(f.arc, { color: GOLD, top: LAMP, at: [sx, 0.1, 0], scale: [0.14, 0.14, 0.14], turn: [0, Math.PI / 2, 0] });
    }
    s.group({ at: [-0.22, 0.14, -0.04] }, (g) => {
      g.add(f.ball, { color: ROSE, top: BLUSH, at: [0, 0.24, 0], scale: [0.3, 0.24, 0.28] });
      g.add(f.dome, { color: PAPER, top: SNOW, at: [0, 0.44, 0], scale: [0.18, 0.1, 0.18] });
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0.56, 0], scale: 0.065 });
      g.add(f.cone, { color: ROSE, top: BLUSH, at: [0.3, 0.3, 0], scale: [0.065, 0.28, 0.065], turn: [0, 0, -1.05] });
      g.add(f.arc, { color: GOLD, top: LAMP, at: [-0.28, 0.28, 0], scale: [0.16, 0.16, 0.16], turn: [0, 0, Math.PI / 2] });
      g.add(f.heart, { color: CREAM, top: SNOW, at: [0, 0.24, 0.27], scale: [0.09, 0.09, 0.04], bare: true });
    });
    for (const [x, z, col] of [
      [0.34, 0.16, SKY],
      [0.54, -0.18, LILAC],
    ] as [number, number, number][]) {
      s.add(f.tube, { color: PAPER, top: SNOW, at: [x, 0.15, z], scale: [0.18, 0.04, 0.18] });
      s.add(f.taper, { color: col, top: SNOW, at: [x, 0.27, z], scale: [0.14, 0.2, 0.14], turn: [Math.PI, 0, 0] });
      s.add(f.arc, { color: GOLD, at: [x + 0.13, 0.28, z], scale: [0.06, 0.06, 0.06], turn: [0, 0, -Math.PI / 2] });
    }
    s.add(f.ball, { color: GOLD, top: CREAM, at: [-0.54, 0.2, 0.24], scale: [0.13, 0.07, 0.13] });
    s.add(f.ball, { color: ROSE, top: BLUSH, at: [-0.54, 0.27, 0.24], scale: [0.07, 0.05, 0.07] });
  },

  'item-tent': (s) => {
    s.add(f.tube, { color: CREAM, top: PAPER, at: [0, 0.04, 0.1], scale: [1.06, 0.08, 0.94] });
    s.add(f.roof, { color: BLUSH, top: PAPER, at: [0, 0.06, -0.06], scale: [1.74, 1.48, 1.42] });
    s.add(f.roof, { color: INK, top: LILAC, at: [0, 0.06, 0.6], scale: [0.96, 1.04, 0.12], bare: true });
    s.add(f.box, { color: ROSE, top: BLUSH, at: [-0.56, 0.54, 0.66], scale: [0.36, 0.92, 0.1], turn: [0, 0, -0.34] });
    s.add(f.box, { color: ROSE, top: BLUSH, at: [0.56, 0.54, 0.66], scale: [0.36, 0.92, 0.1], turn: [0, 0, 0.34] });
    for (const [x, rz] of [
      [-0.44, -0.32],
      [0.44, 0.32],
    ] as [number, number][]) {
      s.add(f.stick, { color: WOOD, top: PLANK, at: [x, 0.88, 0.68], scale: [0.045, 1.76, 0.045], turn: [0, 0, rz] });
    }
    s.add(f.pillow, { color: SKY, top: PALE, at: [-0.14, 0.2, 0.24], scale: [0.42, 0.22, 0.36], turn: [0, 0.2, 0] });
    s.add(f.pillow, { color: MINT, top: PAPER, at: [0.22, 0.2, 0.16], scale: [0.38, 0.2, 0.34], turn: [0, -0.25, 0] });
    s.add(f.star, { color: GOLD, top: LAMP, glow: 0.7, at: [0, 1.66, 0.68], scale: [0.16, 0.16, 0.08] });
    fairyLights(s, [
      [-0.78, 0.42, 0.72],
      [-0.58, 0.74, 0.72],
      [-0.36, 1.06, 0.72],
      [-0.14, 1.36, 0.72],
      [0.14, 1.36, 0.72],
      [0.36, 1.06, 0.72],
      [0.58, 0.74, 0.72],
      [0.78, 0.42, 0.72],
    ]);
  },

  'item-trophy': (s) => {
    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 0.16, 0], scale: [0.76, 0.32, 0.64] });
    s.add(f.box, { color: GOLD, top: LAMP, at: [0, 0.16, 0.31], scale: [0.44, 0.16, 0.04], bare: true });
    s.add(f.tube, { color: GOLD, top: LAMP, at: [0, 0.38, 0], scale: [0.32, 0.12, 0.32] });
    s.add(f.taper, { color: GOLD, top: LAMP, at: [0, 0.62, 0], scale: [0.16, 0.4, 0.16] });
    s.add(f.ball, { color: GOLD, top: SNOW, at: [0, 0.64, 0], scale: [0.16, 0.11, 0.16] });
    s.add(f.dome, { color: GOLD, top: LAMP, at: [0, 1.18, 0], scale: [0.42, 0.44, 0.42], turn: [Math.PI, 0, 0] });
    s.add(f.tube, { color: GOLD, top: SNOW, at: [0, 1.24, 0], scale: [0.44, 0.14, 0.44] });
    s.add(f.ring, { color: GOLD, top: LAMP, at: [0, 1.31, 0], scale: [0.44, 0.44, 0.44], turn: [Math.PI / 2, 0, 0] });
    s.add(f.arc, { color: GOLD, top: LAMP, at: [-0.42, 1.08, 0], scale: [0.22, 0.24, 0.22], turn: [0, 0, Math.PI / 2] });
    s.add(f.arc, { color: GOLD, top: LAMP, at: [0.42, 1.08, 0], scale: [0.22, 0.24, 0.22], turn: [0, 0, -Math.PI / 2] });
    s.add(f.star, { color: ROSE, top: BLUSH, at: [0, 1.08, 0.41], scale: [0.14, 0.14, 0.05], bare: true });
    s.add(f.crystal, { color: CRYSTAL, top: SNOW, glow: 0.9, at: [0, 1.62, 0], scale: 0.34, turn: [Math.PI, 0, 0] });
  },

  'item-photowall': (s) => {
    for (const sx of [-0.66, 0.66] as number[]) {
      s.add(f.box, { color: WOOD, top: PLANK, at: [sx, 0.06, 0], scale: [0.14, 0.12, 0.68] });
      s.add(f.stick, { color: WOOD, top: PLANK, at: [sx, 0.84, 0], scale: [0.055, 1.56, 0.055] });
    }
    s.add(f.box, { color: PLANK, top: CREAM, at: [0, 1.08, 0], scale: [1.46, 1.16, 0.14] });
    s.add(f.box, { color: BLUSH, top: PAPER, at: [0, 1.08, 0.06], scale: [1.3, 1.0, 0.06], bare: true });
    for (const [x, y, rz, col] of [
      [-0.38, 1.24, 0.12, SKY],
      [0.02, 1.26, -0.06, ROSE],
      [0.4, 1.22, 0.09, MINT],
      [-0.24, 0.84, -0.1, LILAC],
      [0.24, 0.84, 0.11, GOLD],
    ] as [number, number, number, number][]) {
      s.group({ at: [x, y, 0.11], turn: [0, 0, rz] }, (g) => {
        g.add(f.box, { color: SNOW, at: [0, 0, 0], scale: [0.32, 0.36, 0.03] });
        g.add(f.box, { color: col, top: PAPER, at: [0, 0.03, 0.02], scale: [0.25, 0.22, 0.02], bare: true });
        g.add(f.ball, { color: DEEP, top: ROSE, at: [0, 0.16, 0.03], scale: 0.038 });
      });
    }
    fairyLights(s, [
      [-0.62, 1.58, 0.12],
      [-0.32, 1.5, 0.12],
      [0, 1.46, 0.12],
      [0.32, 1.5, 0.12],
      [0.62, 1.58, 0.12],
    ]);
  },

  'item-discoball': (s) => {
    s.add(f.tube, { color: ROSE, top: BLUSH, at: [-0.14, 0.08, 0], scale: [0.46, 0.16, 0.46] });
    s.add(f.ring, { color: GOLD, top: LAMP, at: [-0.14, 0.16, 0], scale: [0.44, 0.44, 0.44], turn: [Math.PI / 2, 0, 0] });
    s.add(f.stick, { color: GOLD, top: LAMP, at: [-0.4, 0.94, 0], scale: [0.055, 1.62, 0.055], turn: [0, 0, 0.06] });
    s.add(f.arc, { color: GOLD, top: LAMP, at: [0.02, 1.72, 0], scale: [0.48, 0.48, 0.48] });
    s.add(f.stick, { color: PEBBLE, top: SNOW, at: [0.24, 1.62, 0], scale: [0.024, 0.24, 0.024] });
    s.add(f.ball, { color: PALE, top: SNOW, at: [0.24, 1.24, 0], scale: 0.38 });
    for (let row = -1; row <= 1; row++) {
      const y = 1.24 + row * 0.18;
      const rad = row === 0 ? 0.38 : 0.33;
      const count = row === 0 ? 8 : 6;
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * 0.42 + (i * Math.PI * 0.84) / (count - 1);
        const cols: number[] = [CRYSTAL, ROSE, SNOW, SKY, LILAC, LAMP];
        s.add(f.box, {
          color: cols[(i + row + 4) % cols.length],
          top: SNOW,
          glow: (i + row) % 3 === 0 ? 1 : 0.2,
          at: [0.24 + Math.sin(a) * rad, y, Math.cos(a) * rad],
          scale: [0.1, 0.1, 0.04],
          turn: [-row * 0.42, a, 0],
          bare: true,
        });
      }
    }
    s.add(f.star, { color: LAMP, top: SNOW, glow: 1, at: [0.58, 1.56, 0.12], scale: [0.09, 0.09, 0.05] });
    s.add(f.star, { color: CRYSTAL, top: SNOW, glow: 1, at: [-0.08, 1.04, 0.16], scale: [0.08, 0.08, 0.05] });
  },

  'clothes-rack': (s) => {
    for (const sx of [-0.74, 0.74] as number[]) {
      s.add(f.box, { color: WOOD, top: PLANK, at: [sx, 0.06, 0], scale: [0.14, 0.12, 0.72] });
      s.add(f.stick, { color: WOOD, top: PLANK, at: [sx, 0.9, 0], scale: [0.055, 1.68, 0.055] });
      s.add(f.ball, { color: GOLD, top: LAMP, at: [sx, 1.76, 0], scale: 0.08 });
    }
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 0.14, 0], scale: [1.46, 0.08, 0.52] });
    s.add(f.stick, { color: GOLD, top: LAMP, at: [0, 1.62, 0], scale: [0.045, 1.52, 0.045], turn: [0, 0, Math.PI / 2] });
    for (const [x, col, topCol, skirt] of [
      [-0.48, ROSE, BLUSH, true],
      [-0.16, SKY, PALE, false],
      [0.16, MINT, PAPER, true],
      [0.48, LILAC, PAPER, false],
    ] as [number, number, number, boolean][]) {
      s.add(f.arc, { color: GOLD, at: [x, 1.56, 0], scale: [0.06, 0.06, 0.06] });
      s.add(f.pillow, { color: col, top: topCol, at: [x, 1.24, 0.02], scale: [0.24, 0.44, 0.28] });
      if (skirt) {
        s.add(f.taper, { color: col, top: topCol, at: [x, 0.92, 0.02], scale: [0.18, 0.42, 0.16] });
      } else {
        s.add(f.box, { color: col, top: topCol, at: [x, 0.94, 0.02], scale: [0.22, 0.34, 0.24] });
      }
    }
    s.add(f.box, { color: PLANK, top: CREAM, at: [0, 1.84, 0], scale: [1.2, 0.08, 0.4] });
    s.add(f.tube, { color: CREAM, top: PAPER, at: [0.18, 1.92, 0.02], scale: [0.34, 0.06, 0.34] });
    s.add(f.dome, { color: CREAM, top: SNOW, at: [0.18, 1.94, 0.02], scale: [0.2, 0.2, 0.2] });
    s.add(f.ring, { color: ROSE, top: BLUSH, at: [0.18, 1.98, 0.02], scale: [0.21, 0.21, 0.21], turn: [Math.PI / 2, 0, 0] });
    s.add(f.pillow, { color: BLUSH, top: PAPER, at: [-0.36, 0.28, 0.04], scale: [0.34, 0.22, 0.32] });
  },

  bowl: (s) => {
    s.add(f.taper, { color: ROSE, top: BLUSH, at: [0, 0.22, 0], scale: [0.68, 0.44, 0.68] });
    s.add(f.ring, { color: PAPER, top: SNOW, at: [0, 0.44, 0], scale: [0.44, 0.44, 0.44], turn: [Math.PI / 2, 0, 0] });
    s.add(f.tube, { color: BARK, top: WOOD, at: [0, 0.38, 0], scale: [0.4, 0.08, 0.4], bare: true });
    for (const [x, y, z] of [
      [-0.18, 0.45, 0.06],
      [0.16, 0.46, 0.08],
      [0, 0.5, -0.02],
      [-0.08, 0.47, -0.14],
      [0.12, 0.46, -0.12],
      [0.02, 0.46, 0.16],
      [-0.16, 0.44, -0.08],
    ] as [number, number, number][]) {
      s.add(f.pebble, { color: WOOD, top: PLANK, at: [x, y, z], scale: [0.1, 0.07, 0.09] });
    }
    s.add(f.heart, { color: CREAM, top: SNOW, at: [0, 0.2, 0.55], scale: [0.15, 0.15, 0.05], turn: [-0.32, 0, 0], bare: true });
  },

  petbed: (s) => {
    s.add(f.tube, { color: BLUSH, top: PAPER, at: [0, 0.14, 0], scale: [0.84, 0.28, 0.72] });
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const frontDrop = Math.sin(a) > 0.55 ? 0.24 : 0.34;
      s.add(f.ball, {
        color: ROSE,
        top: BLUSH,
        at: [Math.cos(a) * 0.74, frontDrop, Math.sin(a) * 0.62],
        scale: [0.24, frontDrop === 0.24 ? 0.16 : 0.24, 0.24],
      });
    }
    s.add(f.pillow, { color: CREAM, top: SNOW, at: [0, 0.26, 0], scale: [1.14, 0.2, 0.94] });
    s.add(f.heart, { color: SKY, top: PALE, at: [0.24, 0.4, -0.08], scale: [0.18, 0.18, 0.12], turn: [-1.1, -0.2, 0.2] });
    ribbonBow(s, [0, 0.22, 0.76], 0.52, SKY, PALE);
  },

  'shop-counter': (s) => {
    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 0.12, 0], scale: [2.76, 0.24, 0.94] });
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 0.58, 0], scale: [2.68, 0.78, 0.86] });
    for (const x of [-0.94, -0.32, 0.32, 0.94] as number[]) {
      s.add(f.box, { color: BLUSH, top: PAPER, at: [x, 0.58, 0.42], scale: [0.5, 0.56, 0.06], bare: true });
    }
    s.add(f.pillow, { color: PLANK, top: CREAM, at: [0, 1.02, 0.04], scale: [2.84, 0.14, 0.98] });
    s.add(f.heart, { color: ROSE, top: BLUSH, at: [0, 0.58, 0.46], scale: [0.14, 0.14, 0.04], bare: true });
    s.group({ at: [-0.74, 1.08, 0.02] }, (g) => {
      g.add(f.box, { color: ROSE, top: BLUSH, at: [0, 0.14, 0], scale: [0.58, 0.28, 0.46] });
      g.add(f.box, { color: ROSE, top: BLUSH, at: [0, 0.36, -0.06], scale: [0.5, 0.24, 0.3], turn: [-0.28, 0, 0] });
      g.add(f.box, { color: CRYSTAL, top: SNOW, glow: 0.85, at: [0, 0.38, 0.09], scale: [0.36, 0.14, 0.04], turn: [-0.28, 0, 0] });
      g.add(f.box, { color: GOLD, top: LAMP, at: [0, 0.08, 0.23], scale: [0.46, 0.1, 0.04], bare: true });
      for (const [kx, kz] of [
        [-0.14, 0.12],
        [0, 0.12],
        [0.14, 0.12],
        [-0.07, 0.19],
        [0.07, 0.19],
      ] as [number, number][]) {
        g.add(f.ball, { color: PAPER, at: [kx, 0.28, kz], scale: 0.032, bare: true });
      }
    });
    s.group({ at: [0.12, 1.08, 0.04] }, (g) => {
      g.add(f.tube, { color: PALE, top: SNOW, at: [0, 0.22, 0], scale: [0.22, 0.44, 0.22] });
      g.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 0.46, 0], scale: [0.2, 0.1, 0.2] });
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0.54, 0], scale: 0.06 });
      for (const [x, y, z, c] of [
        [-0.08, 0.14, 0.18, ROSE],
        [0.08, 0.16, 0.18, MINT],
        [0, 0.26, 0.19, GOLD],
        [-0.09, 0.32, 0.18, LILAC],
        [0.09, 0.32, 0.18, SKY],
      ] as [number, number, number, number][]) {
        g.add(f.ball, { color: c, top: SNOW, at: [x, y, z], scale: 0.06, bare: true });
      }
    });
    s.group({ at: [0.9, 1.08, 0.04] }, (g) => {
      g.add(f.taper, { color: SKY, top: PALE, at: [0, 0.16, 0], scale: [0.15, 0.32, 0.15], turn: [Math.PI, 0, 0] });
      g.add(f.stick, { color: LEAF, top: LEAFTOP, at: [0, 0.38, 0], scale: [0.025, 0.24, 0.025] });
      g.add(f.ball, { color: LEAF, top: LEAFTOP, at: [-0.1, 0.36, 0.04], scale: [0.1, 0.04, 0.07], turn: [0.2, 0, 0.5] });
      g.add(f.ball, { color: LEAF, top: LEAFTOP, at: [0.1, 0.38, 0.04], scale: [0.1, 0.04, 0.07], turn: [0.2, 0, -0.5] });
      roseBloom(g, [0, 0.52, 0.02], 0.62, ROSE, BLUSH);
    });
  },

  'shop-shelf': (s) => {
    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 0.12, 0], scale: [2.28, 0.24, 0.68] });
    for (const sx of [-1.06, 0, 1.06] as number[]) {
      s.add(f.box, { color: PLANK, top: CREAM, at: [sx, 1.02, 0], scale: [0.14, 1.72, 0.6] });
    }
    for (const y of [0.68, 1.24, 1.82] as number[]) {
      s.add(f.box, { color: CREAM, top: PAPER, at: [0, y, 0], scale: [2.24, 0.12, 0.62] });
    }
    for (let i = 0; i < 6; i++) {
      s.add(f.ball, {
        color: i % 2 === 0 ? ROSE : BLUSH,
        top: SNOW,
        at: [-0.95 + i * 0.38, 1.9, 0.28],
        scale: [0.2, 0.11, 0.1],
      });
    }
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [-0.72, 0.44, 0.04], scale: [0.46, 0.42, 0.38], turn: [0, 0.12, 0.06] });
    s.add(f.pillow, { color: SKY, top: PALE, at: [-0.32, 0.42, 0.06], scale: [0.4, 0.38, 0.34], turn: [0, -0.14, -0.06] });
    s.add(f.box, { color: LILAC, top: PAPER, at: [0.46, 0.42, 0.04], scale: [0.44, 0.36, 0.38] });
    s.add(f.box, { color: GOLD, top: LAMP, at: [0.46, 0.42, 0.24], scale: [0.1, 0.36, 0.02], bare: true });
    s.add(f.box, { color: MINT, top: PAPER, at: [0.84, 0.38, 0.06], scale: [0.28, 0.28, 0.28] });
    for (const [x, col] of [
      [-0.82, ROSE],
      [-0.56, GOLD],
      [-0.3, MINT],
    ] as [number, number][]) {
      s.add(f.tube, { color: col, top: SNOW, at: [x, 0.9, 0.04], scale: [0.11, 0.3, 0.11] });
      s.add(f.tube, { color: PLANK, top: CREAM, at: [x, 1.07, 0.04], scale: [0.09, 0.06, 0.09] });
    }
    smallPlant(s, [0.36, 0.74, 0.06], 0.92, ROSE);
    s.add(f.box, { color: BLUSH, top: PAPER, at: [0.76, 0.9, 0.04], scale: [0.34, 0.3, 0.32] });
    ribbonBow(s, [0.76, 1.08, 0.04], 0.42, ROSE, BLUSH);
    smallPlant(s, [-0.74, 1.3, 0.06], 0.95, SKY);
    s.add(f.heart, { color: ROSE, top: BLUSH, at: [-0.32, 1.5, 0.06], scale: [0.2, 0.2, 0.14] });
    s.add(f.tube, { color: CRYSTAL, top: SNOW, at: [0.36, 1.46, 0.06], scale: [0.12, 0.32, 0.12] });
    s.add(f.tube, { color: LILAC, top: PAPER, at: [0.68, 1.44, 0.06], scale: [0.13, 0.28, 0.13] });
    s.add(f.ball, { color: GOLD, at: [0.36, 1.65, 0.06], scale: 0.05 });
    s.add(f.ball, { color: GOLD, at: [0.68, 1.61, 0.06], scale: 0.05 });
  },

  'cafe-counter': (s) => {
    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 0.12, 0], scale: [2.8, 0.24, 0.96] });
    s.add(f.box, { color: BLUSH, top: PAPER, at: [0, 0.58, 0], scale: [2.72, 0.78, 0.88] });
    for (let i = 0; i < 7; i++) {
      s.add(f.box, { color: i % 2 === 0 ? ROSE : CREAM, top: SNOW, at: [-1.08 + i * 0.36, 0.58, 0.43], scale: [0.28, 0.62, 0.05], bare: true });
    }
    s.add(f.pillow, { color: CREAM, top: SNOW, at: [0, 1.02, 0.04], scale: [2.88, 0.14, 1.0] });
    s.group({ at: [-0.74, 1.08, 0.04] }, (g) => {
      g.add(f.tube, { color: GOLD, top: LAMP, at: [0, 0.06, 0], scale: [0.42, 0.1, 0.42] });
      g.add(f.tube, { color: CREAM, top: SNOW, at: [0, 0.22, 0], scale: [0.28, 0.24, 0.28] });
      g.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 0.34, 0], scale: [0.29, 0.08, 0.29] });
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        g.add(f.ball, { color: DEEP, top: ROSE, at: [Math.cos(a) * 0.16, 0.42, Math.sin(a) * 0.16], scale: 0.055 });
      }
      g.add(f.dome, { color: CRYSTAL, top: SNOW, at: [0, 0.12, -0.02], scale: [0.4, 0.46, 0.36], turn: [-0.25, 0, 0] });
      g.add(f.arc, { color: SNOW, top: CRYSTAL, at: [0, 0.12, 0.18], scale: [0.38, 0.44, 0.38] });
      g.add(f.ball, { color: CRYSTAL, top: SNOW, at: [0, 0.6, 0], scale: 0.065 });
    });
    s.group({ at: [0.26, 1.08, 0] }, (g) => {
      g.add(f.box, { color: SKY, top: PALE, at: [0, 0.34, -0.06], scale: [0.66, 0.68, 0.46] });
      g.add(f.box, { color: PEBBLE, top: SNOW, at: [0, 0.06, 0.18], scale: [0.58, 0.1, 0.28] });
      g.add(f.box, { color: SKY, top: PALE, at: [0, 0.56, 0.14], scale: [0.66, 0.24, 0.36] });
      g.add(f.tube, { color: STONE, at: [-0.14, 0.42, 0.18], scale: [0.08, 0.1, 0.08] });
      g.add(f.tube, { color: STONE, at: [0.14, 0.42, 0.18], scale: [0.08, 0.1, 0.08] });
      g.add(f.tube, { color: LAMP, top: SNOW, glow: 0.7, at: [0, 0.58, 0.32], scale: [0.07, 0.04, 0.07], turn: [Math.PI / 2, 0, 0], bare: true });
      mug(g, [-0.14, 0.11, 0.18], ROSE, BLUSH, 0);
    });
    mug(s, [0.88, 1.08, 0.08], LILAC, PAPER, -0.3);
    mug(s, [1.12, 1.08, 0.16], MINT, PAPER, 0.2);
    mug(s, [1.0, 1.3, 0.12], BLUSH, SNOW, 0);
  },

  'cafe-table': (s) => {
    s.add(f.tube, { color: WOOD, top: PLANK, at: [0, 0.07, 0], scale: [0.4, 0.14, 0.4] });
    s.add(f.taper, { color: WOOD, top: PLANK, at: [0, 0.48, 0], scale: [0.14, 0.74, 0.14] });
    s.add(f.tube, { color: CREAM, top: SNOW, at: [0, 0.88, 0], scale: [0.64, 0.12, 0.64] });
    s.add(f.ring, { color: ROSE, top: BLUSH, at: [0, 0.88, 0], scale: [0.62, 0.62, 0.62], turn: [Math.PI / 2, 0, 0] });
    mug(s, [-0.24, 0.94, 0.08], ROSE, BLUSH, 0.4);
    mug(s, [0.24, 0.94, 0.06], SKY, PALE, -2.6);
    s.add(f.ball, { color: GOLD, top: CREAM, at: [0, 0.98, -0.14], scale: [0.14, 0.07, 0.14] });
    for (const [sx, col, topCol] of [
      [-1.02, ROSE, BLUSH],
      [1.02, SKY, PALE],
    ] as [number, number, number][]) {
      s.group({ at: [sx, 0, 0.04] }, (g) => {
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3 + 0.4;
          g.add(f.taper, {
            color: WOOD,
            top: PLANK,
            at: [Math.cos(a) * 0.18, 0.27, Math.sin(a) * 0.18],
            scale: [0.055, 0.54, 0.055],
            turn: [Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16],
          });
        }
        g.add(f.tube, { color: col, top: topCol, at: [0, 0.58, 0], scale: [0.3, 0.16, 0.3] });
      });
    }
  },

  window: (s) => {
    s.add(f.box, { color: SKY, top: CRYSTAL, glow: 0.95, at: [0, 0.88, -0.06], scale: [1.34, 1.48, 0.06] });
    s.add(f.ball, { color: SNOW, glow: 0.9, at: [-0.24, 1.12, -0.02], scale: [0.22, 0.14, 0.04], bare: true });
    s.add(f.ball, { color: SNOW, glow: 0.9, at: [-0.06, 1.18, -0.02], scale: [0.18, 0.14, 0.04], bare: true });
    s.add(f.star, { color: LAMP, top: SNOW, glow: 1, at: [0.3, 1.24, -0.02], scale: [0.12, 0.12, 0.03], bare: true });
    s.add(f.box, { color: CREAM, top: SNOW, at: [0, 0.08, 0.04], scale: [1.66, 0.16, 0.26] });
    s.add(f.box, { color: CREAM, top: SNOW, at: [0, 1.68, 0], scale: [1.56, 0.14, 0.16] });
    for (const sx of [-0.71, 0.71] as number[]) {
      s.add(f.box, { color: CREAM, top: SNOW, at: [sx, 0.88, 0], scale: [0.14, 1.56, 0.16] });
    }
    s.add(f.box, { color: PAPER, top: SNOW, at: [0, 0.88, 0.02], scale: [0.08, 1.48, 0.1] });
    s.add(f.box, { color: PAPER, top: SNOW, at: [0, 0.88, 0.02], scale: [1.34, 0.08, 0.1] });
    s.add(f.stick, { color: GOLD, top: LAMP, at: [0, 1.78, 0.1], scale: [0.04, 1.84, 0.04], turn: [0, 0, Math.PI / 2] });
    for (const sx of [-0.94, 0.94] as number[]) {
      s.add(f.ball, { color: GOLD, top: LAMP, at: [sx, 1.78, 0.1], scale: 0.08 });
    }
    for (const sx of [-1, 1] as number[]) {
      s.add(f.pillow, { color: ROSE, top: BLUSH, at: [sx * 0.62, 1.24, 0.1], scale: [0.36, 0.92, 0.14], turn: [0, 0, -sx * 0.14] });
      s.add(f.pillow, { color: ROSE, top: BLUSH, at: [sx * 0.7, 0.48, 0.1], scale: [0.32, 0.72, 0.14], turn: [0, 0, sx * 0.12] });
      ribbonBow(s, [sx * 0.6, 0.84, 0.18], 0.46, GOLD, LAMP);
    }
  },

  'wall-art': (s) => {
    s.add(f.box, { color: GOLD, top: LAMP, at: [0, 0.68, 0], scale: [1.52, 1.36, 0.14] });
    s.add(f.box, { color: PALE, top: LILAC, at: [0, 0.68, 0.06], scale: [1.28, 1.12, 0.04], bare: true });
    s.add(f.cone, { color: ROSE, top: BLUSH, at: [-0.14, 0.44, 0.09], scale: [0.52, 0.62, 0.08], bare: true });
    s.add(f.cone, { color: DEEP, top: ROSE, at: [0.24, 0.38, 0.095], scale: [0.42, 0.48, 0.08], bare: true });
    s.add(f.cone, { color: SNOW, at: [-0.14, 0.64, 0.105], scale: [0.18, 0.22, 0.05], bare: true });
    s.add(f.cone, { color: SNOW, at: [0.24, 0.54, 0.11], scale: [0.14, 0.16, 0.05], bare: true });
    s.add(f.ball, { color: BLUSH, top: SNOW, at: [-0.32, 0.92, 0.1], scale: [0.18, 0.09, 0.04], bare: true });
    s.add(f.gem, { color: CRYSTAL, top: SNOW, glow: 0.9, at: [0.32, 0.96, 0.11], scale: [0.15, 0.22, 0.05], bare: true });
    s.add(f.star, { color: LAMP, top: SNOW, glow: 0.9, at: [0.06, 1.04, 0.11], scale: [0.07, 0.07, 0.03], bare: true });
    s.add(f.box, { color: GOLD, top: LAMP, at: [0, 1.32, 0.08], scale: [1.52, 0.1, 0.06] });
    s.add(f.box, { color: GOLD, top: LAMP, at: [0, 0.04, 0.08], scale: [1.52, 0.1, 0.06] });
    s.add(f.box, { color: GOLD, top: LAMP, at: [-0.71, 0.68, 0.08], scale: [0.1, 1.36, 0.06] });
    s.add(f.box, { color: GOLD, top: LAMP, at: [0.71, 0.68, 0.08], scale: [0.1, 1.36, 0.06] });
  },

  'door-mat': (s) => {
    s.add(f.box, { color: CREAM, top: SNOW, at: [0, 0.022, 0], scale: [1.52, 0.044, 0.78] });
    s.add(f.box, { color: ROSE, top: BLUSH, at: [0, 0.046, 0], scale: [1.3, 0.012, 0.58], bare: true });
    s.add(f.heart, { color: CREAM, top: SNOW, at: [0, 0.054, 0], scale: [0.18, 0.18, 0.018], turn: [-Math.PI / 2, 0, 0], bare: true });
    for (const sx of [-0.46, 0.46] as number[]) {
      s.add(f.gem, { color: BLUSH, top: SNOW, at: [sx, 0.054, 0], scale: [0.09, 0.01, 0.13], bare: true });
    }
    for (const sx of [-0.77, 0.77] as number[]) {
      for (const z of [-0.26, 0, 0.26] as number[]) {
        s.add(f.ball, { color: CREAM, top: SNOW, at: [sx, 0.022, z], scale: [0.06, 0.02, 0.06] });
      }
    }
  },
};

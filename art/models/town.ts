import { forms as f, type Sculpt, type Triple } from '../kit/sculpt';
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

const blossom = (s: Sculpt, at: Triple, color: number, size: number, turn: Triple = [0, 0, 0]) =>
  s.group({ at, turn, scale: size }, (g) => {
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      g.add(f.ball, { color, top: PAPER, at: [Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0], scale: [0.46, 0.46, 0.28] });
    }
    g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0, 0.14], scale: [0.34, 0.34, 0.24], bare: true });
  });

const bow = (s: Sculpt, at: Triple, color: number, size: number, turn: Triple = [0, 0, 0]) =>
  s.group({ at, turn, scale: size }, (g) => {
    g.add(f.pillow, { color, top: BLUSH, at: [-0.48, 0.08, 0], scale: [0.76, 0.52, 0.34], turn: [0, 0, 0.28] });
    g.add(f.pillow, { color, top: BLUSH, at: [0.48, 0.08, 0], scale: [0.76, 0.52, 0.34], turn: [0, 0, -0.28] });
    g.add(f.pillow, { color, at: [-0.26, -0.42, -0.02], scale: [0.28, 0.62, 0.2], turn: [0, 0, -0.25] });
    g.add(f.pillow, { color, at: [0.26, -0.42, -0.02], scale: [0.28, 0.62, 0.2], turn: [0, 0, 0.25] });
    g.add(f.ball, { color: DEEP, top: color, at: [0, 0.04, 0.1], scale: [0.28, 0.26, 0.24] });
  });

const glowWindow = (s: Sculpt, at: Triple, w: number, h: number, frame: number) =>
  s.group({ at }, (g) => {
    g.add(f.box, { color: frame, top: PAPER, at: [0, 0, 0], scale: [w + 0.16, h + 0.16, 0.12] });
    g.add(f.box, { color: LAMP, top: PAPER, glow: 0.9, at: [0, 0, 0.04], scale: [w, h, 0.08], bare: true });
    g.add(f.box, { color: frame, at: [0, 0, 0.08], scale: [w + 0.02, 0.07, 0.06], bare: true });
    g.add(f.box, { color: frame, at: [0, 0, 0.08], scale: [0.07, h + 0.02, 0.06], bare: true });
    g.add(f.box, { color: frame, top: PAPER, at: [0, -h * 0.5 - 0.08, 0.08], scale: [w + 0.24, 0.1, 0.18] });
  });

export const TOWN: Record<string, (s: Sculpt) => void> = {
  house: (s) => {
    s.add(f.box, { color: STONE, top: PEBBLE, at: [0, 0.14, 0], scale: [2.72, 0.28, 2.04] });
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 0.94, 0], scale: [2.52, 1.38, 1.84] });
    for (const [x, z] of [[-1.24, 0.9], [1.24, 0.9], [-1.24, -0.9], [1.24, -0.9]] as [number, number][]) {
      s.add(f.box, { color: PLANK, top: CREAM, at: [x, 0.94, z], scale: [0.16, 1.4, 0.16] });
    }
    s.add(f.box, { color: PEBBLE, top: SNOW, at: [0, 0.11, 1.12], scale: [0.88, 0.22, 0.42] });
    s.add(f.box, { color: STONE, top: PEBBLE, at: [0, 0.06, 1.38], scale: [0.98, 0.12, 0.28] });

    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 0.64, 0.93], scale: [0.58, 0.78, 0.1] });
    s.add(f.tube, { color: WOOD, top: PLANK, at: [0, 1.03, 0.93], scale: [0.29, 0.1, 0.29], turn: [Math.PI / 2, 0, 0] });
    s.add(f.arc, { color: PAPER, at: [0, 1.03, 0.95], scale: [0.33, 0.33, 0.26] });
    s.add(f.heart, { color: LAMP, top: PAPER, glow: 0.85, at: [0, 0.95, 0.99], scale: [0.13, 0.13, 0.12] });
    s.add(f.ball, { color: GOLD, top: LAMP, at: [0.18, 0.68, 1.01], scale: 0.065 });

    for (const x of [-0.78, 0.78] as number[]) {
      glowWindow(s, [x, 0.96, 0.94], 0.46, 0.46, ROSE);
      s.add(f.box, { color: WOOD, top: PLANK, at: [x, 0.56, 1.05], scale: [0.56, 0.18, 0.22] });
      for (const [dx, col] of [[-0.16, ROSE], [0, SKY], [0.16, LILAC]] as [number, number][]) {
        s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [x + dx, 0.69, 1.06], scale: [0.11, 0.09, 0.1] });
        s.add(f.ball, { color: col, top: PAPER, at: [x + dx, 0.76, 1.09], scale: 0.075 });
      }
    }

    s.add(f.roof, { color: DEEP, top: ROSE, at: [0, 1.56, 0], scale: [2.36, 1.24, 2.94], turn: [0, Math.PI / 2, 0] });
    for (let row = 0; row < 3; row++) {
      const ry = 1.72 + row * 0.34;
      const rz = 1.05 - row * 0.31;
      for (let i = 0; i < 6; i++) {
        const sx = -1.1 + i * 0.44 + (row % 2 ? 0.12 : -0.1);
        s.add(f.pillow, {
          color: row % 2 ? ROSE : BLUSH,
          top: PAPER,
          at: [sx, ry, rz],
          scale: [0.36, 0.1, 0.24],
          turn: [0.82, 0, 0],
          bare: true,
        });
      }
    }
    s.add(f.pillow, { color: PALE, top: SNOW, at: [0, 2.78, 0], scale: [3.04, 0.2, 0.34] });
    for (const dx of [-1.25, -0.62, 0, 0.62, 1.25] as number[]) {
      s.add(f.pillow, { color: PALE, top: SNOW, at: [dx, 1.58, 1.17], scale: [0.68, 0.2, 0.26] });
    }
    s.add(f.heart, { color: GOLD, top: LAMP, at: [0, 2.66, 0.26], scale: [0.16, 0.16, 0.14] });

    s.add(f.box, { color: STONE, top: PEBBLE, at: [-0.94, 2.58, -0.22], scale: [0.42, 0.78, 0.42] });
    s.add(f.box, { color: PEBBLE, top: SNOW, at: [-0.94, 2.98, -0.22], scale: [0.54, 0.14, 0.54] });
    s.add(f.ball, { color: SNOW, at: [-0.88, 3.14, -0.2], scale: [0.16, 0.12, 0.16] });
  },

  shop: (s) => {
    s.add(f.box, { color: STONE, top: PEBBLE, at: [0, 0.14, 0], scale: [2.66, 0.28, 2.0] });
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 1.0, 0], scale: [2.46, 1.5, 1.82] });
    s.add(f.box, { color: PALE, top: PAPER, at: [0, 1.72, 0.04], scale: [2.62, 0.18, 1.94] });

    s.add(f.box, { color: SKY, top: PALE, at: [-0.42, 0.94, 0.92], scale: [1.34, 0.88, 0.14] });
    s.add(f.box, { color: LAMP, top: PAPER, glow: 0.75, at: [-0.42, 0.94, 0.96], scale: [1.18, 0.72, 0.08], bare: true });
    s.add(f.box, { color: PLANK, at: [-0.42, 0.66, 1.01], scale: [1.14, 0.08, 0.12], bare: true });
    s.add(f.box, { color: ROSE, top: BLUSH, at: [-0.76, 0.82, 1.02], scale: [0.22, 0.22, 0.14], bare: true });
    s.add(f.crystal, { color: CRYSTAL, top: SNOW, glow: 0.45, at: [-0.42, 0.86, 1.02], scale: [0.14, 0.18, 0.14], turn: [Math.PI, 0, 0], bare: true });
    s.add(f.star, { color: GOLD, top: LAMP, at: [-0.08, 0.84, 1.02], scale: [0.13, 0.13, 0.1], bare: true });

    for (let i = 0; i < 6; i++) {
      s.add(f.pillow, {
        color: i % 2 ? PAPER : ROSE,
        top: i % 2 ? SNOW : BLUSH,
        at: [-1.02 + i * 0.24, 1.5, 1.18],
        scale: [0.25, 0.16, 0.64],
        turn: [0.36, 0, 0],
      });
    }

    s.add(f.box, { color: WOOD, top: PLANK, at: [0.68, 0.78, 0.93], scale: [0.58, 1.04, 0.12] });
    s.add(f.box, { color: LAMP, top: PAPER, glow: 0.8, at: [0.68, 0.98, 0.99], scale: [0.36, 0.42, 0.06], bare: true });
    s.add(f.ball, { color: GOLD, top: LAMP, at: [0.48, 0.74, 1.02], scale: 0.06 });
    s.add(f.box, { color: PEBBLE, top: SNOW, at: [0.68, 0.1, 1.16], scale: [0.76, 0.2, 0.36] });

    s.add(f.roof, { color: SKY, top: PALE, at: [0, 1.76, 0], scale: [2.26, 1.18, 2.86], turn: [0, Math.PI / 2, 0] });
    s.add(f.pillow, { color: PALE, top: SNOW, at: [0, 2.94, 0], scale: [2.94, 0.18, 0.32] });
    for (const dx of [-1.1, -0.36, 0.36, 1.1] as number[]) {
      s.add(f.pillow, { color: PALE, top: SNOW, at: [dx, 1.78, 1.12], scale: [0.74, 0.18, 0.22] });
    }
    s.add(f.box, { color: PAPER, top: SNOW, at: [0, 2.26, 0.68], scale: [0.84, 0.52, 0.62] });
    s.add(f.roof, { color: SKY, top: PALE, at: [0, 2.5, 0.68], scale: [0.96, 0.42, 0.72] });
    s.add(f.ball, { color: LAMP, top: PAPER, glow: 0.85, at: [0, 2.28, 1.0], scale: [0.2, 0.2, 0.08] });

    s.add(f.box, { color: ROSE, top: BLUSH, at: [0.94, 2.66, -0.14], scale: [0.44, 0.92, 0.44] });
    for (const [bx, by] of [[-0.08, 2.46], [0.08, 2.74]] as [number, number][]) {
      s.add(f.box, { color: DEEP, at: [0.94 + bx, by, 0.09], scale: [0.16, 0.1, 0.05], bare: true });
    }
    s.add(f.box, { color: PEBBLE, top: SNOW, at: [0.94, 3.14, -0.14], scale: [0.56, 0.14, 0.56] });

    s.add(f.stick, { color: INK, at: [1.34, 1.62, 0.56], scale: [0.045, 0.52, 0.045], turn: [0, 0, Math.PI / 2] });
    s.add(f.stick, { color: GOLD, at: [1.48, 1.44, 0.56], scale: [0.035, 0.3, 0.035] });
    s.add(f.gem, { color: CRYSTAL, top: SNOW, glow: 0.65, at: [1.48, 1.18, 0.56], scale: [0.24, 0.32, 0.16] });
    s.add(f.ring, { color: GOLD, at: [1.48, 1.18, 0.56], scale: [0.28, 0.28, 0.22] });

    s.add(f.box, { color: WOOD, top: PLANK, at: [-1.18, 0.22, 1.18], scale: [0.44, 0.44, 0.44] });
    s.add(f.box, { color: PLANK, top: CREAM, at: [-0.88, 0.17, 1.32], scale: [0.34, 0.34, 0.34], turn: [0, 0.28, 0] });
    s.add(f.taper, { color: ROSE, top: BLUSH, at: [1.18, 0.22, 1.18], scale: [0.2, 0.38, 0.2], turn: [Math.PI, 0, 0] });
    s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [1.18, 0.48, 1.18], scale: [0.22, 0.16, 0.22] });
    blossom(s, [1.18, 0.58, 1.24], GOLD, 0.16);
  },

  cafe: (s) => {
    s.add(f.tube, { color: STONE, top: PEBBLE, at: [0, 0.1, 0], scale: [1.46, 0.2, 1.46] });
    s.add(f.taper, { color: CREAM, top: PAPER, at: [0, 1.0, 0], scale: [1.24, 1.64, 1.24], turn: [Math.PI, 0, 0] });
    s.add(f.ring, { color: BLUSH, top: ROSE, at: [0, 1.78, 0], scale: [1.26, 1.26, 0.6], turn: [Math.PI / 2, 0, 0] });
    s.add(f.arc, { color: CREAM, top: PAPER, at: [1.14, 1.04, -0.05], scale: [0.56, 0.54, 0.68], turn: [0, 0, -Math.PI / 2] });
    s.add(f.ring, { color: ROSE, at: [0, 0.34, 0], scale: [0.96, 0.96, 0.4], turn: [Math.PI / 2, 0, 0], bare: true });

    s.add(f.box, { color: MINT, top: PAPER, at: [-0.4, 0.64, 1.02], scale: [0.58, 0.88, 0.14], turn: [0, -0.28, 0] });
    s.add(f.tube, { color: MINT, top: PAPER, at: [-0.4, 1.08, 1.02], scale: [0.29, 0.14, 0.29], turn: [Math.PI / 2, 0, -0.28] });
    s.add(f.heart, { color: LAMP, top: PAPER, glow: 0.8, at: [-0.42, 0.98, 1.09], scale: [0.12, 0.12, 0.1], turn: [0, -0.28, 0] });
    s.add(f.ball, { color: GOLD, at: [-0.24, 0.66, 1.12], scale: 0.06 });

    s.group({ at: [0.52, 0.96, 0.98], turn: [0, 0.36, 0] }, (g) => {
      g.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 0, 0], scale: [0.42, 0.14, 0.42], turn: [Math.PI / 2, 0, 0] });
      g.add(f.tube, { color: LAMP, top: PAPER, glow: 0.85, at: [0, 0, 0.04], scale: [0.33, 0.08, 0.33], turn: [Math.PI / 2, 0, 0], bare: true });
      g.add(f.box, { color: ROSE, at: [0, 0, 0.09], scale: [0.64, 0.06, 0.05], bare: true });
      g.add(f.box, { color: ROSE, at: [0, 0, 0.09], scale: [0.06, 0.64, 0.05], bare: true });
    });

    s.add(f.dome, { color: PALE, top: SNOW, at: [0, 1.76, 0], scale: [1.34, 0.72, 1.34] });
    s.add(f.ring, { color: CREAM, top: SNOW, at: [0, 1.98, 0], scale: [1.08, 1.08, 1.25], turn: [Math.PI / 2, 0.06, 0] });
    s.add(f.ring, { color: PALE, top: SNOW, at: [0, 2.34, 0], scale: [0.76, 0.76, 1.2], turn: [Math.PI / 2, -0.06, 0] });
    s.add(f.ring, { color: CREAM, top: SNOW, at: [0, 2.66, 0], scale: [0.44, 0.44, 1.1], turn: [Math.PI / 2, 0.08, 0] });
    s.add(f.drop, { color: PALE, top: SNOW, at: [0.04, 2.94, 0], scale: [0.32, 0.36, 0.32], turn: [0, 0, -0.22] });
    s.add(f.ball, { color: DEEP, top: ROSE, at: [0.18, 3.06, 0.24], scale: 0.24 });
    s.add(f.arc, { color: LEAF, at: [0.28, 3.26, 0.24], scale: [0.16, 0.18, 0.16], turn: [0, 0, -0.4] });
    for (const [sx, sy, sz, col] of [[-0.6, 2.1, 0.9, ROSE], [0.55, 2.15, 0.85, MINT], [-0.25, 2.46, 0.72, GOLD], [0.32, 2.52, 0.62, SKY]] as [number, number, number, number][]) {
      s.add(f.pillow, { color: col, at: [sx, sy, sz], scale: [0.16, 0.08, 0.08], turn: [0.3, 0.4, 0.6], bare: true });
    }

    s.group({ at: [-1.18, 1.54, 0.54], turn: [0, 0.3, 0] }, (g) => {
      g.add(f.stick, { color: INK, at: [0.16, 0.12, 0], scale: [0.04, 0.42, 0.04], turn: [0, 0, Math.PI / 2] });
      g.add(f.tube, { color: PAPER, at: [-0.04, -0.18, 0], scale: [0.24, 0.05, 0.24] });
      g.add(f.taper, { color: MINT, top: PAPER, at: [-0.04, -0.04, 0], scale: [0.18, 0.22, 0.18], turn: [Math.PI, 0, 0] });
      g.add(f.arc, { color: MINT, at: [-0.2, -0.04, 0], scale: [0.09, 0.09, 0.12], turn: [0, 0, Math.PI / 2] });
    });

    s.group({ at: [0.68, 0, 1.62] }, (g) => {
      g.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 0.05, 0], scale: [0.24, 0.1, 0.24] });
      g.add(f.stick, { color: WOOD, at: [0, 0.28, 0], scale: [0.07, 0.44, 0.07] });
      g.add(f.tube, { color: PAPER, top: SNOW, at: [0, 0.52, 0], scale: [0.38, 0.09, 0.38] });
      g.add(f.taper, { color: ROSE, top: BLUSH, at: [0.06, 0.65, 0.04], scale: [0.1, 0.15, 0.1], turn: [Math.PI, 0, 0] });
      for (const sx of [-0.52, 0.52] as number[]) {
        g.add(f.taper, { color: WOOD, at: [sx, 0.14, 0.08], scale: [0.12, 0.28, 0.12] });
        g.add(f.pillow, { color: BLUSH, top: SNOW, at: [sx, 0.32, 0.08], scale: [0.32, 0.16, 0.32] });
      }
    });
  },

  fountain: (s) => {
    s.add(f.tube, { color: STONE, top: PEBBLE, at: [0, 0.18, 0], scale: [1.34, 0.36, 1.34] });
    s.add(f.ring, { color: ROSE, top: BLUSH, at: [0, 0.36, 0], scale: [1.28, 1.28, 0.72], turn: [Math.PI / 2, 0, 0] });
    s.add(f.tube, { color: WATER, top: CRYSTAL, at: [0, 0.36, 0], scale: [1.18, 0.08, 1.18], bare: true });
    s.add(f.ring, { color: SNOW, at: [0, 0.4, 0], scale: [0.68, 0.68, 0.22], turn: [Math.PI / 2, 0, 0], bare: true });

    s.add(f.taper, { color: STONE, top: PEBBLE, at: [0, 0.74, 0], scale: [0.42, 0.78, 0.42] });
    s.add(f.tube, { color: STONE, top: PEBBLE, at: [0, 1.14, 0], scale: [0.84, 0.22, 0.84] });
    s.add(f.ring, { color: ROSE, top: BLUSH, at: [0, 1.25, 0], scale: [0.8, 0.8, 0.56], turn: [Math.PI / 2, 0, 0] });
    s.add(f.tube, { color: WATER, top: CRYSTAL, at: [0, 1.25, 0], scale: [0.72, 0.06, 0.72], bare: true });

    s.add(f.taper, { color: PEBBLE, top: SNOW, at: [0, 1.48, 0], scale: [0.28, 0.44, 0.28] });
    s.add(f.crystal, { color: SKY, top: CRYSTAL, glow: 0.45, at: [0, 2.08, 0], scale: [0.42, 0.66, 0.42], turn: [Math.PI, 0, 0] });

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      s.add(f.crystal, {
        color: CRYSTAL,
        top: SNOW,
        glow: 0.35,
        at: [Math.cos(a) * 0.42, 1.56, Math.sin(a) * 0.42],
        scale: [0.16, 0.28, 0.16],
        turn: [Math.PI + Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38],
      });
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      s.group({ at: [0, 0, 0], turn: [0, a, 0] }, (g) => {
        g.add(f.arc, { color: WATER, top: SNOW, at: [0.58, 0.44, 0], scale: [0.46, 0.84, 0.46], bare: true });
        g.add(f.ball, { color: SNOW, at: [0.98, 0.44, 0], scale: [0.14, 0.08, 0.14], bare: true });
      });
    }
  },

  tree: (s) => {
    s.add(f.taper, { color: BARK, top: WOOD, at: [0, 0.22, 0], scale: [0.34, 0.46, 0.32], turn: [0, 0, 0.08] });
    s.add(f.taper, { color: BARK, top: WOOD, at: [-0.04, 0.62, 0], scale: [0.24, 0.48, 0.24], turn: [0, 0, -0.14] });
    for (const [rx, rz] of [[-0.24, 0.16], [0.26, 0.14], [0, -0.22]] as [number, number][]) {
      s.add(f.ball, { color: BARK, top: WOOD, at: [rx, 0.1, rz], scale: [0.18, 0.12, 0.16] });
    }

    for (const [x, y, z, r] of [
      [0, 1.46, 0, 0.66],
      [-0.56, 1.26, 0.16, 0.52],
      [0.58, 1.3, 0.12, 0.52],
      [-0.3, 1.82, 0.08, 0.5],
      [0.34, 1.78, 0.04, 0.48],
      [0.02, 1.32, 0.44, 0.48],
    ] as [number, number, number, number][]) {
      s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [x, y, z], scale: r });
    }

    for (const [x, y, z, r] of [[-0.28, 2.18, 0.12, 0.34], [0.32, 2.14, 0.08, 0.32], [0.02, 2.24, 0.02, 0.3]] as [number, number, number, number][]) {
      s.add(f.dome, { color: PALE, top: SNOW, at: [x, y, z], scale: [r, r * 0.62, r] });
    }

    for (const [x, y, z] of [[-0.64, 1.36, 0.58], [0.58, 1.42, 0.56], [-0.14, 1.74, 0.54], [0.22, 1.18, 0.78], [-0.36, 1.04, 0.64]] as Triple[]) {
      blossom(s, [x, y, z], ROSE, 0.18);
    }
  },

  pine: (s) => {
    s.add(f.dome, { color: PALE, top: SNOW, at: [0, 0, 0], scale: [0.84, 0.24, 0.84] });
    s.add(f.taper, { color: BARK, top: WOOD, at: [0, 0.32, 0], scale: [0.26, 0.54, 0.26] });

    for (const [y, r, h] of [[0.84, 0.92, 0.84], [1.42, 0.72, 0.76], [1.94, 0.5, 0.68]] as [number, number, number][]) {
      s.add(f.cone, { color: LEAF, top: LEAFTOP, at: [0, y, 0], scale: [r, h, r] });
      s.add(f.ring, { color: LEAF, top: LEAFTOP, at: [0, y - h * 0.38, 0], scale: [r * 0.86, r * 0.86, 0.76], turn: [Math.PI / 2, 0, 0] });
      s.add(f.cone, { color: PALE, top: SNOW, at: [0, y + h * 0.14, 0], scale: [r * 0.74, h * 0.68, r * 0.74] });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + y;
        s.add(f.ball, { color: SNOW, at: [Math.cos(a) * r * 0.72, y - h * 0.2, Math.sin(a) * r * 0.72], scale: [0.18, 0.12, 0.18] });
      }
    }

    for (const [x, y, z, col] of [[-0.46, 0.76, 0.56, ROSE], [0.42, 0.82, 0.58, SKY], [0, 1.32, 0.58, BLUSH], [-0.28, 1.72, 0.36, LILAC]] as [number, number, number, number][]) {
      s.add(f.ball, { color: col, top: PAPER, at: [x, y, z], scale: 0.11 });
    }
    s.add(f.star, { color: GOLD, top: LAMP, glow: 0.65, at: [0, 2.46, 0], scale: [0.28, 0.28, 0.26] });
  },

  bush: (s) => {
    for (const [x, y, z, r] of [
      [0, 0.48, 0, 0.52],
      [-0.48, 0.38, 0.08, 0.42],
      [0.48, 0.38, 0.06, 0.42],
      [-0.22, 0.66, -0.06, 0.38],
      [0.24, 0.64, -0.04, 0.36],
      [0, 0.36, 0.34, 0.38],
    ] as [number, number, number, number][]) {
      s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [x, y, z], scale: [r, r * 0.88, r] });
    }
    for (const [x, y, z, col, tz] of [
      [-0.48, 0.5, 0.44, ROSE, 0.24],
      [0.44, 0.52, 0.42, BLUSH, -0.22],
      [0, 0.74, 0.38, ROSE, 0.06],
      [-0.18, 0.34, 0.66, LILAC, -0.16],
      [0.24, 0.32, 0.64, ROSE, 0.18],
    ] as [number, number, number, number, number][]) {
      s.add(f.heart, { color: col, top: PAPER, at: [x, y, z], scale: [0.16, 0.16, 0.14], turn: [0, 0, tz] });
      s.add(f.ball, { color: GOLD, at: [x, y + 0.02, z + 0.06], scale: 0.055, bare: true });
    }
  },

  rock: (s) => {
    s.add(f.pebble, { color: STONE, top: PEBBLE, at: [-0.22, 0.44, 0], scale: [0.64, 0.48, 0.54], turn: [0.1, 0.3, 0.15] });
    s.add(f.pebble, { color: STONE, top: PEBBLE, at: [0.38, 0.3, 0.18], scale: [0.42, 0.32, 0.38], turn: [-0.15, -0.4, -0.1] });
    s.add(f.pebble, { color: PEBBLE, top: SNOW, at: [-0.56, 0.16, 0.34], scale: [0.22, 0.16, 0.2] });

    s.add(f.dome, { color: LEAF, top: LEAFTOP, at: [-0.28, 0.68, 0.06], scale: [0.46, 0.22, 0.4], turn: [0.1, 0, 0.22] });
    s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [-0.54, 0.62, 0.14], scale: [0.18, 0.12, 0.18] });

    s.add(f.crystal, { color: SKY, top: CRYSTAL, glow: 0.4, at: [0.22, 0.88, -0.02], scale: [0.24, 0.46, 0.24], turn: [Math.PI + 0.08, 0.2, -0.32] });
    s.add(f.crystal, { color: CRYSTAL, top: SNOW, glow: 0.35, at: [0.48, 0.66, 0.12], scale: [0.16, 0.3, 0.16], turn: [Math.PI - 0.1, -0.2, -0.58] });
    s.add(f.crystal, { color: SKY, top: CRYSTAL, glow: 0.3, at: [0.02, 0.72, 0.22], scale: [0.13, 0.24, 0.13], turn: [Math.PI + 0.25, 0, -0.14] });
  },

  bench: (s) => {
    for (const [x, z] of [[-0.84, 0.32], [0.84, 0.32], [-0.84, -0.34], [0.84, -0.34]] as [number, number][]) {
      s.add(f.taper, { color: DEEP, top: ROSE, at: [x, 0.24, z], scale: [0.1, 0.48, 0.1] });
    }
    s.add(f.box, { color: ROSE, top: BLUSH, at: [0, 0.46, 0], scale: [1.96, 0.14, 0.84] });
    s.add(f.pillow, { color: BLUSH, top: PAPER, at: [0, 0.62, 0.04], scale: [1.74, 0.24, 0.74] });

    for (const x of [-0.74, 0.74] as number[]) {
      s.add(f.box, { color: DEEP, top: ROSE, at: [x, 0.88, -0.34], scale: [0.14, 0.84, 0.14], turn: [-0.12, 0, 0] });
    }
    s.add(f.box, { color: ROSE, top: BLUSH, at: [0, 1.06, -0.38], scale: [1.88, 0.6, 0.14], turn: [-0.12, 0, 0] });
    s.add(f.pillow, { color: BLUSH, top: PAPER, at: [0, 1.06, -0.3], scale: [1.62, 0.48, 0.18], turn: [-0.12, 0, 0] });
    s.add(f.heart, { color: GOLD, top: LAMP, at: [0, 1.1, -0.2], scale: [0.16, 0.16, 0.12], turn: [-0.12, 0, 0] });

    for (const side of [-1, 1] as number[]) {
      s.add(f.ball, { color: PALE, top: SNOW, at: [side * 0.94, 0.76, 0.02], scale: [0.22, 0.2, 0.26] });
      s.add(f.ball, { color: PALE, top: SNOW, at: [side * 0.96, 0.7, 0.26], scale: [0.18, 0.16, 0.2] });
      s.add(f.ball, { color: PALE, top: SNOW, at: [side * 0.96, 0.72, -0.2], scale: [0.19, 0.18, 0.2] });
    }
  },

  streetlamp: (s) => {
    s.add(f.tube, { color: INK, top: LILAC, at: [0, 0.1, 0], scale: [0.36, 0.2, 0.36] });
    s.add(f.taper, { color: INK, top: LILAC, at: [0, 0.38, 0], scale: [0.26, 0.42, 0.26] });
    s.add(f.taper, { color: INK, top: LILAC, at: [0, 1.38, 0], scale: [0.14, 1.66, 0.14] });
    s.add(f.ring, { color: GOLD, at: [0, 2.16, 0], scale: [0.16, 0.16, 0.4], turn: [Math.PI / 2, 0, 0] });

    bow(s, [0, 1.98, 0.12], ROSE, 0.28);

    s.add(f.ball, { color: LAMP, top: PAPER, glow: 1, at: [0, 2.54, 0], scale: 0.32 });
    s.add(f.ring, { color: GOLD, at: [0, 2.54, 0], scale: [0.42, 0.42, 0.35], turn: [0, 0, Math.PI / 4] });
    s.add(f.ring, { color: GOLD, at: [0, 2.54, 0], scale: [0.42, 0.42, 0.35], turn: [0, Math.PI / 2, Math.PI / 4] });
    s.add(f.ring, { color: INK, at: [0, 2.54, 0], scale: [0.42, 0.42, 0.3], turn: [Math.PI / 2, 0, 0] });
    s.add(f.crystal, { color: CRYSTAL, top: SNOW, glow: 0.5, at: [0, 3.06, 0], scale: [0.14, 0.22, 0.14], turn: [Math.PI, 0, 0] });
  },

  mailbox: (s) => {
    s.add(f.tube, { color: STONE, top: PEBBLE, at: [0, 0.08, 0], scale: [0.38, 0.16, 0.38] });
    s.add(f.taper, { color: CREAM, top: PAPER, at: [0, 0.56, 0], scale: [0.18, 0.86, 0.18] });
    s.add(f.box, { color: PAPER, top: SNOW, at: [0, 0.96, 0.02], scale: [0.76, 0.12, 0.86] });

    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 1.24, 0.02], scale: [0.72, 0.48, 0.84] });
    s.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 1.44, 0.02], scale: [0.36, 0.82, 0.36], turn: [Math.PI / 2, 0, 0] });
    s.add(f.pillow, { color: PAPER, top: SNOW, at: [0, 1.32, 0.44], scale: [0.56, 0.52, 0.1] });
    s.add(f.heart, { color: DEEP, top: ROSE, at: [0, 1.36, 0.5], scale: [0.16, 0.16, 0.1], bare: true });
    s.add(f.ball, { color: GOLD, at: [0, 1.16, 0.51], scale: 0.065 });

    s.add(f.stick, { color: GOLD, at: [0.44, 1.44, 0.04], scale: [0.045, 0.52, 0.045], turn: [0, 0, -0.18] });
    s.add(f.pillow, { color: DEEP, top: ROSE, at: [0.58, 1.66, 0.04], scale: [0.28, 0.22, 0.08], turn: [0, 0, -0.18] });
    s.add(f.ball, { color: GOLD, at: [0.38, 1.24, 0.04], scale: 0.075 });
  },

  barrel: (s) => {
    s.add(f.tube, { color: WOOD, top: PLANK, at: [0, 0.56, 0], scale: [0.52, 1.12, 0.52] });
    s.add(f.ball, { color: WOOD, top: PLANK, at: [0, 0.56, 0], scale: [0.64, 0.62, 0.64] });
    for (const y of [0.22, 0.56, 0.9] as number[]) {
      const r = y === 0.56 ? 0.62 : 0.54;
      s.add(f.ring, { color: SKY, top: PALE, at: [0, y, 0], scale: [r, r, 0.48], turn: [Math.PI / 2, 0, 0] });
    }
    s.add(f.tube, { color: BARK, top: WOOD, at: [0, 1.12, 0], scale: [0.44, 0.06, 0.44], bare: true });

    for (const [x, y, z, col] of [[-0.18, 1.24, 0.12, DEEP], [0.18, 1.24, 0.08, ROSE], [0, 1.26, -0.16, DEEP], [0.02, 1.44, 0.04, ROSE]] as [number, number, number, number][]) {
      s.add(f.ball, { color: col, top: BLUSH, at: [x, y, z], scale: [0.18, 0.17, 0.18] });
      s.add(f.stick, { color: BARK, at: [x, y + 0.18, z], scale: [0.03, 0.12, 0.03], turn: [0.15, 0, 0.2] });
      s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [x + 0.07, y + 0.2, z + 0.02], scale: [0.08, 0.05, 0.05], turn: [0, 0, 0.4] });
    }
  },

  crate: (s) => {
    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 0.44, 0], scale: [1.14, 0.88, 0.94] });
    s.add(f.box, { color: BARK, at: [0, 0.86, 0], scale: [0.96, 0.12, 0.76], bare: true });
    for (const [x, z] of [[-0.54, 0.44], [0.54, 0.44], [-0.54, -0.44], [0.54, -0.44]] as [number, number][]) {
      s.add(f.box, { color: PLANK, top: CREAM, at: [x, 0.46, z], scale: [0.16, 0.92, 0.16] });
    }
    for (const y of [0.22, 0.46, 0.72] as number[]) {
      s.add(f.box, { color: PLANK, top: CREAM, at: [0, y, 0.48], scale: [1.04, 0.16, 0.08] });
    }
    s.add(f.heart, { color: ROSE, at: [0, 0.46, 0.53], scale: [0.14, 0.14, 0.08], bare: true });

    s.group({ at: [-0.24, 1.18, 0.06], turn: [0.1, 0, 0.28] }, (g) => {
      g.add(f.tube, { color: PAPER, top: SNOW, at: [0, -0.18, 0], scale: [0.11, 0.64, 0.11] });
      g.add(f.ring, { color: ROSE, top: BLUSH, at: [0, 0.12, 0], scale: [0.15, 0.15, 0.4], turn: [Math.PI / 2, 0, 0] });
      g.add(f.ball, { color: PALE, top: SNOW, at: [0, 0.42, 0], scale: 0.28 });
      g.add(f.crystal, { color: CRYSTAL, top: SNOW, glow: 0.9, at: [0, 0.44, 0.06], scale: [0.18, 0.26, 0.18], turn: [Math.PI, 0, 0] });
      g.add(f.ring, { color: GOLD, glow: 0.5, at: [0, 0.42, 0], scale: [0.34, 0.34, 0.24], turn: [0.4, 0.2, 0] });
    });

    s.group({ at: [0.28, 1.12, -0.06], turn: [-0.14, 0, -0.34] }, (g) => {
      g.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 0, 0], scale: [0.18, 0.86, 0.18] });
      g.add(f.tube, { color: PAPER, at: [0, 0.42, 0], scale: [0.14, 0.08, 0.14], bare: true });
      g.add(f.ring, { color: GOLD, at: [0, 0.08, 0], scale: [0.2, 0.2, 0.45], turn: [Math.PI / 2, 0, 0] });
    });
    s.add(f.star, { color: GOLD, top: LAMP, at: [0.06, 1.06, 0.22], scale: [0.18, 0.18, 0.14], turn: [0, 0, -0.2] });
  },

  signpost: (s) => {
    s.add(f.pebble, { color: STONE, top: PEBBLE, at: [-0.2, 0.12, 0.12], scale: [0.24, 0.16, 0.22] });
    s.add(f.pebble, { color: PEBBLE, top: SNOW, at: [0.22, 0.1, 0.08], scale: [0.18, 0.14, 0.18] });
    s.add(f.taper, { color: BARK, top: WOOD, at: [0, 0.88, 0], scale: [0.16, 1.72, 0.16], turn: [0, 0, 0.04] });

    s.group({ at: [0.14, 1.38, 0.1], turn: [0, 0, 0.08] }, (g) => {
      g.add(f.box, { color: PLANK, top: CREAM, at: [0, 0, 0], scale: [0.84, 0.34, 0.12] });
      g.add(f.cone, { color: PLANK, top: CREAM, at: [0.54, 0, 0], scale: [0.24, 0.32, 0.12], turn: [0, 0, -Math.PI / 2] });
      g.add(f.box, { color: WOOD, at: [-0.04, 0.04, 0.07], scale: [0.52, 0.06, 0.04], bare: true });
      g.add(f.box, { color: WOOD, at: [-0.1, -0.06, 0.07], scale: [0.38, 0.06, 0.04], bare: true });
    });

    s.group({ at: [-0.16, 0.94, 0.08], turn: [0, 0, -0.09] }, (g) => {
      g.add(f.box, { color: ROSE, top: BLUSH, at: [0, 0, 0], scale: [0.82, 0.32, 0.12] });
      g.add(f.cone, { color: ROSE, top: BLUSH, at: [-0.52, 0, 0], scale: [0.22, 0.3, 0.12], turn: [0, 0, Math.PI / 2] });
      g.add(f.box, { color: PAPER, at: [0.04, 0, 0.07], scale: [0.46, 0.07, 0.04], bare: true });
    });

    s.add(f.tube, { color: GOLD, at: [-0.04, 1.74, 0], scale: [0.16, 0.08, 0.16] });
    s.add(f.crystal, { color: SKY, top: CRYSTAL, glow: 0.45, at: [-0.04, 2.02, 0], scale: [0.18, 0.32, 0.18], turn: [Math.PI, 0, 0] });
  },

  fence: (s) => {
    s.add(f.box, { color: PALE, top: SNOW, at: [0, 0.28, -0.06], scale: [2.1, 0.14, 0.1] });
    s.add(f.box, { color: PALE, top: SNOW, at: [0, 0.68, -0.06], scale: [2.1, 0.14, 0.1] });
    for (let i = 0; i < 5; i++) {
      const x = -0.92 + i * 0.46;
      s.add(f.box, { color: PAPER, top: SNOW, at: [x, 0.44, 0.04], scale: [0.26, 0.88, 0.12] });
      s.add(f.heart, { color: PAPER, top: SNOW, at: [x, 0.98, 0.04], scale: [0.2, 0.2, 0.14] });
      s.add(f.heart, { color: i % 2 ? SKY : ROSE, top: PAPER, at: [x, 0.98, 0.1], scale: [0.1, 0.1, 0.08], bare: true });
    }
  },

  wildflower: (s) => {
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 + 0.3;
      s.add(f.drop, {
        color: LEAF,
        top: LEAFTOP,
        at: [Math.cos(a) * 0.34, 0.14, Math.sin(a) * 0.28],
        scale: [0.22, 0.24, 0.14],
        turn: [Math.sin(a) * 0.8, -a, -Math.cos(a) * 0.8],
      });
    }
    const specs: [number, number, number, number, number, number][] = [
      [0, 0.84, 0.02, ROSE, 0.26, 0],
      [-0.44, 0.68, 0.16, SKY, 0.23, 0.24],
      [0.44, 0.7, 0.14, LILAC, 0.23, -0.22],
      [-0.24, 0.56, 0.36, CREAM, 0.2, 0.16],
      [0.28, 0.54, 0.34, BLUSH, 0.2, -0.18],
    ];
    for (const [x, y, z, col, sz, tilt] of specs) {
      s.add(f.stick, { color: LEAF, top: LEAFTOP, at: [x * 0.55, y * 0.48, z * 0.6], scale: [0.055, y, 0.055], turn: [z * 0.4, 0, tilt] });
      blossom(s, [x, y, z], col, sz, [-0.32, 0, tilt * 0.5]);
    }
  },

  mushroom: (s) => {
    s.add(f.dome, { color: LEAF, top: LEAFTOP, at: [0, 0, 0], scale: [0.84, 0.16, 0.68] });

    s.group({ at: [-0.18, 0.04, 0], turn: [0, 0, 0.12] }, (g) => {
      g.add(f.taper, { color: CREAM, top: PAPER, at: [0, 0.4, 0], scale: [0.28, 0.76, 0.28] });
      g.add(f.dome, { color: DEEP, top: ROSE, at: [0, 0.68, 0], scale: [0.64, 0.58, 0.64] });
      g.add(f.tube, { color: BLUSH, at: [0, 0.68, 0], scale: [0.58, 0.08, 0.58], bare: true });
      for (const [sx, sy, sz, sr] of [[-0.28, 0.94, 0.42, 0.13], [0.24, 0.98, 0.4, 0.12], [0, 1.18, 0.22, 0.14], [0.46, 0.82, 0.18, 0.1], [-0.46, 0.84, 0.14, 0.1]] as [number, number, number, number][]) {
        g.add(f.ball, { color: PAPER, top: SNOW, at: [sx, sy, sz], scale: sr, bare: true });
      }
    });

    s.group({ at: [0.44, 0.04, 0.18], turn: [0, 0, -0.18] }, (g) => {
      g.add(f.taper, { color: CREAM, top: PAPER, at: [0, 0.26, 0], scale: [0.2, 0.5, 0.2] });
      g.add(f.dome, { color: ROSE, top: BLUSH, at: [0, 0.44, 0], scale: [0.42, 0.38, 0.42] });
      for (const [sx, sy, sz] of [[-0.18, 0.64, 0.26], [0.16, 0.62, 0.28], [0, 0.78, 0.12]] as Triple[]) {
        g.add(f.ball, { color: SNOW, at: [sx, sy, sz], scale: 0.085, bare: true });
      }
    });
  },

  stump: (s) => {
    s.add(f.taper, { color: BARK, top: WOOD, at: [0, 0.38, 0], scale: [0.68, 0.76, 0.64] });
    for (const [rx, rz] of [[-0.56, 0.26], [0.54, 0.24], [0.02, 0.54], [-0.34, -0.44]] as [number, number][]) {
      s.add(f.ball, { color: BARK, top: WOOD, at: [rx, 0.16, rz], scale: [0.28, 0.18, 0.24] });
    }
    s.add(f.tube, { color: PLANK, top: CREAM, at: [0, 0.76, 0], scale: [0.42, 0.06, 0.4], bare: true });
    s.add(f.ring, { color: WOOD, at: [0, 0.79, 0], scale: [0.26, 0.24, 0.18], turn: [Math.PI / 2, 0, 0], bare: true });
    s.add(f.ring, { color: WOOD, at: [0, 0.79, 0], scale: [0.12, 0.11, 0.16], turn: [Math.PI / 2, 0, 0], bare: true });

    s.add(f.dome, { color: LEAF, top: LEAFTOP, at: [-0.32, 0.62, 0.22], scale: [0.32, 0.2, 0.28], turn: [0.2, 0, 0.35] });
    s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [-0.52, 0.46, 0.3], scale: [0.18, 0.14, 0.18] });

    s.add(f.stick, { color: LEAF, top: LEAFTOP, at: [0.22, 0.94, 0.08], scale: [0.05, 0.36, 0.05], turn: [0, 0, -0.2] });
    s.add(f.drop, { color: LEAF, top: LEAFTOP, at: [0.1, 1.12, 0.1], scale: [0.14, 0.18, 0.09], turn: [0, 0, 0.85] });
    s.add(f.drop, { color: LEAF, top: LEAFTOP, at: [0.38, 1.1, 0.1], scale: [0.14, 0.18, 0.09], turn: [0, 0, -0.8] });
  },

  noticeboard: (s) => {
    for (const x of [-0.72, 0.72] as number[]) {
      s.add(f.box, { color: STONE, top: PEBBLE, at: [x, 0.1, 0], scale: [0.32, 0.2, 0.34] });
      s.add(f.taper, { color: BARK, top: WOOD, at: [x, 0.84, 0], scale: [0.12, 1.48, 0.12] });
    }
    s.add(f.box, { color: WOOD, top: PLANK, at: [0, 1.06, 0], scale: [1.66, 1.08, 0.18] });
    s.add(f.box, { color: CREAM, top: PAPER, at: [0, 1.06, 0.08], scale: [1.44, 0.88, 0.08], bare: true });

    const cards: [number, number, number, number][] = [
      [-0.4, 1.24, BLUSH, 0.08],
      [0.36, 1.26, PALE, -0.07],
      [-0.34, 0.84, MINT, -0.06],
      [0.38, 0.84, CREAM, 0.09],
    ];
    for (const [cx, cy, col, rz] of cards) {
      s.group({ at: [cx, cy, 0.13], turn: [0, 0, rz] }, (g) => {
        g.add(f.box, { color: col, top: PAPER, at: [0, 0, 0], scale: [0.54, 0.36, 0.05] });
        g.add(f.ball, { color: DEEP, top: GOLD, at: [0, 0.13, 0.04], scale: 0.055 });
        g.add(f.box, { color: STONE, at: [0, -0.02, 0.03], scale: [0.34, 0.045, 0.02], bare: true });
        g.add(f.box, { color: STONE, at: [-0.05, -0.1, 0.03], scale: [0.24, 0.045, 0.02], bare: true });
      });
    }

    s.add(f.roof, { color: DEEP, top: ROSE, at: [0, 1.58, 0], scale: [0.68, 0.44, 1.94], turn: [0, Math.PI / 2, 0] });
    s.add(f.pillow, { color: PALE, top: SNOW, at: [0, 2.02, 0], scale: [2.0, 0.12, 0.2] });
    s.add(f.heart, { color: GOLD, top: LAMP, at: [0, 1.76, 0.3], scale: [0.14, 0.14, 0.1] });
  },

  stage: (s) => {
    s.add(f.pillow, { color: STONE, top: PALE, at: [0, 0.22, 0], scale: [3.86, 0.44, 2.06] });
    s.add(f.pillow, { color: PAPER, top: SNOW, at: [0, 0.42, 0], scale: [3.74, 0.14, 1.94] });
    s.add(f.box, { color: ROSE, top: BLUSH, at: [0, 0.34, 1.02], scale: [3.4, 0.1, 0.08], bare: true });
    s.add(f.box, { color: GOLD, top: LAMP, at: [0, 0.14, 1.02], scale: [3.4, 0.08, 0.08], bare: true });

    for (const [y, z, d] of [[0.08, 1.32, 0.32], [0.22, 1.16, 0.32], [0.36, 1.02, 0.28]] as Triple[]) {
      s.add(f.box, { color: BLUSH, top: PAPER, at: [0, y, z], scale: [1.14, 0.14, d] });
    }

    s.add(f.arc, { color: ROSE, top: BLUSH, at: [0, 0.46, -0.58], scale: [1.54, 1.56, 1.1] });
    s.add(f.arc, { color: SKY, top: PALE, at: [0, 0.46, -0.52], scale: [1.34, 1.36, 0.85] });
    for (const sx of [-1.44, 1.44] as number[]) {
      s.add(f.tube, { color: PAPER, top: SNOW, at: [sx, 0.56, -0.56], scale: [0.28, 0.26, 0.28] });
    }
    s.add(f.crystal, { color: CRYSTAL, top: SNOW, glow: 0.75, at: [0, 2.26, -0.52], scale: [0.3, 0.44, 0.3], turn: [Math.PI, 0, 0] });
    for (const sx of [-0.46, 0.46] as number[]) {
      s.add(f.star, { color: GOLD, top: LAMP, glow: 0.55, at: [sx, 2.02, -0.46], scale: [0.18, 0.18, 0.14], turn: [0, 0, sx > 0 ? -0.25 : 0.25] });
    }
    for (let i = 0; i < 5; i++) {
      const a = 0.42 + i * 0.58;
      s.add(f.ball, { color: LAMP, glow: 1, at: [Math.cos(a) * 1.44, 0.46 + Math.sin(a) * 1.46, -0.38], scale: 0.085 });
    }

    for (const side of [-1, 1] as number[]) {
      const tx = side * 1.72;
      s.add(f.box, { color: INK, top: LILAC, at: [tx, 1.24, 0.22], scale: [0.2, 1.62, 0.2] });
      s.add(f.box, { color: SKY, top: PALE, at: [tx, 2.06, 0.22], scale: [0.68, 0.14, 0.22] });
      for (const [dx, col] of [[-0.22, ROSE], [0, LAMP], [0.22, CRYSTAL]] as [number, number][]) {
        s.add(f.cone, { color: INK, at: [tx + dx, 1.94, 0.32], scale: [0.12, 0.18, 0.12], turn: [0.6, 0, 0] });
        s.add(f.ball, { color: col, top: PAPER, glow: 1, at: [tx + dx, 1.88, 0.4], scale: 0.1 });
      }
      const spx = side * 1.16;
      s.add(f.box, { color: INK, top: LILAC, at: [spx, 0.84, 0.42], scale: [0.48, 0.72, 0.42], turn: [0, -side * 0.26, 0] });
      s.add(f.ring, { color: PALE, at: [spx - side * 0.05, 0.98, 0.64], scale: [0.14, 0.14, 0.25], turn: [0, -side * 0.26, 0], bare: true });
      s.add(f.ring, { color: ROSE, at: [spx - side * 0.05, 0.68, 0.64], scale: [0.16, 0.16, 0.25], turn: [0, -side * 0.26, 0], bare: true });
    }

    s.add(f.tube, { color: INK, at: [0, 0.52, 0.38], scale: [0.22, 0.07, 0.22] });
    s.add(f.stick, { color: STONE, top: SNOW, at: [0, 0.94, 0.38], scale: [0.045, 0.82, 0.045] });
    s.add(f.ball, { color: ROSE, top: PAPER, at: [0, 1.38, 0.42], scale: [0.11, 0.13, 0.11], turn: [0.35, 0, 0] });
  },

  snowdrift: (s) => {
    s.add(f.dome, { color: PALE, top: SNOW, at: [-0.26, 0, 0], scale: [0.76, 0.48, 0.58] });
    s.add(f.dome, { color: PALE, top: SNOW, at: [0.38, 0, 0.06], scale: [0.62, 0.38, 0.52] });
    s.add(f.dome, { color: PALE, top: SNOW, at: [0.06, 0, 0.22], scale: [0.54, 0.3, 0.44] });
    s.add(f.ball, { color: PALE, top: SNOW, at: [-0.74, 0.1, 0.18], scale: [0.26, 0.14, 0.22] });

    s.add(f.star, { color: CRYSTAL, top: SNOW, glow: 1, at: [-0.36, 0.56, 0.18], scale: [0.16, 0.16, 0.12], turn: [0, 0, 0.22] });
    s.add(f.gem, { color: GOLD, top: LAMP, glow: 1, at: [0.46, 0.48, 0.2], scale: [0.12, 0.18, 0.12], turn: [0, 0, -0.18] });
    s.add(f.ball, { color: SNOW, glow: 0.9, at: [0.06, 0.44, 0.34], scale: 0.065 });
  },

  digspot: (s) => {
    s.add(f.dome, { color: BARK, top: WOOD, at: [0, 0, 0], scale: [0.68, 0.38, 0.56] });
    for (const [x, z, r] of [[-0.56, 0.24, 0.14], [0.58, 0.18, 0.16], [-0.24, 0.42, 0.11], [0.32, -0.36, 0.13]] as [number, number, number][]) {
      s.add(f.pebble, { color: BARK, top: WOOD, at: [x, r * 0.65, z], scale: [r, r * 0.75, r] });
    }
    s.add(f.stick, { color: PLANK, top: CREAM, at: [0, 0.38, 0.02], scale: [0.07, 0.76, 0.07], turn: [0.35, 0.4, 1.18] });
    s.add(f.stick, { color: PLANK, top: CREAM, at: [0, 0.42, 0.02], scale: [0.07, 0.76, 0.07], turn: [0.35, -0.4, -1.18] });
    s.add(f.crystal, { color: SKY, top: CRYSTAL, glow: 0.55, at: [0.22, 0.26, 0.34], scale: [0.16, 0.26, 0.16], turn: [Math.PI + 0.3, 0, -0.45] });
  },

  banner: (s) => {
    for (const side of [-1, 1] as number[]) {
      const px = side * 1.48;
      s.add(f.tube, { color: STONE, top: PEBBLE, at: [px, 0.08, 0], scale: [0.2, 0.16, 0.2] });
      s.add(f.taper, { color: WOOD, top: PLANK, at: [px, 0.62, 0], scale: [0.11, 1.14, 0.11] });
      s.add(f.ball, { color: GOLD, top: LAMP, at: [px, 1.24, 0], scale: 0.13 });
      bow(s, [px, 1.06, 0.08], ROSE, 0.2);
    }

    const cols: number[] = [ROSE, SKY, CREAM, MINT, ROSE, SKY, CREAM];
    for (let i = 0; i < 7; i++) {
      const t = (i - 3) / 3;
      const x = t * 1.16;
      const sag = (1 - t * t) * 0.26;
      const y = 1.06 - sag;
      s.add(f.stick, {
        color: GOLD,
        at: [x, y + 0.04, 0],
        scale: [0.04, 0.42, 0.04],
        turn: [0, 0, Math.PI / 2 - t * 0.34],
      });
      s.add(f.cone, {
        color: cols[i]!,
        top: PAPER,
        at: [x, y - 0.16, 0.02],
        scale: [0.17, 0.34, 0.08],
        turn: [0, 0, Math.PI - t * 0.22],
      });
    }
  },
};

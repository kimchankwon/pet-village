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

const ribbon = (
  s: Sculpt,
  at: Triple,
  scale = 1,
  color = ROSE,
  top = BLUSH,
  turn: Triple = [0, 0, 0],
) => {
  s.group({ at, scale, turn }, (g) => {
    g.add(f.ball, { color, top, at: [0, 0, 0.04], scale: [0.1, 0.1, 0.09] });
    for (const dir of [-1, 1] as number[]) {
      g.add(f.pillow, {
        color,
        top,
        at: [dir * 0.2, 0.03, 0],
        scale: [0.28, 0.18, 0.12],
        turn: [0, 0, dir * 0.22],
      });
      g.add(f.pillow, {
        color,
        top,
        at: [dir * 0.12, -0.17, -0.02],
        scale: [0.11, 0.24, 0.07],
        turn: [0, 0, -dir * 0.28],
      });
    }
  });
};

const cloud = (
  s: Sculpt,
  at: Triple,
  scale = 1,
  color = PALE,
  top = SNOW,
) => {
  s.group({ at, scale }, (g) => {
    for (const [x, y, z, r] of [
      [-0.36, 0.18, 0, 0.24],
      [0, 0.26, 0.04, 0.3],
      [0.36, 0.18, 0, 0.24],
      [0, 0.16, -0.12, 0.24],
    ] as [number, number, number, number][]) {
      g.add(f.ball, { color, top, at: [x, y, z], scale: [r, r * 0.85, r * 0.9] });
    }
  });
};

const flower = (
  s: Sculpt,
  at: Triple,
  scale = 1,
  petal = ROSE,
  center = GOLD,
  turn: Triple = [0, 0, 0],
) => {
  s.group({ at, scale, turn }, (g) => {
    g.add(f.ball, { color: center, top: LAMP, at: [0, 0, 0.05], scale: [0.12, 0.12, 0.08] });
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 + Math.PI / 2;
      g.add(f.ball, {
        color: petal,
        top: PAPER,
        at: [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0],
        scale: [0.12, 0.12, 0.08],
      });
    }
  });
};

const note = (
  s: Sculpt,
  at: Triple,
  scale = 1,
  color = DEEP,
  top = ROSE,
  turn: Triple = [0, 0, 0],
) => {
  s.group({ at, scale, turn }, (g) => {
    g.add(f.ball, { color, top, at: [-0.08, 0, 0], scale: [0.18, 0.14, 0.12], turn: [0, 0, 0.3] });
    g.add(f.tube, { color, top, at: [0.06, 0.32, 0], scale: [0.055, 0.64, 0.055] });
    g.add(f.pillow, {
      color,
      top,
      at: [0.22, 0.56, 0],
      scale: [0.34, 0.14, 0.1],
      turn: [0, 0, -0.35],
    });
  });
};

const doubleNote = (
  s: Sculpt,
  at: Triple,
  scale = 1,
  color = GOLD,
  top = LAMP,
  turn: Triple = [0, 0, 0],
) => {
  s.group({ at, scale, turn }, (g) => {
    for (const [x, y] of [
      [-0.24, 0],
      [0.2, 0.08],
    ] as [number, number][]) {
      g.add(f.ball, { color, top, at: [x, y, 0], scale: [0.17, 0.13, 0.12], turn: [0, 0, 0.25] });
      g.add(f.tube, { color, top, at: [x + 0.1, y + 0.3, 0], scale: [0.055, 0.6, 0.055] });
    }
    g.add(f.pillow, {
      color,
      top,
      at: [0.08, 0.62, 0],
      scale: [0.56, 0.15, 0.11],
      turn: [0, 0, 0.18],
    });
  });
};

const torch = (s: Sculpt, at: Triple, dir: number) => {
  s.group({ at, turn: [0.12, 0, -dir * 0.24] }, (g) => {
    g.add(f.pillow, { color: STONE, top: PEBBLE, at: [0, -0.06, -0.1], scale: [0.18, 0.18, 0.18] });
    g.add(f.taper, {
      color: BARK,
      top: WOOD,
      at: [0, 0.14, 0.02],
      scale: [0.09, 0.44, 0.09],
      turn: [Math.PI, 0, 0],
    });
    g.add(f.tube, { color: GOLD, top: LAMP, at: [0, 0.34, 0.02], scale: [0.11, 0.08, 0.11] });
    g.add(f.drop, { color: 0xff8f68, top: LAMP, glow: 1, at: [0, 0.56, 0.02], scale: [0.14, 0.22, 0.14] });
    g.add(f.drop, { color: LAMP, top: SNOW, glow: 1, at: [0, 0.52, 0.06], scale: [0.07, 0.12, 0.07] });
  });
};

export const PARKS: Record<string, (s: Sculpt) => void> = {
  'skiprope-booth': (s) => {
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.09, 0], scale: [2.25, 0.18, 1.55] });
    s.add(f.pillow, { color: BLUSH, top: ROSE, at: [0, 0.07, 0.82], scale: [1.15, 0.14, 0.34] });
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.78, -0.04], scale: [1.82, 1.24, 1.28] });
    for (const x of [-0.64, 0.64] as number[]) {
      s.add(f.pillow, { color: ROSE, top: BLUSH, at: [x, 0.78, 0.58], scale: [0.34, 1.18, 0.12] });
      s.add(f.pillow, { color: ROSE, top: BLUSH, at: [x * 1.4, 0.78, 0], scale: [0.12, 1.18, 0.42] });
    }
    s.add(f.box, { color: LILAC, top: SKY, at: [0, 0.86, 0.54], scale: [0.88, 0.96, 0.14] });
    s.add(f.pillow, { color: BLUSH, top: CREAM, at: [0, 0.42, 0.64], scale: [0.98, 0.46, 0.3] });
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.66, 0.68], scale: [1.08, 0.11, 0.36] });
    s.add(f.heart, { color: DEEP, top: ROSE, at: [0, 0.4, 0.8], scale: [0.16, 0.16, 0.12] });
    s.add(f.dome, { color: GOLD, top: LAMP, at: [0.3, 0.71, 0.72], scale: [0.1, 0.1, 0.1] });
    s.add(f.cone, { color: CREAM, top: PAPER, at: [0, 1.84, -0.04], scale: [1.14, 0.98, 0.96] });
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      s.group({ at: [0, 1.38, -0.04], turn: [0, a, 0] }, (g) => {
        g.add(f.pillow, {
          color: i % 2 === 0 ? ROSE : BLUSH,
          top: ROSE,
          at: [0, 0.44, 0.48],
          scale: [0.42, 1.02, 0.14],
          turn: [-0.72, 0, 0],
        });
      });
    }
    for (let i = 0; i < 9; i++) {
      const x = -0.96 + i * 0.24;
      s.add(f.ball, {
        color: i % 2 === 0 ? ROSE : CREAM,
        top: i % 2 === 0 ? BLUSH : PAPER,
        at: [x, 1.36, 0.64],
        scale: [0.14, 0.13, 0.14],
      });
    }
    s.add(f.ball, { color: GOLD, top: LAMP, at: [0, 2.34, -0.04], scale: [0.18, 0.15, 0.18] });
    doubleNote(s, [0, 2.46, 0.02], 0.66, GOLD, LAMP, [0, 0, -0.08]);
    for (const dir of [-1, 1] as number[]) {
      s.group({ at: [dir * 1.02, 0, 0.72], turn: [0, 0, -dir * 0.08] }, (g) => {
        g.add(f.tube, { color: GOLD, top: LAMP, at: [0, 0.09, 0], scale: [0.16, 0.18, 0.16] });
        g.add(f.tube, { color: SKY, top: PALE, at: [0, 0.78, 0], scale: [0.12, 1.24, 0.12] });
        g.add(f.tube, { color: CREAM, top: PAPER, at: [0, 0.56, 0], scale: [0.14, 0.12, 0.14] });
        g.add(f.tube, { color: CREAM, top: PAPER, at: [0, 0.98, 0], scale: [0.14, 0.12, 0.14] });
        g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 1.44, 0], scale: [0.16, 0.14, 0.16] });
      });
    }
    s.add(f.arc, {
      color: DEEP,
      top: ROSE,
      at: [0, 1.42, 0.74],
      scale: [1.14, 1.18, 0.56],
    });
    for (let i = 1; i <= 7; i++) {
      const a = (i * Math.PI) / 8;
      s.add(f.ball, {
        color: i % 2 === 0 ? CREAM : GOLD,
        top: PAPER,
        at: [Math.cos(a) * 1.14, 1.42 + Math.sin(a) * 1.18, 0.74],
        scale: [0.1, 0.1, 0.1],
      });
    }
  },

  'sled-hill': (s) => {
    s.add(f.pillow, { color: PALE, top: SNOW, at: [0, 0.52, -0.44], scale: [2.56, 1.04, 1.3] });
    s.add(f.pillow, {
      color: PALE,
      top: SNOW,
      at: [0, 0.42, 0.34],
      scale: [2.15, 0.62, 1.35],
      turn: [0.42, 0, 0],
    });
    s.add(f.pillow, { color: PALE, top: SNOW, at: [0, 0.12, 0.84], scale: [2.42, 0.24, 0.68] });
    for (const [x, y, z, rx, ry, rz] of [
      [-1.08, 0.52, 0.28, 0.38, 0.52, 0.88],
      [1.08, 0.52, 0.28, 0.38, 0.52, 0.88],
      [-1.12, 0.9, -0.35, 0.4, 0.36, 0.54],
      [1.12, 0.9, -0.35, 0.4, 0.36, 0.54],
    ] as [number, number, number, number, number, number][]) {
      s.add(f.ball, { color: PALE, top: SNOW, at: [x, y, z], scale: [rx, ry, rz] });
    }
    for (const x of [-0.28, 0.28] as number[]) {
      s.add(f.box, {
        color: SKY,
        top: PALE,
        bare: true,
        at: [x, 0.63, 0.56],
        scale: [0.1, 0.04, 1.15],
        turn: [0.44, 0, 0],
      });
    }
    for (const [x, z] of [
      [-1.18, 0.86],
      [1.18, 0.84],
    ] as [number, number][]) {
      s.add(f.cone, { color: MINT, top: LEAFTOP, at: [x, 0.46, z], scale: [0.24, 0.54, 0.24] });
      s.add(f.dome, { color: PALE, top: SNOW, at: [x, 0.62, z], scale: [0.15, 0.14, 0.15] });
    }
    for (const dir of [-1, 1] as number[]) {
      s.add(f.tube, { color: BARK, top: WOOD, at: [dir * 0.78, 1.56, -0.26], scale: [0.1, 1.12, 0.1] });
      s.add(f.ball, { color: GOLD, top: LAMP, at: [dir * 0.78, 2.16, -0.26], scale: [0.12, 0.12, 0.12] });
    }
    s.add(f.pillow, { color: WOOD, top: PLANK, at: [0, 2.02, -0.26], scale: [1.92, 0.24, 0.22] });
    s.add(f.pillow, { color: PALE, top: SNOW, at: [0, 2.16, -0.24], scale: [1.86, 0.16, 0.26] });
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 2.02, -0.14], scale: [0.84, 0.34, 0.12] });
    s.add(f.crystal, {
      color: SKY,
      top: CRYSTAL,
      at: [0, 2.03, -0.05],
      scale: [0.14, 0.14, 0.08],
      turn: [Math.PI, 0, 0],
    });
    for (let i = 0; i < 5; i++) {
      const x = -0.52 + i * 0.26;
      s.add(f.cone, {
        color: i % 2 === 0 ? ROSE : SKY,
        top: i % 2 === 0 ? BLUSH : PALE,
        at: [x, 1.82, -0.18],
        scale: [0.1, 0.18, 0.06],
        turn: [Math.PI, 0, 0],
      });
    }
    for (const [dir, flagColor, flagTop] of [
      [-1, ROSE, BLUSH],
      [1, SKY, PALE],
    ] as [number, number, number][]) {
      s.group({ at: [dir * 1.18, 1.0, -0.16], turn: [0, 0, -dir * 0.14] }, (g) => {
        g.add(f.tube, { color: CREAM, top: PAPER, at: [0, 0.54, 0], scale: [0.055, 1.08, 0.055] });
        g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 1.1, 0], scale: [0.09, 0.09, 0.09] });
        g.add(f.pillow, {
          color: flagColor,
          top: flagTop,
          at: [dir * 0.26, 0.88, 0],
          scale: [0.46, 0.3, 0.08],
          turn: [0, 0, -dir * 0.1],
        });
        g.add(f.box, {
          color: CREAM,
          top: PAPER,
          bare: true,
          at: [dir * 0.26, 0.88, 0.045],
          scale: [0.36, 0.08, 0.02],
        });
      });
    }
    s.group({ at: [0, 1.05, 0.06], turn: [0.36, 0.08, 0] }, (g) => {
      for (const x of [-0.26, 0.26] as number[]) {
        g.add(f.pillow, { color: CREAM, top: PAPER, at: [x, 0.06, 0], scale: [0.09, 0.09, 0.92] });
        g.add(f.arc, {
          color: CREAM,
          top: PAPER,
          at: [x, 0.16, 0.44],
          scale: [0.14, 0.14, 0.14],
          turn: [0, Math.PI / 2, -Math.PI / 2],
        });
        for (const z of [-0.26, 0.22] as number[]) {
          g.add(f.tube, { color: WOOD, top: PLANK, at: [x, 0.16, z], scale: [0.045, 0.18, 0.045] });
        }
      }
      g.add(f.pillow, { color: DEEP, top: ROSE, at: [0, 0.26, -0.02], scale: [0.68, 0.13, 0.86] });
      g.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.31, -0.02], scale: [0.54, 0.08, 0.72] });
      g.add(f.pillow, { color: DEEP, top: ROSE, at: [0, 0.35, -0.34], scale: [0.62, 0.14, 0.16] });
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0.24, 0.54], scale: [0.08, 0.08, 0.08] });
    });
  },

  'bump-arena': (s) => {
    s.add(f.tube, { color: STONE, top: PEBBLE, at: [0, 0.19, 0], scale: [1.34, 0.38, 1.34] });
    s.add(f.ring, {
      color: PALE,
      top: SNOW,
      at: [0, 0.38, 0],
      scale: [1.26, 1.26, 0.6],
      turn: [Math.PI / 2, 0, 0],
    });
    s.add(f.tube, { color: WATER, top: CRYSTAL, at: [0, 0.42, 0], scale: [1.18, 0.12, 1.18] });
    s.add(f.ring, {
      color: SNOW,
      bare: true,
      at: [0, 0.49, 0],
      scale: [0.54, 0.54, 0.15],
      turn: [Math.PI / 2, 0, 0],
    });
    s.add(f.box, { color: PALE, bare: true, at: [0, 0.485, 0], scale: [2.1, 0.02, 0.08] });
    const postAngles = [
      Math.PI / 3,
      (2 * Math.PI) / 3,
      Math.PI,
      (4 * Math.PI) / 3,
      (5 * Math.PI) / 3,
      0,
    ];
    const postR = 1.18;
    const postCoords = postAngles.map((a): [number, number] => [Math.cos(a) * postR, Math.sin(a) * postR]);
    for (let i = 0; i < postCoords.length; i++) {
      const [px, pz] = postCoords[i]!;
      const isRose = i % 2 === 0;
      s.add(f.tube, {
        color: isRose ? ROSE : SKY,
        top: isRose ? BLUSH : PALE,
        at: [px, 0.82, pz],
        scale: [0.15, 0.82, 0.15],
      });
      s.add(f.dome, {
        color: CREAM,
        top: PAPER,
        at: [px, 1.22, pz],
        scale: [0.16, 0.14, 0.16],
      });
      s.add(f.tube, { color: GOLD, top: LAMP, at: [px, 0.52, pz], scale: [0.17, 0.08, 0.17] });
    }
    for (let i = 0; i < postCoords.length; i++) {
      const [x1, z1] = postCoords[i]!;
      const [x2, z2] = postCoords[(i + 1) % postCoords.length]!;
      const mx = (x1 + x2) / 2;
      const mz = (z1 + z2) / 2;
      const len = Math.hypot(x2 - x1, z2 - z1);
      const yaw = Math.atan2(x2 - x1, z2 - z1);
      const isFront = i === 0;
      s.add(f.tube, {
        color: SKY,
        top: PALE,
        at: [mx, isFront ? 0.68 : 0.74, mz],
        scale: [0.055, len, 0.055],
        turn: [Math.PI / 2, 0, -yaw],
      });
      if (!isFront) {
        s.add(f.tube, {
          color: ROSE,
          top: BLUSH,
          at: [mx, 1.02, mz],
          scale: [0.055, len, 0.055],
          turn: [Math.PI / 2, 0, -yaw],
        });
      }
    }
    for (const dir of [-1, 1] as number[]) {
      s.add(f.tube, { color: CREAM, top: PAPER, at: [dir * 0.62, 1.56, -0.98], scale: [0.12, 0.74, 0.12] });
    }
    s.add(f.arc, { color: SKY, top: PALE, at: [0, 1.88, -0.98], scale: [0.66, 0.62, 0.58] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 2.38, -0.94], scale: [0.76, 0.34, 0.22] });
    s.add(f.star, { color: GOLD, top: LAMP, glow: 1, at: [0, 2.4, -0.8], scale: [0.18, 0.18, 0.14] });
    for (const [dir, bodyColor, bodyTop] of [
      [-1, ROSE, BLUSH],
      [1, SKY, PALE],
    ] as [number, number, number][]) {
      s.group({ at: [dir * 0.48, 0.82, 0.08], turn: [0, -dir * 0.3, -dir * 0.14] }, (g) => {
        g.add(f.ball, { color: bodyColor, top: bodyTop, at: [0, 0, 0], scale: [0.36, 0.34, 0.36] });
        g.add(f.ring, {
          color: CREAM,
          top: PAPER,
          at: [0, -0.04, 0],
          scale: [0.38, 0.38, 0.5],
          turn: [Math.PI / 2, 0, 0],
        });
        g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0.36, 0], scale: [0.1, 0.09, 0.1] });
        for (const ez of [-0.11, 0.11] as number[]) {
          g.add(f.ball, {
            color: INK,
            bare: true,
            at: [-dir * 0.32, 0.1, ez],
            scale: [0.05, 0.06, 0.05],
          });
        }
      });
    }
    s.add(f.star, { color: GOLD, top: LAMP, glow: 1, at: [0, 0.96, 0.34], scale: [0.22, 0.22, 0.14] });
  },

  arcade: (s) => {
    s.add(f.pillow, { color: LILAC, top: SKY, at: [0, 0.12, 0], scale: [1.58, 0.24, 1.18] });
    s.add(f.pillow, { color: SKY, top: PALE, at: [0, 1.06, -0.06], scale: [1.44, 1.88, 1.02] });
    for (const dir of [-1, 1] as number[]) {
      s.add(f.pillow, { color: ROSE, top: BLUSH, at: [dir * 0.72, 1.04, -0.04], scale: [0.16, 1.82, 1.08] });
      s.add(f.pillow, { color: CREAM, top: PAPER, at: [dir * 0.76, 1.04, 0.12], scale: [0.09, 1.56, 0.2] });
    }
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.48, 0.46], scale: [0.96, 0.54, 0.14] });
    for (const x of [-0.22, 0.22] as number[]) {
      s.add(f.box, { color: GOLD, top: LAMP, at: [x, 0.52, 0.54], scale: [0.16, 0.22, 0.06] });
    }
    s.add(f.heart, { color: ROSE, top: BLUSH, at: [0, 0.36, 0.54], scale: [0.1, 0.1, 0.08] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.94, 0.56], scale: [1.42, 0.22, 0.52] });
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.94, 0.8], scale: [1.34, 0.12, 0.12] });
    s.add(f.tube, { color: INK, at: [-0.34, 1.12, 0.62], scale: [0.05, 0.22, 0.05] });
    s.add(f.ball, { color: GOLD, top: LAMP, at: [-0.34, 1.24, 0.62], scale: [0.11, 0.11, 0.11] });
    for (const [x, z, c] of [
      [0.16, 0.64, GOLD],
      [0.42, 0.58, MINT],
    ] as [number, number, number][]) {
      s.add(f.tube, { color: c, top: PAPER, at: [x, 1.07, z], scale: [0.11, 0.09, 0.11] });
    }
    s.group({ at: [0, 1.46, 0.42], turn: [-0.14, 0, 0] }, (g) => {
      g.add(f.pillow, { color: INK, top: LILAC, at: [0, 0, 0], scale: [1.14, 0.72, 0.16] });
      g.add(f.box, { color: CRYSTAL, top: PAPER, glow: 1, at: [0, 0, 0.06], scale: [0.96, 0.56, 0.08] });
      g.add(f.taper, {
        color: MINT,
        top: PALE,
        bare: true,
        at: [0.22, -0.08, 0.12],
        scale: [0.12, 0.2, 0.04],
        turn: [Math.PI, 0, 0],
      });
      for (const [dx, dy] of [
        [-0.28, -0.08],
        [-0.12, 0.06],
        [0.06, 0.12],
      ] as [number, number][]) {
        g.add(f.ball, { color: ROSE, bare: true, at: [dx, dy, 0.12], scale: [0.045, 0.045, 0.03] });
      }
      g.add(f.pebble, { color: SNOW, bare: true, at: [0.2, 0.08, 0.13], scale: [0.07, 0.07, 0.04] });
    });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 1.94, 0.26], scale: [1.46, 0.34, 0.78] });
    s.add(f.pillow, { color: GOLD, top: LAMP, glow: 1, at: [0, 1.94, 0.62], scale: [1.18, 0.2, 0.14] });
    s.group({ at: [0.18, 2.34, 0.04], turn: [0, 0, -0.1] }, (g) => {
      g.add(f.taper, {
        color: MINT,
        top: PALE,
        at: [0, 0, 0],
        scale: [0.34, 0.5, 0.34],
        turn: [Math.PI, 0, 0],
      });
      g.add(f.ring, {
        color: GOLD,
        top: LAMP,
        at: [0, 0.25, 0],
        scale: [0.34, 0.34, 0.42],
        turn: [Math.PI / 2, 0, 0],
      });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        g.add(f.tube, {
          color: CREAM,
          top: PAPER,
          at: [Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28],
          scale: [0.045, 0.46, 0.045],
        });
      }
    });
    s.add(f.pebble, { color: PAPER, top: SNOW, at: [-0.08, 2.6, 0.12], scale: [0.18, 0.17, 0.17], turn: [0.4, 0.3, 0.2] });
    s.add(f.pebble, { color: CREAM, top: SNOW, at: [-0.38, 2.22, 0.18], scale: [0.16, 0.15, 0.15], turn: [0.2, 0.8, 0.5] });
    for (const [x, y] of [
      [-0.36, 2.42],
      [-0.24, 2.54],
    ] as [number, number][]) {
      s.add(f.ball, { color: GOLD, top: LAMP, at: [x, y, 0.15], scale: [0.055, 0.055, 0.055] });
    }
  },

  'get-arcade': (s) => {
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.1, 0], scale: [1.48, 0.2, 1.1] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.62, -0.06], scale: [1.38, 0.96, 0.96] });
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.32, 0.44], scale: [0.96, 0.28, 0.14] });
    s.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0.34, 0.54], scale: [0.1, 0.1, 0.09] });
    s.group({ at: [0, 0.82, 0.52] }, (g) => {
      g.add(f.dome, {
        color: SKY,
        top: PALE,
        at: [0, 0.14, 0],
        scale: [0.64, 0.42, 0.42],
        turn: [Math.PI, 0, 0],
      });
      g.add(f.ring, {
        color: CREAM,
        top: PAPER,
        at: [0, 0.14, 0],
        scale: [0.64, 0.42, 0.45],
        turn: [Math.PI / 2, 0, 0],
      });
      g.add(f.star, { color: GOLD, top: LAMP, at: [-0.22, 0.14, 0.08], scale: [0.14, 0.14, 0.1], turn: [0.4, 0, 0.3] });
      g.add(f.star, { color: ROSE, top: BLUSH, at: [0.22, 0.12, 0.06], scale: [0.13, 0.13, 0.1], turn: [0.3, 0, -0.4] });
      g.add(f.ball, { color: MINT, top: PAPER, at: [0, 0.1, 0.12], scale: [0.11, 0.1, 0.11] });
    });
    s.add(f.pillow, { color: LILAC, top: PALE, at: [0, 1.62, -0.34], scale: [1.34, 1.16, 0.38] });
    s.add(f.box, { color: PALE, top: SNOW, glow: 1, at: [0, 1.62, -0.14], scale: [1.14, 1.0, 0.08] });
    for (const [x, z] of [
      [-0.62, 0.34],
      [0.62, 0.34],
      [-0.62, -0.42],
      [0.62, -0.42],
    ] as [number, number][]) {
      s.add(f.tube, { color: ROSE, top: BLUSH, at: [x, 1.62, z], scale: [0.1, 1.18, 0.1] });
    }
    s.add(f.box, { color: LAMP, top: SNOW, glow: 1, at: [0, 2.1, 0.04], scale: [1.1, 0.1, 0.54] });
    s.group({ at: [0, 2.02, 0.12] }, (g) => {
      g.add(f.tube, { color: GOLD, top: LAMP, at: [0, -0.06, 0], scale: [0.06, 0.2, 0.06] });
      g.add(f.ball, { color: SKY, top: PALE, at: [0, -0.18, 0], scale: [0.13, 0.11, 0.13] });
      for (const dir of [-1, 1] as number[]) {
        g.add(f.arc, {
          color: CREAM,
          top: PAPER,
          at: [dir * 0.12, -0.32, 0],
          scale: [0.14, 0.16, 0.14],
          turn: [0, 0, dir * 1.1],
        });
      }
    });
    note(s, [-0.32, 1.56, 0.08], 0.42, DEEP, ROSE, [0, 0, 0.18]);
    note(s, [0.28, 1.32, 0.1], 0.4, SKY, CRYSTAL, [0, 0, -0.2]);
    note(s, [-0.04, 1.18, 0.12], 0.36, MINT, LEAFTOP, [0, 0, 0.1]);
    for (const [x, y, c] of [
      [0.32, 1.82, GOLD],
      [-0.36, 1.28, GOLD],
      [0.02, 1.66, ROSE],
      [-0.18, 1.88, CRYSTAL],
    ] as [number, number, number][]) {
      s.add(f.star, { color: c, top: SNOW, glow: 1, at: [x, y, 0.1], scale: [0.13, 0.13, 0.09] });
    }
    for (const [x, y] of [
      [-0.36, 1.86],
      [0.38, 1.44],
    ] as [number, number][]) {
      s.add(f.box, {
        color: SNOW,
        bare: true,
        at: [x, y, 0.34],
        scale: [0.06, 0.28, 0.02],
        turn: [0, 0, -0.5],
      });
    }
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 2.28, -0.02], scale: [1.48, 0.34, 1.02] });
    s.add(f.pillow, { color: LAMP, top: SNOW, glow: 1, at: [0, 2.28, 0.48], scale: [1.08, 0.18, 0.12] });
    s.add(f.dome, { color: BLUSH, top: PAPER, at: [0, 2.42, -0.02], scale: [0.58, 0.26, 0.44] });
    s.add(f.crystal, {
      color: CRYSTAL,
      top: SNOW,
      glow: 1,
      at: [0, 2.74, 0.04],
      scale: [0.22, 0.24, 0.22],
      turn: [Math.PI, 0, 0],
    });
    for (const dir of [-1, 1] as number[]) {
      s.add(f.star, { color: GOLD, top: LAMP, at: [dir * 0.46, 2.54, 0.26], scale: [0.12, 0.12, 0.09] });
    }
  },

  'expedition-booth': (s) => {
    s.add(f.pillow, { color: STONE, top: PEBBLE, at: [0, 0.1, 0], scale: [2.1, 0.2, 1.15] });
    s.add(f.pillow, { color: PEBBLE, top: CREAM, at: [0, 0.08, 0.64], scale: [1.12, 0.16, 0.38] });
    for (const [x, z] of [
      [-0.96, 0.48],
      [0.96, 0.48],
    ] as [number, number][]) {
      s.add(f.ball, { color: MINT, top: LEAFTOP, at: [x, 0.22, z], scale: [0.18, 0.14, 0.18] });
      s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [x * 0.86, 0.18, z + 0.1], scale: [0.12, 0.1, 0.12] });
    }
    for (const dir of [-1, 1] as number[]) {
      for (const [y, w] of [
        [0.36, 0.48],
        [0.72, 0.44],
        [1.08, 0.46],
        [1.4, 0.52],
      ] as [number, number][]) {
        s.add(f.pillow, { color: STONE, top: PEBBLE, at: [dir * 0.72, y, 0], scale: [w, 0.38, 0.62] });
      }
    }
    s.add(f.box, { color: INK, top: LILAC, at: [0, 0.86, -0.14], scale: [1.1, 1.38, 0.22] });
    s.add(f.dome, { color: INK, top: LILAC, at: [0, 1.36, -0.14], scale: [0.58, 0.54, 0.18] });
    s.add(f.arc, { color: STONE, top: PEBBLE, at: [0, 1.34, 0], scale: [0.74, 0.72, 1.65] });
    for (let i = 0; i < 7; i++) {
      const a = 0.22 + (i * (Math.PI - 0.44)) / 6;
      s.add(f.pillow, {
        color: i % 2 === 0 ? PEBBLE : STONE,
        top: CREAM,
        at: [Math.cos(a) * 0.74, 1.34 + Math.sin(a) * 0.72, 0.1],
        scale: [0.24, 0.26, 0.58],
        turn: [0, 0, a - Math.PI / 2],
      });
    }
    s.add(f.pillow, { color: GOLD, top: LAMP, at: [0, 1.84, 0.26], scale: [0.36, 0.22, 0.26] });
    s.add(f.crystal, {
      color: 0x9b7be8,
      top: 0xeadcff,
      glow: 1,
      at: [0, 2.08, 0.26],
      scale: [0.28, 0.36, 0.28],
      turn: [Math.PI, 0, 0],
    });
    for (const dir of [-1, 1] as number[]) {
      s.add(f.crystal, {
        color: LILAC,
        top: 0xeadcff,
        glow: 1,
        at: [dir * 0.24, 1.98, 0.24],
        scale: [0.14, 0.22, 0.14],
        turn: [Math.PI, 0, -dir * 0.42],
      });
    }
    s.add(f.pillow, { color: BARK, top: WOOD, at: [0, 0.38, 0.22], scale: [0.96, 0.42, 0.46] });
    s.add(f.pillow, { color: WOOD, top: PLANK, at: [0, 0.58, 0.24], scale: [1.02, 0.12, 0.52] });
    s.group({ at: [0, 0.94, 0.28], turn: [0, 0, -0.68] }, (g) => {
      g.add(f.pillow, { color: PLANK, top: CREAM, at: [0, 0.26, 0], scale: [0.18, 0.88, 0.08] });
      g.add(f.cone, { color: CREAM, top: PAPER, at: [0, 0.78, 0], scale: [0.09, 0.22, 0.05] });
      g.add(f.pillow, { color: WOOD, top: PLANK, at: [0, -0.18, 0], scale: [0.44, 0.12, 0.12] });
      g.add(f.tube, { color: ROSE, top: BLUSH, at: [0, -0.36, 0], scale: [0.06, 0.26, 0.06] });
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, -0.5, 0], scale: [0.09, 0.09, 0.09] });
    });
    s.group({ at: [0.04, 0.9, 0.36], turn: [0, 0, 0.24] }, (g) => {
      g.add(f.pillow, { color: WOOD, top: PLANK, at: [0, 0.06, 0], scale: [0.58, 0.58, 0.14] });
      g.add(f.cone, {
        color: WOOD,
        top: PLANK,
        at: [0, -0.3, 0],
        scale: [0.28, 0.3, 0.09],
        turn: [Math.PI, 0, 0],
      });
      g.add(f.pillow, { color: SKY, top: PALE, at: [0, 0.04, 0.05], scale: [0.44, 0.44, 0.09] });
      g.add(f.gem, { color: GOLD, top: LAMP, at: [0, 0.04, 0.11], scale: [0.14, 0.18, 0.08] });
    });
    torch(s, [-0.86, 0.96, 0.38], -1);
    torch(s, [0.86, 0.96, 0.38], 1);
  },

  'flap-booth': (s) => {
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      s.add(f.ball, {
        color: PALE,
        top: SNOW,
        at: [Math.cos(a) * 0.68, 0.22, Math.sin(a) * 0.56],
        scale: [0.34, 0.25, 0.32],
      });
    }
    s.add(f.tube, { color: SKY, top: PALE, at: [0, 0.84, 0], scale: [0.7, 1.12, 0.66] });
    s.add(f.ring, {
      color: CREAM,
      top: PAPER,
      at: [0, 0.72, 0],
      scale: [0.7, 0.66, 0.45],
      turn: [Math.PI / 2, 0, 0],
    });
    s.add(f.box, { color: INK, top: LILAC, at: [0, 1.02, 0.54], scale: [0.68, 0.5, 0.22] });
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.76, 0.68], scale: [0.82, 0.14, 0.28] });
    s.add(f.dome, { color: GOLD, top: LAMP, at: [0.22, 0.82, 0.72], scale: [0.09, 0.09, 0.09] });
    s.add(f.heart, { color: ROSE, top: BLUSH, at: [0, 0.46, 0.68], scale: [0.16, 0.16, 0.1] });
    s.add(f.dome, { color: ROSE, top: BLUSH, at: [0, 1.38, 0], scale: [0.78, 0.36, 0.74] });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      s.add(f.ball, {
        color: i % 2 === 0 ? CREAM : BLUSH,
        top: PAPER,
        at: [Math.cos(a) * 0.74, 1.38, Math.sin(a) * 0.7],
        scale: [0.13, 0.12, 0.13],
      });
    }
    for (const dir of [-1, 1] as number[]) {
      s.group({ at: [dir * 0.68, 1.04, 0], turn: [0, -dir * 0.18, dir * 0.16] }, (g) => {
        g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0, 0.1], scale: [0.13, 0.13, 0.12] });
        g.add(f.pillow, { color: BLUSH, top: SNOW, at: [dir * 0.28, 0.06, 0], scale: [0.46, 0.34, 0.16] });
        for (const [fx, fy, len, tilt] of [
          [0.52, 0.18, 0.56, 0.26],
          [0.48, -0.02, 0.48, 0.04],
          [0.36, -0.2, 0.38, -0.22],
        ] as [number, number, number, number][]) {
          g.add(f.pillow, {
            color: PAPER,
            top: SNOW,
            at: [dir * fx, fy, -0.02],
            scale: [len, 0.22, 0.14],
            turn: [0, 0, dir * tilt],
          });
        }
      });
    }
    s.add(f.tube, { color: MINT, top: LEAFTOP, at: [0, 1.76, 0], scale: [0.22, 0.26, 0.22] });
    s.add(f.tube, { color: MINT, top: PALE, at: [0, 1.88, 0], scale: [0.28, 0.11, 0.28] });
    s.add(f.ring, { color: MINT, top: PALE, at: [0, 2.24, 0], scale: [0.4, 0.4, 0.58] });
    for (const dir of [-1, 1] as number[]) {
      cloud(s, [dir * 0.42, 2.08, 0.04], 0.42, PALE, SNOW);
    }
    s.add(f.star, { color: GOLD, top: LAMP, glow: 1, at: [0, 2.7, 0.04], scale: [0.15, 0.15, 0.1] });
  },

  'game-table': (s) => {
    s.add(f.tube, { color: WOOD, top: PLANK, at: [0, 0.38, 0], scale: [0.14, 0.62, 0.14] });
    s.add(f.tube, { color: GOLD, top: LAMP, at: [0, 0.22, 0], scale: [0.17, 0.08, 0.17] });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      s.add(f.pillow, {
        color: WOOD,
        top: PLANK,
        at: [Math.cos(a) * 0.34, 0.1, Math.sin(a) * 0.34],
        scale: [0.5, 0.18, 0.16],
        turn: [0, -a, 0.16],
      });
    }
    s.add(f.tube, { color: CREAM, top: PAPER, at: [0, 0.72, 0], scale: [0.84, 0.24, 0.84] });
    s.add(f.dome, { color: CREAM, top: PAPER, at: [0, 0.82, 0], scale: [0.84, 0.08, 0.84] });
    s.add(f.ring, {
      color: BLUSH,
      top: ROSE,
      at: [0, 0.66, 0],
      scale: [0.84, 0.84, 0.25],
      turn: [Math.PI / 2, 0, 0],
    });
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      s.add(f.ball, {
        color: CREAM,
        top: PAPER,
        at: [Math.cos(a) * 0.82, 0.6, Math.sin(a) * 0.82],
        scale: [0.15, 0.13, 0.15],
      });
    }
    s.group({ at: [0, 0.88, -0.02], turn: [0, 0.16, 0] }, (g) => {
      for (const dir of [-1, 1] as number[]) {
        g.add(f.pillow, { color: SKY, top: PALE, at: [dir * 0.42, 0.24, 0], scale: [0.12, 0.52, 0.24] });
      }
      g.add(f.pillow, { color: SKY, top: PALE, at: [0, 0.05, 0], scale: [0.86, 0.11, 0.22] });
      g.add(f.pillow, { color: SKY, top: PALE, at: [0, 0.28, 0], scale: [0.78, 0.46, 0.12] });
      const discs: [number, number, number][] = [
        [-0.24, 0.14, ROSE],
        [-0.08, 0.14, GOLD],
        [0.08, 0.14, ROSE],
        [0.24, 0.14, GOLD],
        [-0.24, 0.28, GOLD],
        [-0.08, 0.28, ROSE],
        [0.08, 0.28, GOLD],
        [0.24, 0.28, ROSE],
        [0.08, 0.42, ROSE],
        [0.24, 0.42, GOLD],
      ];
      for (const [dx, dy, c] of discs) {
        g.add(f.tube, {
          color: c,
          top: c === ROSE ? BLUSH : LAMP,
          at: [dx, dy, 0],
          scale: [0.068, 0.15, 0.068],
          turn: [Math.PI / 2, 0, 0],
        });
      }
    });
    for (const [x, z, c] of [
      [-0.56, 0.3, ROSE],
      [-0.56, 0.3, ROSE],
      [0.54, 0.26, GOLD],
    ] as [number, number, number][]) {
      s.add(f.tube, { color: c, top: PAPER, at: [x, 0.92, z], scale: [0.09, 0.09, 0.09] });
    }
    s.add(f.taper, {
      color: MINT,
      top: PALE,
      at: [0.46, 0.96, -0.34],
      scale: [0.11, 0.16, 0.11],
      turn: [Math.PI, 0, 0],
    });
  },

  swing: (s) => {
    for (const dir of [-1, 1] as number[]) {
      for (const zDir of [-1, 1] as number[]) {
        s.add(f.tube, {
          color: CREAM,
          top: PAPER,
          at: [dir * 0.84, 0.82, zDir * 0.28],
          scale: [0.075, 1.72, 0.075],
          turn: [-zDir * 0.3, 0, 0],
        });
        s.add(f.ball, { color: GOLD, top: LAMP, at: [dir * 0.84, 0.08, zDir * 0.52], scale: [0.1, 0.09, 0.1] });
      }
      s.add(f.tube, {
        color: WOOD,
        top: PLANK,
        at: [dir * 0.84, 0.64, 0],
        scale: [0.06, 0.68, 0.06],
        turn: [Math.PI / 2, 0, 0],
      });
    }
    s.add(f.tube, {
      color: CREAM,
      top: PAPER,
      at: [0, 1.6, 0],
      scale: [0.085, 1.96, 0.085],
      turn: [0, 0, Math.PI / 2],
    });
    for (const dir of [-1, 1] as number[]) {
      s.add(f.heart, {
        color: ROSE,
        top: BLUSH,
        at: [dir * 0.98, 1.6, 0],
        scale: [0.13, 0.13, 0.1],
        turn: [0, dir * (Math.PI / 2), 0],
      });
    }
    for (const [x, y, z] of [
      [-0.64, 1.64, 0.06],
      [-0.22, 1.66, 0.05],
      [0.24, 1.66, 0.05],
      [0.64, 1.64, 0.06],
      [-0.84, 1.24, 0.16],
      [0.84, 1.2, 0.16],
    ] as [number, number, number][]) {
      s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [x, y, z], scale: [0.16, 0.13, 0.14] });
    }
    flower(s, [-0.54, 1.68, 0.12], 0.45, ROSE, GOLD);
    flower(s, [0, 1.7, 0.12], 0.5, GOLD, LAMP);
    flower(s, [0.54, 1.68, 0.12], 0.45, SKY, GOLD);
    flower(s, [-0.84, 1.18, 0.24], 0.4, LILAC, GOLD);
    flower(s, [0.84, 1.14, 0.24], 0.4, ROSE, GOLD);
    for (const [cx, seatColor, seatTop, tilt] of [
      [-0.36, ROSE, BLUSH, 0.08],
      [0.36, SKY, PALE, -0.14],
    ] as [number, number, number, number][]) {
      s.group({ at: [cx, 1.6, 0], turn: [tilt, 0, 0] }, (g) => {
        for (const rx of [-0.2, 0.2] as number[]) {
          g.add(f.tube, { color: CREAM, top: PAPER, at: [rx, -0.58, 0], scale: [0.036, 1.16, 0.036] });
          g.add(f.ring, { color: GOLD, top: LAMP, at: [rx, 0, 0], scale: [0.09, 0.09, 0.25] });
        }
        g.add(f.pillow, { color: seatColor, top: seatTop, at: [0, -1.16, 0], scale: [0.52, 0.14, 0.34] });
      });
    }
  },

  balloons: (s) => {
    s.add(f.taper, { color: LILAC, top: PALE, at: [0, 0.15, 0], scale: [0.24, 0.3, 0.24] });
    s.add(f.ring, {
      color: GOLD,
      top: LAMP,
      at: [0, 0.24, 0],
      scale: [0.18, 0.18, 0.32],
      turn: [Math.PI / 2, 0, 0],
    });
    ribbon(s, [0, 0.24, 0.18], 0.55, ROSE, BLUSH);
    s.add(f.ring, { color: GOLD, top: LAMP, at: [0, 0.34, 0], scale: [0.08, 0.08, 0.25] });
    const list: [number, number, number, number, number, number][] = [
      [0.02, 1.48, -0.04, ROSE, BLUSH, -0.06],
      [-0.34, 1.24, 0.08, SKY, PALE, 0.22],
      [0.34, 1.18, 0.06, GOLD, LAMP, -0.24],
    ];
    for (const [bx, by, bz, c, top, tilt] of list) {
      const dx = bx;
      const dy = by - 0.3 - 0.34;
      const len = Math.hypot(dx, dy, bz);
      s.add(f.tube, {
        color: CREAM,
        top: PAPER,
        at: [bx * 0.5, 0.34 + dy * 0.5, bz * 0.5],
        scale: [0.032, len, 0.032],
        turn: [Math.atan2(bz, dy), 0, -Math.atan2(dx, dy)],
      });
      s.group({ at: [bx, by, bz], turn: [0, 0, tilt] }, (g) => {
        g.add(f.ball, { color: c, top, at: [0, 0, 0], scale: [0.3, 0.34, 0.28] });
        g.add(f.cone, { color: c, top, at: [0, -0.35, 0], scale: [0.08, 0.1, 0.08] });
        g.add(f.ball, {
          color: SNOW,
          bare: true,
          at: [-0.11, 0.12, 0.21],
          scale: [0.06, 0.11, 0.04],
          turn: [0, 0, 0.35],
        });
      });
    }
    s.add(f.star, { color: GOLD, top: LAMP, at: [0, 0.62, 0.1], scale: [0.1, 0.1, 0.08] });
  },

  picnic: (s) => {
    s.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.05, 0], scale: [1.92, 0.1, 1.38] });
    for (let ix = 0; ix < 5; ix++) {
      for (let iz = 0; iz < 4; iz++) {
        if ((ix + iz) % 2 === 0) {
          s.add(f.box, {
            color: ROSE,
            top: BLUSH,
            bare: true,
            at: [-0.7 + ix * 0.35, 0.095, -0.46 + iz * 0.31],
            scale: [0.33, 0.03, 0.29],
          });
        }
      }
    }
    for (const [cx, cz] of [
      [-0.92, -0.64],
      [0.92, -0.64],
      [-0.92, 0.64],
      [0.92, 0.64],
    ] as [number, number][]) {
      s.add(f.ball, { color: CREAM, top: PAPER, at: [cx, 0.06, cz], scale: [0.08, 0.06, 0.08] });
    }
    s.group({ at: [-0.46, 0.09, -0.16], turn: [0, 0.24, 0] }, (g) => {
      g.add(f.pillow, { color: WOOD, top: PLANK, at: [0, 0.22, 0], scale: [0.68, 0.44, 0.48] });
      g.add(f.pillow, { color: PLANK, top: CREAM, at: [0, 0.44, -0.02], scale: [0.72, 0.11, 0.52] });
      g.add(f.pillow, { color: BLUSH, top: ROSE, at: [0.16, 0.45, 0.2], scale: [0.24, 0.08, 0.16], turn: [0.3, 0, 0] });
      g.add(f.arc, { color: WOOD, top: PLANK, at: [0, 0.46, 0], scale: [0.32, 0.32, 0.32] });
    });
    s.group({ at: [0.22, 0.09, -0.06] }, (g) => {
      g.add(f.tube, { color: PAPER, top: SNOW, at: [0, 0.04, 0], scale: [0.34, 0.07, 0.34] });
      g.add(f.tube, { color: CREAM, top: PAPER, at: [0, 0.19, 0], scale: [0.26, 0.24, 0.26] });
      g.add(f.tube, { color: BLUSH, top: ROSE, at: [0, 0.18, 0], scale: [0.27, 0.06, 0.27] });
      g.add(f.dome, { color: SNOW, top: PAPER, at: [0, 0.29, 0], scale: [0.27, 0.1, 0.27] });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        g.add(f.ball, { color: SNOW, at: [Math.cos(a) * 0.21, 0.34, Math.sin(a) * 0.21], scale: [0.06, 0.06, 0.06] });
      }
      g.add(f.drop, { color: DEEP, top: ROSE, at: [0, 0.45, 0], scale: [0.09, 0.11, 0.09] });
    });
    for (const [x, z, c, top, yaw] of [
      [0.62, 0.3, SKY, PALE, -0.4],
      [-0.08, 0.38, MINT, PALE, 0.5],
    ] as [number, number, number, number, number][]) {
      s.group({ at: [x, 0.09, z], turn: [0, yaw, 0] }, (g) => {
        g.add(f.tube, { color: c, top, at: [0, 0.13, 0], scale: [0.13, 0.24, 0.13] });
        g.add(f.dome, { color: CREAM, top: SNOW, at: [0, 0.24, 0], scale: [0.12, 0.06, 0.12] });
        g.add(f.arc, {
          color: c,
          top,
          at: [0.12, 0.13, 0],
          scale: [0.08, 0.08, 0.16],
          turn: [0, 0, -Math.PI / 2],
        });
      });
    }
  },

  topiary: (s) => {
    s.add(f.taper, {
      color: ROSE,
      top: BLUSH,
      at: [0, 0.27, 0],
      scale: [0.36, 0.54, 0.36],
      turn: [Math.PI, 0, 0],
    });
    s.add(f.tube, { color: BLUSH, top: PAPER, at: [0, 0.53, 0], scale: [0.4, 0.14, 0.4] });
    s.add(f.dome, { color: BARK, top: WOOD, at: [0, 0.58, 0], scale: [0.34, 0.08, 0.34] });
    s.add(f.tube, { color: CREAM, top: PAPER, at: [0, 0.32, 0], scale: [0.33, 0.1, 0.33] });
    ribbon(s, [0, 0.32, 0.33], 0.72, CREAM, PAPER);
    s.add(f.taper, { color: BARK, top: WOOD, at: [0, 0.82, 0], scale: [0.11, 0.52, 0.11] });
    s.add(f.pillow, {
      color: LEAF,
      top: LEAFTOP,
      at: [0.12, 0.78, 0.04],
      scale: [0.16, 0.08, 0.08],
      turn: [0, 0, 0.42],
    });
    s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [0, 1.32, 0], scale: [0.48, 0.47, 0.48] });
    for (const [x, y, z, r] of [
      [-0.3, 1.34, 0.18, 0.24],
      [0.3, 1.38, 0.16, 0.23],
      [0, 1.58, 0.16, 0.24],
      [-0.18, 1.12, 0.26, 0.21],
      [0.2, 1.14, 0.24, 0.21],
    ] as [number, number, number, number][]) {
      s.add(f.ball, { color: LEAF, top: LEAFTOP, at: [x, y, z], scale: [r, r, r] });
    }
    flower(s, [-0.24, 1.46, 0.38], 0.38, ROSE, GOLD);
    flower(s, [0.26, 1.24, 0.4], 0.36, BLUSH, GOLD);
    flower(s, [0.02, 1.56, 0.38], 0.34, SKY, GOLD);
    s.add(f.star, { color: GOLD, top: LAMP, at: [0, 1.84, 0], scale: [0.13, 0.13, 0.1] });
  },

  flag: (s) => {
    s.add(f.taper, { color: STONE, top: PEBBLE, at: [-0.14, 0.12, 0], scale: [0.26, 0.24, 0.26] });
    s.add(f.tube, { color: GOLD, top: LAMP, at: [-0.14, 0.26, 0], scale: [0.14, 0.08, 0.14] });
    s.add(f.tube, { color: CREAM, top: PAPER, at: [-0.14, 0.96, 0], scale: [0.06, 1.44, 0.06] });
    s.add(f.tube, { color: ROSE, top: BLUSH, at: [-0.14, 0.56, 0], scale: [0.075, 0.08, 0.075] });
    s.add(f.ball, { color: GOLD, top: LAMP, at: [-0.14, 1.72, 0], scale: [0.11, 0.11, 0.11] });
    s.group({ at: [-0.08, 1.38, 0] }, (g) => {
      g.add(f.pillow, { color: ROSE, top: BLUSH, at: [0.18, 0, 0], scale: [0.42, 0.44, 0.1], turn: [0, 0.14, 0] });
      g.add(f.pillow, { color: ROSE, top: BLUSH, at: [0.42, -0.02, -0.04], scale: [0.34, 0.32, 0.09], turn: [0, -0.18, -0.08] });
      g.add(f.cone, {
        color: SKY,
        top: PALE,
        at: [0.64, -0.04, 0],
        scale: [0.14, 0.28, 0.07],
        turn: [0, 0, -Math.PI / 2 - 0.08],
      });
      g.add(f.gem, { color: CRYSTAL, top: SNOW, at: [0.24, 0, 0.06], scale: [0.14, 0.18, 0.07] });
      for (const y of [-0.16, 0.16] as number[]) {
        g.add(f.ring, {
          color: GOLD,
          top: LAMP,
          at: [-0.06, y, 0],
          scale: [0.08, 0.08, 0.22],
          turn: [Math.PI / 2, 0, 0],
        });
      }
    });
  },

  shell: (s) => {
    s.add(f.pillow, { color: BLUSH, top: CREAM, at: [-0.28, 0.14, -0.16], scale: [0.34, 0.22, 0.26], turn: [0, 0, -0.2] });
    s.add(f.pillow, { color: BLUSH, top: CREAM, at: [0.28, 0.14, -0.16], scale: [0.34, 0.22, 0.26], turn: [0, 0, 0.2] });
    s.group({ at: [0, 0.16, 0], turn: [-0.42, 0, 0] }, (g) => {
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.26;
        const reach = 0.68 - Math.abs(i) * 0.05;
        g.add(f.pillow, {
          color: Math.abs(i) % 2 === 0 ? ROSE : BLUSH,
          top: PAPER,
          at: [Math.sin(a) * reach * 0.56, Math.cos(a) * reach * 0.56, -Math.abs(i) * 0.02],
          scale: [0.22, reach, 0.24],
          turn: [0, 0, -a],
        });
      }
    });
    s.add(f.ball, { color: PAPER, top: SNOW, at: [0, 0.17, 0.26], scale: [0.16, 0.16, 0.16] });
  },

  conch: (s) => {
    s.group({ at: [0, 0.36, 0], turn: [0.1, 0.16, 0.06] }, (g) => {
      for (const [x, y, rx, ry, rz, c] of [
        [-0.22, 0.04, 0.38, 0.34, 0.34, CREAM],
        [0.08, 0.02, 0.3, 0.28, 0.28, BLUSH],
        [0.32, 0.0, 0.22, 0.21, 0.21, CREAM],
        [0.5, -0.02, 0.14, 0.14, 0.14, BLUSH],
      ] as [number, number, number, number, number, number][]) {
        g.add(f.ball, { color: c, top: PAPER, at: [x, y, 0], scale: [rx, ry, rz] });
      }
      g.add(f.cone, {
        color: CREAM,
        top: PAPER,
        at: [0.64, -0.02, 0],
        scale: [0.1, 0.22, 0.1],
        turn: [0, 0, -Math.PI / 2],
      });
      g.add(f.pillow, {
        color: ROSE,
        top: BLUSH,
        at: [-0.36, -0.02, 0.22],
        scale: [0.46, 0.56, 0.2],
        turn: [0, 0.38, 0.18],
      });
      g.add(f.ball, {
        color: DEEP,
        top: ROSE,
        bare: true,
        at: [-0.34, -0.04, 0.29],
        scale: [0.14, 0.22, 0.08],
        turn: [0, 0.38, 0.18],
      });
      for (const [kx, ky] of [
        [-0.14, 0.34],
        [0.1, 0.29],
        [0.3, 0.22],
      ] as [number, number][]) {
        g.add(f.cone, { color: BLUSH, top: PAPER, at: [kx, ky, 0.04], scale: [0.09, 0.14, 0.09] });
      }
    });
  },

  starfish: (s) => {
    s.add(f.ball, { color: PEBBLE, top: CREAM, at: [0, 0.14, -0.18], scale: [0.34, 0.16, 0.28] });
    s.group({ at: [0, 0.42, 0.06], turn: [-0.52, 0.08, 0.1] }, (g) => {
      g.add(f.ball, { color: 0xf9a49c, top: BLUSH, at: [0, 0, 0], scale: [0.28, 0.28, 0.2] });
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 + Math.PI / 2;
        g.add(f.drop, {
          color: 0xf79b94,
          top: BLUSH,
          at: [Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0],
          scale: [0.17, 0.32, 0.15],
          turn: [0, 0, a - Math.PI / 2],
        });
        for (const r of [0.22, 0.38] as number[]) {
          g.add(f.ball, {
            color: CREAM,
            top: SNOW,
            bare: true,
            at: [Math.cos(a) * r, Math.sin(a) * r, 0.14],
            scale: [0.055, 0.055, 0.04],
          });
        }
      }
      g.add(f.ball, { color: GOLD, top: LAMP, bare: true, at: [0, 0, 0.19], scale: [0.08, 0.08, 0.05] });
    });
  },

  dock: (s) => {
    s.add(f.pillow, { color: WATER, top: CRYSTAL, at: [0, 0.08, 0], scale: [2.72, 0.16, 2.2] });
    for (const [x, z] of [
      [-1.08, 0.92],
      [1.08, 0.92],
      [-1.08, -0.02],
      [1.08, -0.02],
      [-1.08, -0.94],
      [1.08, -0.94],
    ] as [number, number][]) {
      s.add(f.ball, { color: PALE, top: SNOW, at: [x, 0.14, z + 0.14], scale: [0.24, 0.09, 0.2] });
      s.add(f.tube, { color: BARK, top: WOOD, at: [x, 0.72, z], scale: [0.15, 1.44, 0.15] });
      s.add(f.dome, { color: CREAM, top: PAPER, at: [x, 1.42, z], scale: [0.16, 0.1, 0.16] });
      s.add(f.tube, { color: GOLD, top: LAMP, at: [x, 1.26, z], scale: [0.17, 0.07, 0.17] });
    }
    for (const x of [-0.72, 0.72] as number[]) {
      s.add(f.pillow, { color: BARK, top: WOOD, at: [x, 0.62, 0], scale: [0.18, 0.18, 2.15] });
    }
    for (let i = 0; i < 7; i++) {
      const z = -0.93 + i * 0.31;
      s.add(f.pillow, {
        color: i % 2 === 0 ? WOOD : PLANK,
        top: i % 2 === 0 ? PLANK : CREAM,
        at: [0, 0.74, z],
        scale: [2.04, 0.14, 0.27],
      });
    }
    s.add(f.pillow, { color: PLANK, top: CREAM, at: [0, 0.44, 1.12], scale: [1.56, 0.14, 0.3] });
    for (const dir of [-1, 1] as number[]) {
      for (const z of [0.46, -0.48] as number[]) {
        s.add(f.arc, {
          color: CREAM,
          top: PAPER,
          at: [dir * 1.08, 1.28, z],
          scale: [0.46, 0.26, 0.4],
          turn: [0, Math.PI / 2, Math.PI],
        });
      }
    }
    s.add(f.ring, {
      color: ROSE,
      top: BLUSH,
      at: [-1.08, 0.94, 1.08],
      scale: [0.22, 0.22, 0.42],
    });
    s.add(f.ring, {
      color: CREAM,
      top: PAPER,
      at: [-0.66, 0.85, 0.62],
      scale: [0.2, 0.2, 0.35],
      turn: [Math.PI / 2, 0, 0],
    });
    s.group({ at: [1.08, 1.48, 0.92] }, (g) => {
      g.add(f.tube, { color: SKY, top: PALE, at: [0, 0.08, 0], scale: [0.2, 0.16, 0.2] });
      g.add(f.tube, { color: LAMP, top: SNOW, glow: 1, at: [0, 0.26, 0], scale: [0.16, 0.26, 0.16] });
      g.add(f.cone, { color: ROSE, top: BLUSH, at: [0, 0.48, 0], scale: [0.26, 0.22, 0.26] });
      g.add(f.ring, { color: GOLD, top: LAMP, at: [0, 0.62, 0], scale: [0.08, 0.08, 0.22] });
    });
  },

  parasol: (s) => {
    s.add(f.pillow, { color: SKY, top: PALE, at: [-0.1, 0.06, 0.18], scale: [1.62, 0.11, 1.02] });
    for (const z of [-0.14, 0.2, 0.48] as number[]) {
      s.add(f.box, { color: CREAM, top: PAPER, bare: true, at: [-0.1, 0.11, z], scale: [1.52, 0.03, 0.12] });
    }
    s.add(f.box, { color: ROSE, top: BLUSH, bare: true, at: [-0.1, 0.11, 0.03], scale: [1.52, 0.03, 0.14] });
    s.add(f.tube, {
      color: BLUSH,
      top: PAPER,
      at: [-0.72, 0.16, 0.18],
      scale: [0.13, 0.9, 0.13],
      turn: [Math.PI / 2, 0, 0],
    });
    s.group({ at: [0.46, 0.1, 0.46] }, (g) => {
      g.add(f.taper, {
        color: CRYSTAL,
        top: SNOW,
        at: [0, 0.16, 0],
        scale: [0.14, 0.32, 0.14],
        turn: [Math.PI, 0, 0],
      });
      g.add(f.tube, { color: MINT, top: WATER, at: [0, 0.26, 0], scale: [0.12, 0.1, 0.12] });
      g.add(f.tube, {
        color: GOLD,
        top: LAMP,
        at: [0.11, 0.32, 0.04],
        scale: [0.09, 0.04, 0.09],
        turn: [0.4, 0, 0.9],
      });
      g.add(f.tube, {
        color: ROSE,
        top: BLUSH,
        at: [-0.04, 0.4, 0],
        scale: [0.03, 0.28, 0.03],
        turn: [0, 0, 0.25],
      });
    });
    s.add(f.dome, { color: CREAM, top: PAPER, at: [0.06, 0, -0.14], scale: [0.24, 0.14, 0.24] });
    s.group({ at: [0.06, 0.06, -0.14], turn: [0.08, 0, -0.14] }, (g) => {
      g.add(f.tube, { color: WOOD, top: PLANK, at: [0, 0.88, 0], scale: [0.065, 1.76, 0.065] });
      g.add(f.dome, { color: CREAM, top: PAPER, at: [0, 1.24, 0], scale: [0.92, 0.56, 0.92] });
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        g.add(f.pillow, {
          color: i % 2 === 0 ? ROSE : CREAM,
          top: i % 2 === 0 ? BLUSH : PAPER,
          at: [Math.cos(a) * 0.48, 1.48, Math.sin(a) * 0.48],
          scale: [0.42, 0.16, 0.88],
          turn: [0, -a + Math.PI / 2, 0],
        });
        g.add(f.ball, {
          color: i % 2 === 0 ? BLUSH : GOLD,
          top: PAPER,
          at: [Math.cos(a) * 0.9, 1.24, Math.sin(a) * 0.9],
          scale: [0.11, 0.11, 0.11],
        });
      }
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 1.84, 0], scale: [0.13, 0.13, 0.13] });
    });
  },

  palm: (s) => {
    s.add(f.dome, { color: CREAM, top: PAPER, at: [0, 0, 0], scale: [0.56, 0.24, 0.52] });
    s.add(f.ball, { color: BLUSH, top: PAPER, at: [0.32, 0.12, 0.3], scale: [0.13, 0.09, 0.12] });
    const trunk: [number, number, number, number][] = [
      [0, 0.26, 0.21, -0.1],
      [0.06, 0.54, 0.19, -0.14],
      [0.12, 0.82, 0.17, -0.06],
      [0.13, 1.1, 0.15, 0.06],
      [0.09, 1.38, 0.14, 0.14],
      [0.02, 1.64, 0.13, 0.08],
    ];
    for (let i = 0; i < trunk.length; i++) {
      const [x, y, r, tilt] = trunk[i]!;
      s.add(f.taper, {
        color: i % 2 === 0 ? WOOD : PLANK,
        top: PLANK,
        at: [x, y, 0],
        scale: [r, 0.34, r],
        turn: [0, 0, tilt],
      });
    }
    for (const [cx, cy, cz] of [
      [-0.14, 1.68, 0.14],
      [0.16, 1.66, 0.14],
      [0.02, 1.62, -0.14],
    ] as [number, number, number][]) {
      s.add(f.ball, { color: BARK, top: WOOD, at: [cx, cy, cz], scale: [0.16, 0.15, 0.16] });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.2;
      s.group({ at: [0, 1.82, 0], turn: [0, a, 0] }, (g) => {
        const c = i % 2 === 0 ? LEAF : MINT;
        g.add(f.pillow, {
          color: c,
          top: LEAFTOP,
          at: [0.34, 0.14, 0],
          scale: [0.64, 0.18, 0.34],
          turn: [0, 0, 0.32],
        });
        g.add(f.pillow, {
          color: c,
          top: LEAFTOP,
          at: [0.76, -0.02, 0],
          scale: [0.56, 0.15, 0.28],
          turn: [0, 0, -0.42],
        });
      });
    }
    s.add(f.drop, { color: LEAF, top: LEAFTOP, at: [0, 2.08, 0], scale: [0.14, 0.22, 0.14] });
  },

  sandcastle: (s) => {
    s.add(f.dome, { color: 0xedd0a8, top: CREAM, at: [0, 0, 0], scale: [0.96, 0.22, 0.78] });
    s.add(f.pillow, { color: 0xe6c396, top: CREAM, at: [0, 0.44, 0], scale: [0.98, 0.68, 0.68] });
    for (const x of [-0.34, -0.11, 0.11, 0.34] as number[]) {
      s.add(f.pillow, { color: 0xe6c396, top: CREAM, at: [x, 0.82, 0.26], scale: [0.18, 0.18, 0.18] });
    }
    for (const dir of [-1, 1] as number[]) {
      s.add(f.taper, { color: 0xe6c396, top: CREAM, at: [dir * 0.58, 0.46, 0.08], scale: [0.24, 0.74, 0.24] });
      s.add(f.tube, { color: 0xedd0a8, top: CREAM, at: [dir * 0.58, 0.82, 0.08], scale: [0.27, 0.12, 0.27] });
      s.add(f.cone, { color: ROSE, top: BLUSH, at: [dir * 0.58, 1.06, 0.08], scale: [0.28, 0.38, 0.28] });
      s.add(f.ball, { color: GOLD, top: LAMP, at: [dir * 0.58, 1.26, 0.08], scale: [0.07, 0.07, 0.07] });
      s.add(f.box, { color: INK, bare: true, at: [dir * 0.58, 0.54, 0.29], scale: [0.1, 0.16, 0.04] });
    }
    s.add(f.taper, { color: 0xe6c396, top: CREAM, at: [0, 0.88, -0.06], scale: [0.24, 0.46, 0.24] });
    s.add(f.cone, { color: BLUSH, top: ROSE, at: [0, 1.22, -0.06], scale: [0.26, 0.28, 0.26] });
    s.add(f.tube, { color: WOOD, top: PLANK, at: [0, 1.46, -0.06], scale: [0.036, 0.36, 0.036] });
    s.add(f.pillow, { color: SKY, top: PALE, at: [0.16, 1.54, -0.06], scale: [0.28, 0.16, 0.06] });
    s.add(f.pillow, { color: WOOD, top: BARK, at: [0, 0.34, 0.34], scale: [0.34, 0.42, 0.12] });
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.36;
      s.add(f.pillow, {
        color: i % 2 === 0 ? BLUSH : PAPER,
        top: SNOW,
        at: [Math.sin(a) * 0.24, 0.46 + Math.cos(a) * 0.14, 0.38],
        scale: [0.12, 0.22, 0.1],
        turn: [0, 0, -a],
      });
    }
    s.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0.58, 0.42], scale: [0.07, 0.07, 0.07] });
  },

  rowboat: (s) => {
    s.add(f.pillow, { color: WATER, top: CRYSTAL, at: [0, 0.05, 0], scale: [2.1, 0.1, 1.06] });
    s.add(f.ball, { color: CREAM, top: PAPER, at: [0, 0.36, 0], scale: [1.06, 0.34, 0.52] });
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.46, 0], scale: [1.86, 0.26, 0.96] });
    for (const dir of [-1, 1] as number[]) {
      s.add(f.cone, {
        color: ROSE,
        top: BLUSH,
        at: [dir * 1.02, 0.52, 0],
        scale: [0.32, 0.42, 0.36],
        turn: [0, 0, -dir * 1.38],
      });
    }
    s.add(f.ring, {
      color: CREAM,
      top: PAPER,
      at: [0, 0.58, 0],
      scale: [1.04, 0.5, 0.55],
      turn: [Math.PI / 2, 0, 0],
    });
    s.add(f.pillow, { color: PLANK, top: CREAM, at: [0, 0.44, 0], scale: [1.46, 0.14, 0.68] });
    s.add(f.pillow, { color: WOOD, top: PLANK, at: [0, 0.56, 0], scale: [0.34, 0.11, 0.88] });
    s.add(f.pillow, { color: SKY, top: PALE, at: [0, 0.65, 0], scale: [0.32, 0.12, 0.62] });
    s.add(f.heart, { color: GOLD, top: LAMP, at: [0, 0.44, 0.52], scale: [0.13, 0.13, 0.08] });
    for (const [dir, bladeColor, bladeTop] of [
      [-1, SKY, PALE],
      [1, MINT, PALE],
    ] as [number, number, number][]) {
      s.group({ at: [dir * 0.24, 0.62, 0.46], turn: [0.36, dir * 0.2, -dir * 0.92] }, (g) => {
        g.add(f.ring, { color: GOLD, top: LAMP, at: [0, 0, 0], scale: [0.09, 0.09, 0.25] });
        g.add(f.tube, { color: WOOD, top: PLANK, at: [0, 0.12, 0], scale: [0.045, 1.18, 0.045] });
        g.add(f.pillow, { color: bladeColor, top: bladeTop, at: [0, 0.72, 0], scale: [0.22, 0.36, 0.07] });
      });
    }
  },

  lighthouse: (s) => {
    s.add(f.tube, { color: STONE, top: PEBBLE, at: [0, 0.18, 0], scale: [0.78, 0.36, 0.78] });
    for (const [x, z, r] of [
      [-0.58, 0.36, 0.24],
      [0.58, 0.34, 0.26],
      [-0.46, -0.44, 0.22],
      [0.48, -0.42, 0.22],
    ] as [number, number, number][]) {
      s.add(f.pebble, { color: STONE, top: PEBBLE, at: [x, 0.18, z], scale: [r, r * 0.78, r] });
    }
    for (const [x, z] of [
      [-0.3, 0.66],
      [0.24, 0.68],
    ] as [number, number][]) {
      s.add(f.ball, { color: WATER, top: SNOW, at: [x, 0.1, z], scale: [0.22, 0.1, 0.16] });
    }
    const tiers: [number, number, number, number][] = [
      [0.54, 0.56, CREAM, PAPER],
      [0.94, 0.5, ROSE, BLUSH],
      [1.34, 0.44, CREAM, PAPER],
      [1.72, 0.39, ROSE, BLUSH],
    ];
    for (const [y, r, c, top] of tiers) {
      s.add(f.taper, { color: c, top, at: [0, y, 0], scale: [r, 0.42, r] });
    }
    s.group({ at: [0, 0.58, 0.52] }, (g) => {
      g.add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0, 0], scale: [0.42, 0.5, 0.18] });
      g.add(f.pillow, { color: SKY, top: PALE, at: [0, -0.02, 0.06], scale: [0.3, 0.38, 0.1] });
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0.08, -0.02, 0.13], scale: [0.045, 0.045, 0.045] });
      g.add(f.roof, {
        color: ROSE,
        top: BLUSH,
        at: [0, 0.24, 0.04],
        scale: [0.48, 0.18, 0.28],
        turn: [0, Math.PI / 2, 0],
      });
    });
    for (const [y, z] of [
      [1.32, 0.41],
      [1.7, 0.36],
    ] as [number, number][]) {
      s.add(f.ring, { color: GOLD, top: LAMP, at: [0, y, z], scale: [0.12, 0.12, 0.28] });
      s.add(f.ball, { color: LAMP, top: SNOW, glow: 1, at: [0, y, z - 0.02], scale: [0.1, 0.1, 0.06] });
    }
    s.add(f.taper, {
      color: STONE,
      top: PEBBLE,
      at: [0, 1.94, 0],
      scale: [0.54, 0.16, 0.54],
      turn: [Math.PI, 0, 0],
    });
    s.add(f.tube, { color: CREAM, top: PAPER, at: [0, 2.04, 0], scale: [0.56, 0.1, 0.56] });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      s.add(f.tube, {
        color: ROSE,
        top: BLUSH,
        at: [Math.cos(a) * 0.48, 2.16, Math.sin(a) * 0.48],
        scale: [0.045, 0.18, 0.045],
      });
    }
    s.add(f.ring, {
      color: CREAM,
      top: PAPER,
      at: [0, 2.24, 0],
      scale: [0.48, 0.48, 0.28],
      turn: [Math.PI / 2, 0, 0],
    });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      s.add(f.tube, {
        color: CREAM,
        top: PAPER,
        at: [Math.cos(a) * 0.3, 2.34, Math.sin(a) * 0.3],
        scale: [0.048, 0.42, 0.048],
      });
    }
    s.add(f.crystal, {
      color: LAMP,
      top: SNOW,
      glow: 1,
      at: [0, 2.34, 0],
      scale: [0.24, 0.28, 0.24],
      turn: [Math.PI, 0, 0],
    });
    s.add(f.dome, { color: DEEP, top: ROSE, at: [0, 2.52, 0], scale: [0.42, 0.28, 0.42] });
    s.add(f.ball, { color: GOLD, top: LAMP, at: [0, 2.82, 0], scale: [0.1, 0.1, 0.1] });
    s.add(f.star, { color: GOLD, top: LAMP, glow: 1, at: [0, 2.94, 0], scale: [0.11, 0.11, 0.08] });
  },

  campfire: (s) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      s.add(f.pebble, {
        color: i % 2 === 0 ? STONE : PEBBLE,
        top: CREAM,
        at: [Math.cos(a) * 0.46, 0.13, Math.sin(a) * 0.44],
        scale: [0.18, 0.14, 0.17],
        turn: [0, a, 0],
      });
    }
    s.add(f.dome, { color: 0xff8c62, top: GOLD, glow: 1, at: [0, 0.06, 0], scale: [0.36, 0.14, 0.36] });
    for (const dir of [-1, 1] as number[]) {
      s.group({ at: [0, 0.22, 0], turn: [0, dir * 0.62, dir * 0.2] }, (g) => {
        g.add(f.tube, {
          color: BARK,
          top: WOOD,
          at: [0, 0, 0],
          scale: [0.11, 0.86, 0.11],
          turn: [0, 0, Math.PI / 2],
        });
        for (const end of [-1, 1] as number[]) {
          g.add(f.tube, {
            color: PLANK,
            top: CREAM,
            at: [end * 0.43, 0, 0],
            scale: [0.09, 0.03, 0.09],
            turn: [0, 0, Math.PI / 2],
          });
        }
      });
    }
    s.add(f.drop, { color: 0xff8662, top: GOLD, glow: 1, at: [0, 0.62, 0], scale: [0.28, 0.42, 0.26] });
    s.add(f.drop, {
      color: 0xffa668,
      top: LAMP,
      glow: 1,
      at: [-0.14, 0.52, 0.08],
      scale: [0.16, 0.26, 0.16],
      turn: [0, 0, 0.28],
    });
    s.add(f.drop, {
      color: LAMP,
      top: SNOW,
      glow: 1,
      at: [0.06, 0.48, 0.12],
      scale: [0.14, 0.24, 0.14],
      turn: [0, 0, -0.18],
    });
  },

  bobber: (s) => {
    s.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0.06, 0], scale: [0.1, 0.08, 0.1] });
    s.group({ at: [0, 0.44, 0], turn: [0, 0, -0.16] }, (g) => {
      g.add(f.dome, {
        color: CREAM,
        top: PAPER,
        at: [0, 0, 0],
        scale: [0.38, 0.36, 0.38],
        turn: [Math.PI, 0, 0],
      });
      g.add(f.dome, { color: ROSE, top: BLUSH, at: [0, 0, 0], scale: [0.38, 0.36, 0.38] });
      g.add(f.ring, {
        color: GOLD,
        top: LAMP,
        at: [0, 0, 0],
        scale: [0.38, 0.38, 0.28],
        turn: [Math.PI / 2, 0, 0],
      });
      g.add(f.ball, {
        color: SNOW,
        bare: true,
        at: [-0.14, 0.16, 0.28],
        scale: [0.08, 0.12, 0.05],
        turn: [0, 0, 0.36],
      });
      g.add(f.tube, { color: CREAM, top: PAPER, at: [0, 0.44, 0], scale: [0.08, 0.24, 0.08] });
      g.add(f.ring, { color: GOLD, top: LAMP, at: [0, 0.58, 0], scale: [0.09, 0.09, 0.25] });
    });
  },

  rod: (s) => {
    s.group({ at: [-0.56, 0.08, 0], turn: [0, 0, -0.68] }, (g) => {
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0, 0], scale: [0.09, 0.09, 0.09] });
      g.add(f.tube, { color: PLANK, top: CREAM, at: [0, 0.24, 0], scale: [0.08, 0.44, 0.08] });
      g.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 0.46, 0], scale: [0.09, 0.12, 0.09] });
      g.add(f.taper, { color: SKY, top: PALE, at: [0, 1.06, 0], scale: [0.065, 1.18, 0.065] });
      g.add(f.tube, { color: SKY, top: PALE, at: [0.16, 0.48, 0], scale: [0.13, 0.16, 0.13], turn: [Math.PI / 2, 0, 0] });
      g.add(f.tube, { color: CREAM, top: PAPER, at: [0.16, 0.48, 0.09], scale: [0.09, 0.06, 0.09], turn: [Math.PI / 2, 0, 0] });
      g.add(f.pillow, { color: GOLD, top: LAMP, at: [0.22, 0.48, 0.15], scale: [0.16, 0.055, 0.055] });
      g.add(f.ball, { color: ROSE, top: BLUSH, at: [0.3, 0.48, 0.16], scale: [0.065, 0.065, 0.065] });
      for (const y of [0.88, 1.24, 1.56] as number[]) {
        g.add(f.ring, {
          color: GOLD,
          top: LAMP,
          at: [0.08, y, 0],
          scale: [0.075, 0.075, 0.22],
          turn: [0, Math.PI / 2, 0],
        });
      }
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 1.66, 0], scale: [0.065, 0.065, 0.065] });
    });
    s.add(f.tube, { color: PAPER, top: SNOW, at: [0.5, 0.88, 0], scale: [0.028, 0.88, 0.028] });
    s.add(f.dome, { color: ROSE, top: BLUSH, at: [0.5, 0.36, 0], scale: [0.14, 0.14, 0.14] });
    s.add(f.dome, {
      color: CREAM,
      top: PAPER,
      at: [0.5, 0.36, 0],
      scale: [0.14, 0.14, 0.14],
      turn: [Math.PI, 0, 0],
    });
    s.add(f.star, { color: GOLD, top: LAMP, at: [0.5, 0.16, 0], scale: [0.1, 0.1, 0.07] });
  },

  net: (s) => {
    s.group({ at: [-0.36, 0.08, 0], turn: [0, 0, -0.44] }, (g) => {
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0, 0], scale: [0.085, 0.085, 0.085] });
      g.add(f.tube, { color: WOOD, top: PLANK, at: [0, 0.44, 0], scale: [0.065, 0.86, 0.065] });
      g.add(f.tube, { color: ROSE, top: BLUSH, at: [0, 0.24, 0], scale: [0.08, 0.22, 0.08] });
      ribbon(g, [0, 0.34, 0.08], 0.42, ROSE, BLUSH);
      g.add(f.tube, { color: GOLD, top: LAMP, at: [0, 0.86, 0], scale: [0.09, 0.12, 0.09] });
      g.group({ at: [0, 1.24, 0], turn: [0.32, 0.22, 0] }, (h) => {
        h.add(f.ring, { color: SKY, top: PALE, at: [0, 0, 0], scale: [0.36, 0.4, 0.48] });
        h.add(f.dome, {
          color: PALE,
          top: SNOW,
          at: [0, 0, -0.04],
          scale: [0.34, 0.56, 0.38],
          turn: [-Math.PI / 2, 0, 0],
        });
        h.add(f.ball, { color: CREAM, top: SNOW, at: [0.06, -0.04, -0.52], scale: [0.22, 0.22, 0.22] });
        for (const z of [-0.18, -0.36] as number[]) {
          h.add(f.ring, {
            color: SKY,
            top: PALE,
            bare: true,
            at: [0, 0, z],
            scale: [0.32 + z * 0.35, 0.34 + z * 0.35, 0.16],
          });
        }
      });
    });
  },
};

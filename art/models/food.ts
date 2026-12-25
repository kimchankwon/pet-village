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

const eye = (s: Sculpt, x: number, y: number, z: number, r = 0.08) => {
  s.add(f.ball, { color: SNOW, bare: true, at: [x, y, z], scale: [r, r, r * 0.55] })
    .add(f.ball, { color: INK, bare: true, at: [x + r * 0.14, y, z + r * 0.34], scale: [r * 0.62, r * 0.66, r * 0.45] })
    .add(f.ball, { color: SNOW, bare: true, at: [x + r * 0.34, y + r * 0.25, z + r * 0.62], scale: r * 0.24 });
};

const sheen = (s: Sculpt, at: Triple, scale: Triple, turn: Triple = [0, 0, -0.35], color = SNOW) => {
  s.add(f.ball, { color, bare: true, at, scale, turn });
};

const sparkle = (s: Sculpt, at: Triple, r = 0.14, color = LAMP) => {
  s.group({ at }, (g) => {
    g.add(f.gem, { color, top: SNOW, glow: 1, scale: [r * 0.38, r, r * 0.38] })
      .add(f.gem, { color, top: SNOW, glow: 1, scale: [r, r * 0.38, r * 0.38] });
  });
};

const ribbonBow = (s: Sculpt, at: Triple, scale = 1, color = ROSE, top = BLUSH, knot = DEEP) => {
  s.group({ at, scale }, (g) => {
    for (const side of [-1, 1] as number[]) {
      g.add(f.pillow, { color, top, at: [side * 0.34, 0.08, 0], scale: [0.56, 0.36, 0.24], turn: [0, 0, side * 0.22] })
        .add(f.ball, { color: knot, bare: true, at: [side * 0.22, 0.07, 0.1], scale: [0.1, 0.05, 0.04], turn: [0, 0, side * 0.2] })
        .add(f.box, { color, top, at: [side * 0.2, -0.24, -0.02], scale: [0.18, 0.42, 0.08], turn: [0, 0, side * 0.34] });
    }
    g.add(f.pillow, { color: knot, top: color, at: [0, 0.04, 0.05], scale: [0.22, 0.22, 0.22] });
  });
};

const berry = (s: Sculpt, at: Triple, scale = 1) => {
  s.group({ at, scale }, (g) => {
    g.add(f.drop, { color: DEEP, top: ROSE, at: [0, 0.18, 0], scale: [0.18, 0.2, 0.18], turn: [Math.PI, 0, 0] });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      g.add(f.ball, { color: LEAF, top: LEAFTOP, at: [Math.cos(a) * 0.09, 0.34, Math.sin(a) * 0.09], scale: [0.09, 0.03, 0.06], turn: [0, -a, 0.25] });
    }
  });
};

export const FOOD: Record<string, (s: Sculpt) => void> = {
  fish: (s) => {
    s.group({ at: [0, 0.52, 0], turn: [0, 0, 0.08] }, (g) => {
      g.add(f.ball, { color: SKY, top: PALE, scale: [0.64, 0.44, 0.34] })
        .add(f.ball, { color: PAPER, bare: true, at: [0.06, -0.14, 0.24], scale: [0.42, 0.22, 0.16] })
        .add(f.drop, { color: SKY, top: CRYSTAL, at: [-0.66, 0.1, 0], scale: [0.16, 0.28, 0.08], turn: [0, 0, 0.72] })
        .add(f.drop, { color: SKY, top: CRYSTAL, at: [-0.66, -0.1, 0], scale: [0.16, 0.28, 0.08], turn: [0, 0, 2.42] })
        .add(f.drop, { color: WATER, top: CRYSTAL, at: [-0.04, 0.46, 0], scale: [0.14, 0.22, 0.08], turn: [0, 0, 0.35] })
        .add(f.drop, { color: WATER, top: PALE, at: [0.04, -0.06, 0.32], scale: [0.1, 0.16, 0.06], turn: [0.2, 0, 1.35] })
        .add(f.ball, { color: BLUSH, bare: true, at: [0.26, -0.06, 0.29], scale: [0.09, 0.06, 0.05] });
      for (const x of [-0.18, -0.02] as number[]) {
        g.add(f.arc, { color: PALE, bare: true, at: [x, 0.02, 0.32], scale: [0.1, 0.1, 0.06], turn: [0, 0, -Math.PI / 2] });
      }
      eye(g, 0.34, 0.09, 0.27, 0.09);
      sheen(g, [0.1, 0.28, 0.22], [0.18, 0.06, 0.05]);
    });
  },

  bait: (s) => {
    s.add(f.tube, { color: STONE, top: PEBBLE, at: [0, 0.24, 0], scale: [0.58, 0.48, 0.58] })
      .add(f.tube, { color: SKY, top: PALE, bare: true, at: [0, 0.23, 0], scale: [0.59, 0.26, 0.59] })
      .add(f.ring, { color: PEBBLE, top: SNOW, at: [0, 0.48, 0], scale: [0.58, 0.58, 0.36], turn: [Math.PI / 2, 0, 0] })
      .add(f.tube, { color: BARK, top: WOOD, at: [0, 0.45, 0], scale: [0.5, 0.08, 0.5] })
      .add(f.tube, { color: PEBBLE, top: SNOW, at: [-0.36, 0.66, -0.26], scale: [0.46, 0.06, 0.46], turn: [0.95, 0.2, 0.45] })
      .add(f.ring, { color: STONE, at: [-0.36, 0.66, -0.26], scale: [0.46, 0.46, 0.24], turn: [2.52, 0.2, 0.45] });
    const pts: Triple[] = [
      [-0.24, 0.53, 0.14],
      [-0.08, 0.57, 0.22],
      [0.12, 0.56, 0.16],
      [0.24, 0.62, 0.02],
      [0.22, 0.74, -0.06],
      [0.14, 0.84, 0.04],
    ];
    for (let i = 0; i < pts.length; i++) {
      s.add(f.ball, { color: i === 2 ? BLUSH : ROSE, top: BLUSH, at: pts[i], scale: i === pts.length - 1 ? 0.11 : 0.095 });
    }
    s.add(f.ball, { color: INK, bare: true, at: [0.18, 0.87, 0.14], scale: 0.028 })
      .add(f.ball, { color: INK, bare: true, at: [0.09, 0.86, 0.14], scale: 0.028 });
  },

  cookie: (s) => {
    s.group({ at: [0, 0.58, 0], turn: [-0.35, 0.12, -0.08] }, (g) => {
      g.add(f.tube, { color: WOOD, top: PLANK, scale: [0.62, 0.22, 0.62], turn: [Math.PI / 2, 0, 0] })
        .add(f.ball, { color: PLANK, top: CREAM, scale: [0.6, 0.6, 0.18] });
      for (const [x, y, r] of [
        [-0.24, 0.2, 0.1],
        [0.22, 0.22, 0.09],
        [0.02, 0.02, 0.11],
        [-0.28, -0.18, 0.09],
        [0.24, -0.18, 0.1],
        [-0.02, -0.32, 0.08],
      ] as Triple[]) {
        g.add(f.pebble, { color: DEEP, top: ROSE, at: [x, y, 0.15], scale: [r, r, r * 0.7] });
      }
      g.add(f.heart, { color: ROSE, top: BLUSH, at: [0.02, 0.34, 0.16], scale: 0.11 });
      sheen(g, [-0.18, 0.38, 0.16], [0.14, 0.05, 0.04], [0, 0, 0.3]);
    });
  },

  muffin: (s) => {
    s.add(f.taper, { color: ROSE, top: BLUSH, at: [0, 0.28, 0], scale: [0.46, 0.56, 0.46], turn: [Math.PI, 0, 0] });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      s.add(f.stick, { color: PAPER, bare: true, at: [Math.cos(a) * 0.38, 0.28, Math.sin(a) * 0.38], scale: [0.032, 0.52, 0.032], turn: [Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28] });
    }
    s.add(f.dome, { color: PLANK, top: CREAM, at: [0, 0.46, 0], scale: [0.56, 0.48, 0.56] })
      .add(f.ball, { color: PAPER, top: SNOW, at: [0, 0.88, 0], scale: [0.34, 0.18, 0.34] })
      .add(f.drop, { color: BLUSH, top: SNOW, at: [0, 1.04, 0], scale: [0.18, 0.18, 0.18] })
      .add(f.heart, { color: DEEP, top: ROSE, at: [0, 1.18, 0.06], scale: 0.12 });
    for (const [x, y, z, col] of [
      [-0.28, 0.72, 0.32, ROSE],
      [0.26, 0.74, 0.3, SKY],
      [0.02, 0.82, 0.36, GOLD],
      [-0.14, 0.84, 0.24, MINT],
    ] as [number, number, number, number][]) {
      s.add(f.ball, { color: col, bare: true, at: [x, y, z], scale: [0.06, 0.04, 0.05] });
    }
  },

  popsicle: (s) => {
    s.group({ at: [0, 0.78, 0], turn: [0, 0, -0.22] }, (g) => {
      g.add(f.pillow, { color: PLANK, top: CREAM, at: [0, -0.56, 0], scale: [0.14, 0.44, 0.08] })
        .add(f.pillow, { color: SKY, top: PALE, at: [0, -0.14, 0], scale: [0.56, 0.36, 0.24] })
        .add(f.pillow, { color: CREAM, top: PAPER, at: [0, 0.1, 0], scale: [0.56, 0.22, 0.24] })
        .add(f.pillow, { color: ROSE, top: BLUSH, at: [-0.05, 0.34, 0], scale: [0.46, 0.34, 0.24] })
        .add(f.ball, { color: ROSE, top: BLUSH, at: [-0.14, 0.48, 0], scale: [0.16, 0.15, 0.12] })
        .add(f.ball, { color: BLUSH, top: SNOW, at: [0.18, 0.28, 0.02], scale: [0.11, 0.08, 0.11] })
        .add(f.pillow, { color: PALE, bare: true, at: [-0.14, 0.08, 0.12], scale: [0.09, 0.56, 0.04] })
        .add(f.pillow, { color: PALE, bare: true, at: [0.1, 0.04, 0.12], scale: [0.09, 0.48, 0.04] })
        .add(f.drop, { color: SKY, top: CRYSTAL, at: [0.24, -0.36, 0.08], scale: [0.06, 0.1, 0.06] });
      sheen(g, [-0.18, 0.36, 0.13], [0.07, 0.12, 0.03], [0, 0, 0.1]);
    });
  },

  candy: (s) => {
    s.group({ at: [0, 0.46, 0], turn: [0, 0, 0.28] }, (g) => {
      g.add(f.ball, { color: ROSE, top: BLUSH, scale: [0.46, 0.36, 0.34] })
        .add(f.tube, { color: PAPER, bare: true, scale: [0.37, 0.14, 0.35], turn: [0, 0, Math.PI / 2] })
        .add(f.tube, { color: SKY, bare: true, at: [0.18, 0, 0], scale: [0.33, 0.08, 0.31], turn: [0, 0, Math.PI / 2] })
        .add(f.tube, { color: SKY, bare: true, at: [-0.18, 0, 0], scale: [0.33, 0.08, 0.31], turn: [0, 0, Math.PI / 2] });
      for (const side of [-1, 1] as number[]) {
        g.add(f.taper, { color: BLUSH, top: SNOW, at: [side * 0.62, 0, 0], scale: [0.24, 0.36, 0.18], turn: [0, 0, side * (Math.PI / 2)] })
          .add(f.ring, { color: GOLD, at: [side * 0.44, 0, 0], scale: [0.12, 0.12, 0.16], turn: [0, Math.PI / 2, 0] });
      }
      g.add(f.star, { color: GOLD, top: LAMP, at: [0, 0, 0.34], scale: 0.13 });
      sheen(g, [-0.12, 0.2, 0.26], [0.14, 0.06, 0.04], [0, 0, 0.25]);
    });
  },

  toast: (s) => {
    s.group({ at: [0, 0.56, 0], turn: [-0.22, 0, 0.06] }, (g) => {
      g.add(f.pillow, { color: WOOD, top: PLANK, at: [0, -0.06, 0], scale: [0.92, 0.84, 0.28] })
        .add(f.pillow, { color: WOOD, top: PLANK, at: [0, 0.36, 0], scale: [1.02, 0.34, 0.29] })
        .add(f.pillow, { color: CREAM, top: PAPER, bare: true, at: [0, -0.06, 0.03], scale: [0.76, 0.68, 0.26] })
        .add(f.pillow, { color: CREAM, top: PAPER, bare: true, at: [0, 0.32, 0.03], scale: [0.84, 0.26, 0.27] })
        .add(f.heart, { color: DEEP, top: ROSE, at: [0, 0.06, 0.16], scale: [0.34, 0.34, 0.24] })
        .add(f.pillow, { color: GOLD, top: LAMP, at: [0.18, 0.14, 0.22], scale: [0.22, 0.18, 0.08], turn: [0, 0, -0.25] });
      sheen(g, [-0.1, 0.18, 0.23], [0.09, 0.05, 0.03], [0, 0, 0.35]);
      sheen(g, [0.16, 0.19, 0.27], [0.07, 0.035, 0.02], [0, 0, -0.2]);
    });
  },

  macaron: (s) => {
    const shell = (y: number, col: number, top: number, cream: number, rot: number, dx: number) => {
      s.group({ at: [dx, y, 0], turn: [0, 0, rot] }, (g) => {
        g.add(f.ball, { color: col, top, at: [0, -0.1, 0], scale: [0.54, 0.16, 0.54] })
          .add(f.tube, { color: cream, top: SNOW, at: [0, 0, 0], scale: [0.52, 0.14, 0.52] })
          .add(f.ball, { color: col, top, at: [0, 0.11, 0], scale: [0.54, 0.18, 0.54] });
        sheen(g, [-0.18, 0.23, 0.24], [0.14, 0.04, 0.05], [0.2, 0, 0.25]);
      });
    };
    shell(0.24, SKY, PALE, CREAM, 0.03, -0.02);
    shell(0.68, ROSE, BLUSH, PAPER, -0.1, 0.05);
    s.add(f.heart, { color: GOLD, top: LAMP, at: [0.08, 0.98, 0.08], scale: 0.13, turn: [0, 0, -0.1] });
  },

  heart: (s) => {
    s.group({ at: [0, 0.56, 0], turn: [0, 0.08, -0.08] }, (g) => {
      g.add(f.heart, { color: DEEP, top: ROSE, scale: [0.58, 0.58, 1.05] })
        .add(f.heart, { color: BLUSH, bare: true, at: [0, 0.06, 0.19], scale: [0.36, 0.36, 0.35] })
        .add(f.crystal, { color: CRYSTAL, top: SNOW, at: [0, -0.02, 0.28], scale: [0.14, 0.16, 0.1] });
      sheen(g, [-0.26, 0.24, 0.24], [0.13, 0.08, 0.05], [0, 0, 0.55]);
      sheen(g, [-0.14, 0.32, 0.25], [0.05, 0.04, 0.03]);
      sparkle(g, [0.46, 0.42, 0.18], 0.14);
      sparkle(g, [-0.48, -0.18, 0.14], 0.1, CRYSTAL);
    });
  },

  coin: (s) => {
    s.group({ at: [0, 0.56, 0], turn: [0, 0.18, -0.06] }, (g) => {
      g.add(f.tube, { color: GOLD, top: LAMP, scale: [0.56, 0.16, 0.56], turn: [Math.PI / 2, 0, 0] })
        .add(f.ring, { color: GOLD, top: SNOW, at: [0, 0, 0.06], scale: [0.48, 0.48, 0.22] })
        .add(f.ring, { color: GOLD, top: SNOW, at: [0, 0, -0.06], scale: [0.48, 0.48, 0.22] })
        .add(f.crystal, { color: LAMP, top: SNOW, at: [0, 0.02, 0.1], scale: [0.28, 0.3, 0.12] })
        .add(f.gem, { color: ROSE, top: BLUSH, bare: true, at: [0, 0.04, 0.15], scale: [0.1, 0.12, 0.05] });
      sheen(g, [-0.22, 0.28, 0.1], [0.14, 0.05, 0.03], [0, 0, 0.55]);
      sparkle(g, [0.46, 0.4, 0.14], 0.13);
    });
  },

  cake: (s) => {
    s.group({ at: [0, 0, 0], turn: [0, -0.32, 0] }, (g) => {
      g.add(f.roof, { color: CREAM, top: PAPER, at: [0, 0.36, 0], scale: [0.84, 0.72, 0.96], turn: [Math.PI / 2, 0, 0] })
        .add(f.box, { color: CREAM, top: PLANK, at: [0, 0.14, 0], scale: [0.78, 0.24, 0.88] })
        .add(f.box, { color: ROSE, top: BLUSH, bare: true, at: [0, 0.3, 0], scale: [0.8, 0.11, 0.9] })
        .add(f.box, { color: CREAM, top: PAPER, at: [0, 0.46, 0], scale: [0.78, 0.22, 0.88] })
        .add(f.box, { color: PAPER, top: SNOW, at: [0, 0.62, 0], scale: [0.84, 0.14, 0.94] })
        .add(f.box, { color: PAPER, top: SNOW, at: [0, 0.34, -0.44], scale: [0.84, 0.66, 0.14] });
      for (const x of [-0.28, 0, 0.28] as number[]) {
        g.add(f.ball, { color: SNOW, top: CREAM, at: [x, 0.72, -0.36], scale: [0.16, 0.14, 0.16] });
      }
      berry(g, [0, 0.74, 0.04], 1.15);
      g.add(f.ball, { color: DEEP, top: ROSE, bare: true, at: [-0.2, 0.3, 0.46], scale: [0.09, 0.06, 0.04] })
        .add(f.ball, { color: DEEP, top: ROSE, bare: true, at: [0.22, 0.3, 0.46], scale: [0.09, 0.06, 0.04] });
    });
  },

  onigiri: (s) => {
    s.group({ at: [0, 0.04, 0], turn: [0, 0, 0.04] }, (g) => {
      g.add(f.ball, { color: PAPER, top: SNOW, at: [-0.26, 0.32, 0], scale: [0.34, 0.34, 0.28] })
        .add(f.ball, { color: PAPER, top: SNOW, at: [0.26, 0.32, 0], scale: [0.34, 0.34, 0.28] })
        .add(f.ball, { color: PAPER, top: SNOW, at: [0, 0.72, 0], scale: [0.34, 0.34, 0.28] })
        .add(f.pillow, { color: PAPER, top: SNOW, at: [0, 0.44, 0], scale: [0.68, 0.56, 0.5] })
        .add(f.pillow, { color: INK, top: 0x5c4f6b, at: [0, 0.22, 0.02], scale: [0.46, 0.44, 0.54] })
        .add(f.ball, { color: DEEP, top: ROSE, at: [0, 0.72, 0.2], scale: [0.16, 0.14, 0.1] });
      for (const [x, y] of [
        [-0.24, 0.54],
        [0.24, 0.56],
        [-0.14, 0.66],
        [0.16, 0.68],
      ] as [number, number][]) {
        g.add(f.ball, { color: STONE, bare: true, at: [x, y, 0.27], scale: [0.035, 0.025, 0.02] });
      }
    });
  },

  ramen: (s) => {
    s.add(f.tube, { color: DEEP, top: ROSE, at: [0, 0.06, 0], scale: [0.42, 0.12, 0.42] })
      .add(f.dome, { color: ROSE, top: BLUSH, at: [0, 0.56, 0], scale: [0.76, 0.52, 0.76], turn: [Math.PI, 0, 0] })
      .add(f.ring, { color: PAPER, top: SNOW, at: [0, 0.56, 0], scale: [0.74, 0.74, 0.26], turn: [Math.PI / 2, 0, 0] })
      .add(f.tube, { color: PLANK, top: GOLD, at: [0, 0.54, 0], scale: [0.68, 0.06, 0.68] });
    for (let i = 0; i < 4; i++) {
      s.add(f.arc, { color: CREAM, top: LAMP, at: [-0.2 + i * 0.12, 0.56, 0.12 - (i % 2) * 0.14], scale: [0.22, 0.14, 0.14], turn: [0.4, i * 0.6, 0] });
    }
    s.add(f.ball, { color: SNOW, top: PAPER, at: [0.22, 0.62, 0.12], scale: [0.22, 0.09, 0.18], turn: [0.15, 0.2, 0] })
      .add(f.ball, { color: GOLD, top: LAMP, at: [0.22, 0.67, 0.12], scale: [0.11, 0.08, 0.11] })
      .add(f.tube, { color: PAPER, top: SNOW, at: [-0.24, 0.64, -0.06], scale: [0.17, 0.08, 0.17], turn: [0.35, 0, -0.2] })
      .add(f.ring, { color: ROSE, bare: true, at: [-0.25, 0.68, -0.05], scale: [0.09, 0.09, 0.06], turn: [1.9, 0, -0.2] })
      .add(f.box, { color: INK, top: 0x5c4f6b, at: [-0.34, 0.72, -0.32], scale: [0.32, 0.34, 0.05], turn: [-0.25, 0.2, 0.15] })
      .add(f.stick, { color: WOOD, top: PLANK, at: [0.36, 0.74, -0.1], scale: [0.032, 1.05, 0.032], turn: [0.12, 0, 1.24] })
      .add(f.stick, { color: WOOD, top: PLANK, at: [0.38, 0.8, -0.16], scale: [0.032, 1.05, 0.032], turn: [0.18, 0, 1.15] });
  },

  tangerine: (s) => {
    const orange = 0xffa652;
    const orangeTop = 0xffcf7a;
    s.add(f.ball, { color: orange, top: orangeTop, at: [-0.22, 0.42, 0.04], scale: [0.46, 0.42, 0.44] })
      .add(f.ball, { color: LEAF, at: [-0.22, 0.82, 0.04], scale: [0.09, 0.05, 0.09] })
      .add(f.stick, { color: BARK, at: [-0.22, 0.9, 0.04], scale: [0.03, 0.14, 0.03], turn: [0, 0, 0.15] })
      .add(f.drop, { color: LEAF, top: LEAFTOP, at: [-0.02, 0.94, 0.06], scale: [0.12, 0.22, 0.05], turn: [0.1, 0, -1.05] })
      .add(f.ball, { color: orange, top: orangeTop, at: [0.34, 0.32, 0.18], scale: [0.36, 0.32, 0.34] })
      .add(f.ball, { color: LEAF, at: [0.34, 0.63, 0.18], scale: [0.07, 0.04, 0.07] });
    sheen(s, [-0.36, 0.58, 0.36], [0.12, 0.07, 0.04], [0, 0, 0.4]);
    sheen(s, [0.24, 0.44, 0.44], [0.09, 0.05, 0.03], [0, 0, 0.4]);
  },

  cocoa: (s) => {
    s.add(f.tube, { color: ROSE, top: BLUSH, at: [-0.06, 0.42, 0], scale: [0.48, 0.84, 0.48] })
      .add(f.ring, { color: PAPER, top: SNOW, at: [-0.06, 0.84, 0], scale: [0.46, 0.46, 0.26], turn: [Math.PI / 2, 0, 0] })
      .add(f.arc, { color: ROSE, top: BLUSH, at: [0.42, 0.46, 0], scale: [0.26, 0.26, 0.24], turn: [0, 0, -Math.PI / 2] })
      .add(f.tube, { color: BARK, top: WOOD, at: [-0.06, 0.8, 0], scale: [0.42, 0.06, 0.42] })
      .add(f.heart, { color: PAPER, top: SNOW, bare: true, at: [-0.06, 0.42, 0.48], scale: [0.2, 0.2, 0.12] });
    for (const [x, y, z, r] of [
      [-0.22, 0.88, 0.1, 0.14],
      [0.08, 0.9, 0.12, 0.14],
      [-0.08, 0.92, -0.14, 0.13],
    ] as [number, number, number, number][]) {
      s.add(f.pillow, { color: PAPER, top: SNOW, at: [x, y, z], scale: [r * 1.4, r, r * 1.2], turn: [0.2, r * 4, 0.15] });
    }
    s.add(f.stick, { color: ROSE, top: SNOW, at: [0.16, 1.02, -0.06], scale: [0.04, 0.36, 0.04], turn: [0, 0, -0.35] })
      .add(f.ball, { color: SNOW, bare: true, at: [-0.14, 1.16, 0], scale: [0.08, 0.11, 0.08] })
      .add(f.ball, { color: SNOW, bare: true, at: [-0.06, 1.3, 0], scale: [0.06, 0.08, 0.06] });
  },

  dumplings: (s) => {
    s.add(f.tube, { color: WOOD, top: PLANK, at: [0, 0.22, 0], scale: [0.76, 0.44, 0.76] })
      .add(f.ring, { color: PLANK, top: CREAM, at: [0, 0.44, 0], scale: [0.76, 0.76, 0.28], turn: [Math.PI / 2, 0, 0] })
      .add(f.tube, { color: LEAF, top: LEAFTOP, at: [0, 0.4, 0], scale: [0.68, 0.05, 0.68] });
    for (const [x, z] of [
      [-0.26, 0.16],
      [0.26, 0.16],
      [0, -0.22],
    ] as [number, number][]) {
      s.add(f.ball, { color: CREAM, top: SNOW, at: [x, 0.56, z], scale: [0.28, 0.24, 0.28] })
        .add(f.drop, { color: PAPER, top: SNOW, at: [x, 0.76, z], scale: [0.1, 0.1, 0.1] });
    }
    s.add(f.ball, { color: SNOW, bare: true, at: [-0.14, 1.0, 0], scale: [0.07, 0.09, 0.07] })
      .add(f.ball, { color: SNOW, bare: true, at: [0.12, 1.08, -0.06], scale: [0.08, 0.1, 0.08] });
  },

  pudding: (s) => {
    s.add(f.tube, { color: PALE, top: SNOW, at: [0, 0.06, 0], scale: [0.7, 0.1, 0.7] })
      .add(f.ring, { color: PAPER, top: SNOW, at: [0, 0.09, 0], scale: [0.68, 0.68, 0.2], turn: [Math.PI / 2, 0, 0] })
      .add(f.taper, { color: GOLD, top: LAMP, at: [0, 0.36, 0], scale: [0.5, 0.52, 0.5] })
      .add(f.dome, { color: BARK, top: WOOD, at: [0, 0.54, 0], scale: [0.35, 0.16, 0.35] });
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 + 0.3;
      s.add(f.drop, { color: BARK, top: WOOD, at: [Math.cos(a) * 0.33, 0.48, Math.sin(a) * 0.33], scale: [0.07, 0.12, 0.07], turn: [Math.PI, 0, 0] });
    }
    s.add(f.ball, { color: PAPER, top: SNOW, at: [0, 0.72, 0], scale: [0.18, 0.1, 0.18] })
      .add(f.ball, { color: DEEP, top: ROSE, at: [0, 0.86, 0.02], scale: 0.13 })
      .add(f.arc, { color: LEAF, at: [0.08, 0.98, 0.02], scale: [0.12, 0.12, 0.08], turn: [0, 0, 0.4] });
    sheen(s, [-0.04, 0.91, 0.13], [0.04, 0.03, 0.02]);
  },

  watermelon: (s) => {
    s.group({ at: [0, 0.5, 0], turn: [0, 0.15, -0.08] }, (g) => {
      g.add(f.arc, { color: LEAF, top: LEAFTOP, at: [0, 0.06, 0], scale: [0.64, 0.64, 0.72], turn: [0, 0, Math.PI] })
        .add(f.arc, { color: PAPER, top: SNOW, at: [0, 0.08, 0], scale: [0.54, 0.54, 0.7], turn: [0, 0, Math.PI] })
        .add(f.roof, { color: DEEP, top: ROSE, at: [0, 0.54, 0], scale: [1.08, 0.88, 0.28], turn: [Math.PI, 0, 0] })
        .add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.04, 0], scale: [0.96, 0.36, 0.26] });
      for (const [x, y] of [
        [-0.28, 0.02],
        [0, 0.12],
        [0.28, 0.02],
        [-0.14, -0.14],
        [0.14, -0.14],
      ] as [number, number][]) {
        g.add(f.drop, { color: INK, bare: true, at: [x, y, 0.14], scale: [0.045, 0.07, 0.03] });
      }
      sheen(g, [-0.18, 0.24, 0.14], [0.16, 0.05, 0.03], [0, 0, 0.3]);
    });
  },

  'oceanfish-common': (s) => {
    s.group({ at: [0, 0.44, 0] }, (g) => {
      g.add(f.ball, { color: SKY, top: PEBBLE, scale: [0.56, 0.34, 0.24] })
        .add(f.ball, { color: PAPER, bare: true, at: [0.06, -0.1, 0.18], scale: [0.38, 0.16, 0.12] })
        .add(f.drop, { color: STONE, top: PALE, at: [-0.62, 0.09, 0], scale: [0.14, 0.24, 0.06], turn: [0, 0, 0.7] })
        .add(f.drop, { color: STONE, top: PALE, at: [-0.62, -0.09, 0], scale: [0.14, 0.24, 0.06], turn: [0, 0, 2.44] })
        .add(f.drop, { color: SKY, top: CRYSTAL, at: [-0.04, 0.36, 0], scale: [0.14, 0.2, 0.06], turn: [0, 0, 0.45] })
        .add(f.drop, { color: PALE, top: SNOW, at: [0.02, -0.04, 0.24], scale: [0.09, 0.14, 0.05], turn: [0.2, 0, 1.3] });
      eye(g, 0.3, 0.07, 0.19, 0.08);
      sheen(g, [0.02, 0.2, 0.18], [0.18, 0.05, 0.04]);
    });
  },

  'oceanfish-uncommon': (s) => {
    const coral = 0xf48a7e;
    s.group({ at: [0, 0.48, 0] }, (g) => {
      g.add(f.ball, { color: coral, top: BLUSH, scale: [0.48, 0.44, 0.28] })
        .add(f.tube, { color: CREAM, bare: true, at: [0.04, 0, 0], scale: [0.43, 0.14, 0.29], turn: [0, 0, Math.PI / 2] })
        .add(f.tube, { color: CREAM, bare: true, at: [-0.22, 0, 0], scale: [0.36, 0.1, 0.25], turn: [0, 0, Math.PI / 2] })
        .add(f.drop, { color: GOLD, top: LAMP, at: [-0.56, 0, 0], scale: [0.16, 0.3, 0.06], turn: [0, 0, Math.PI / 2] })
        .add(f.drop, { color: GOLD, top: LAMP, at: [-0.04, 0.46, 0], scale: [0.18, 0.22, 0.06], turn: [0, 0, 0.25] })
        .add(f.drop, { color: GOLD, top: LAMP, at: [-0.06, -0.44, 0], scale: [0.14, 0.18, 0.06], turn: [0, 0, 2.8] })
        .add(f.drop, { color: BLUSH, top: SNOW, at: [0.06, -0.06, 0.28], scale: [0.1, 0.16, 0.05], turn: [0.25, 0, 1.35] });
      eye(g, 0.26, 0.1, 0.22, 0.085);
    });
  },

  'oceanfish-rare': (s) => {
    s.group({ at: [0, 0.5, 0] }, (g) => {
      g.add(f.ball, { color: LILAC, top: CRYSTAL, scale: [0.54, 0.36, 0.28] })
        .add(f.crystal, { color: CRYSTAL, top: SNOW, at: [-0.66, 0.14, 0], scale: [0.18, 0.26, 0.07], turn: [0, 0, 0.9] })
        .add(f.crystal, { color: ROSE, top: BLUSH, at: [-0.66, -0.14, 0], scale: [0.18, 0.26, 0.07], turn: [0, 0, 2.25] })
        .add(f.crystal, { color: CRYSTAL, top: SNOW, at: [-0.04, 0.44, 0], scale: [0.16, 0.24, 0.07], turn: [0, 0, 0.35] })
        .add(f.crystal, { color: BLUSH, top: SNOW, at: [0.02, -0.06, 0.28], scale: [0.1, 0.16, 0.05], turn: [0.2, 0, 1.3] })
        .add(f.gem, { color: LAMP, top: SNOW, bare: true, at: [-0.12, 0.04, 0.27], scale: [0.09, 0.11, 0.04] });
      eye(g, 0.28, 0.08, 0.23, 0.085);
      sparkle(g, [0.44, 0.4, 0.16], 0.13);
      sparkle(g, [-0.54, 0.42, 0.12], 0.1, CRYSTAL);
    });
  },

  'oceanfish-moon': (s) => {
    s.group({ at: [0, 0.54, 0] }, (g) => {
      g.add(f.arc, { color: CREAM, top: LAMP, at: [0.04, 0, 0], scale: [0.48, 0.48, 0.58], turn: [0, 0, -Math.PI / 2] })
        .add(f.ball, { color: CREAM, top: SNOW, at: [0.16, 0, 0], scale: [0.36, 0.36, 0.24] })
        .add(f.drop, { color: GOLD, top: LAMP, at: [-0.42, 0.22, 0], scale: [0.12, 0.24, 0.06], turn: [0, 0, 0.7] })
        .add(f.drop, { color: GOLD, top: LAMP, at: [-0.42, -0.22, 0], scale: [0.12, 0.24, 0.06], turn: [0, 0, 2.44] })
        .add(f.drop, { color: PALE, top: SNOW, at: [0.08, -0.06, 0.25], scale: [0.09, 0.15, 0.05], turn: [0.2, 0, 1.3] })
        .add(f.star, { color: GOLD, top: LAMP, bare: true, at: [0.02, 0.02, 0.25], scale: 0.1 });
      eye(g, 0.28, 0.1, 0.21, 0.08);
      sparkle(g, [-0.28, 0.46, 0.12], 0.11);
    });
  },

  'oceanfish-star': (s) => {
    s.group({ at: [0, 0.48, 0] }, (g) => {
      g.add(f.ball, { color: LILAC, top: PALE, scale: [0.5, 0.4, 0.26] })
        .add(f.drop, { color: ROSE, top: BLUSH, at: [-0.58, 0.1, 0], scale: [0.14, 0.24, 0.06], turn: [0, 0, 0.8] })
        .add(f.drop, { color: ROSE, top: BLUSH, at: [-0.58, -0.1, 0], scale: [0.14, 0.24, 0.06], turn: [0, 0, 2.34] })
        .add(f.star, { color: GOLD, top: LAMP, at: [-0.04, 0.42, 0], scale: 0.14 })
        .add(f.star, { color: LAMP, top: SNOW, bare: true, at: [-0.14, 0.08, 0.25], scale: 0.12 })
        .add(f.star, { color: BLUSH, top: SNOW, bare: true, at: [0.02, -0.14, 0.24], scale: 0.09 })
        .add(f.drop, { color: LILAC, top: SNOW, at: [0.06, -0.02, 0.26], scale: [0.09, 0.14, 0.05], turn: [0.2, 0, 1.3] });
      eye(g, 0.28, 0.09, 0.21, 0.08);
    });
  },

  'oceanfish-ribbon': (s) => {
    s.group({ at: [0, 0.44, 0] }, (g) => {
      const segs: [number, number, number][] = [
        [0.44, 0.04, 0.26],
        [0.16, 0.1, 0.23],
        [-0.12, -0.04, 0.2],
        [-0.38, 0.06, 0.17],
        [-0.62, -0.06, 0.14],
      ];
      for (const [x, y, r] of segs) {
        g.add(f.ball, { color: ROSE, top: BLUSH, at: [x, y, 0], scale: [r * 1.15, r * 0.9, r * 0.72] });
      }
      g.add(f.drop, { color: DEEP, top: ROSE, at: [-0.84, 0.02, 0], scale: [0.14, 0.28, 0.06], turn: [0, 0, 1.3] })
        .add(f.drop, { color: BLUSH, top: SNOW, at: [0.14, 0.34, 0], scale: [0.12, 0.22, 0.05], turn: [0, 0, 0.4] })
        .add(f.drop, { color: BLUSH, top: SNOW, at: [-0.26, 0.24, 0], scale: [0.1, 0.2, 0.05], turn: [0, 0, 0.6] })
        .add(f.ball, { color: GOLD, top: LAMP, at: [0.34, 0.28, 0], scale: 0.07 });
      eye(g, 0.54, 0.1, 0.16, 0.075);
    });
  },

  paperball: (s) => {
    s.group({ at: [0, 0.48, 0] }, (g) => {
      const blobs: [Triple, Triple, Triple][] = [
        [[0, 0, 0], [0.44, 0.42, 0.42], [0.2, 0.4, 0.1]],
        [[-0.2, 0.18, 0.14], [0.28, 0.24, 0.24], [0.7, 0.2, 0.5]],
        [[0.22, 0.14, 0.12], [0.26, 0.26, 0.22], [-0.4, 0.8, 0.2]],
        [[0.04, -0.18, 0.18], [0.28, 0.22, 0.24], [0.3, -0.5, 0.8]],
        [[-0.18, -0.12, -0.14], [0.26, 0.24, 0.24], [0.9, 0.1, -0.3]],
        [[0.18, -0.1, -0.16], [0.25, 0.24, 0.24], [-0.2, 0.6, 0.7]],
        [[0, 0.26, -0.06], [0.24, 0.2, 0.24], [0.5, 0.3, -0.4]],
      ];
      for (const [at, scale, turn] of blobs) {
        g.add(f.pebble, { color: PALE, top: SNOW, at, scale, turn });
      }
      g.add(f.box, { color: SKY, bare: true, at: [-0.04, 0.06, 0.36], scale: [0.34, 0.04, 0.04], turn: [0, 0, 0.35] })
        .add(f.box, { color: ROSE, bare: true, at: [0.06, -0.08, 0.37], scale: [0.28, 0.04, 0.04], turn: [0, 0, -0.25] });
    });
  },

  bin: (s) => {
    s.add(f.taper, { color: PALE, top: PAPER, at: [0, 0.54, 0], scale: [0.64, 1.08, 0.64], turn: [Math.PI, 0, 0] })
      .add(f.tube, { color: INK, top: STONE, at: [0, 1.02, 0], scale: [0.56, 0.08, 0.56] })
      .add(f.ring, { color: ROSE, top: BLUSH, at: [0, 1.08, 0], scale: [0.64, 0.64, 0.42], turn: [Math.PI / 2, 0, 0] })
      .add(f.ring, { color: STONE, top: PEBBLE, at: [0, 0.06, 0], scale: [0.44, 0.44, 0.22], turn: [Math.PI / 2, 0, 0] })
      .add(f.heart, { color: ROSE, top: BLUSH, bare: true, at: [0, 0.56, 0.54], scale: [0.2, 0.2, 0.1] });
    for (const side of [-1, 1] as number[]) {
      s.add(f.stick, { color: SKY, bare: true, at: [side * 0.36, 0.54, 0.4], scale: [0.04, 0.72, 0.04], turn: [0.16, 0, -side * 0.16] });
    }
    s.add(f.pebble, { color: PAPER, top: SNOW, at: [-0.14, 1.08, -0.06], scale: 0.16 })
      .add(f.pebble, { color: CREAM, top: SNOW, at: [0.18, 1.06, 0.04], scale: 0.14 });
  },

  'catch-bowl': (s) => {
    s.add(f.tube, { color: SKY, top: PALE, at: [0, 0.06, 0], scale: [0.64, 0.12, 0.48] })
      .add(f.dome, { color: ROSE, top: BLUSH, at: [0, 0.56, 0], scale: [1.34, 0.52, 0.86], turn: [Math.PI, 0, 0] })
      .add(f.tube, { color: PAPER, top: SNOW, at: [0, 0.52, 0], scale: [1.22, 0.06, 0.76] })
      .add(f.ring, { color: BLUSH, top: SNOW, at: [0, 0.56, 0], scale: [1.32, 0.84, 0.38], turn: [Math.PI / 2, 0, 0] })
      .add(f.heart, { color: SNOW, bare: true, at: [0, 0.26, 0.76], scale: [0.16, 0.16, 0.08] })
      .add(f.star, { color: LAMP, bare: true, at: [-0.52, 0.3, 0.66], scale: 0.1 })
      .add(f.star, { color: LAMP, bare: true, at: [0.52, 0.3, 0.66], scale: 0.1 });
    sheen(s, [-0.62, 0.44, 0.64], [0.22, 0.05, 0.04], [0, 0, 0.1]);
  },

  'music-note-crotchet': (s) => {
    s.group({ at: [0, 0.06, 0], turn: [0, 0, -0.06] }, (g) => {
      g.add(f.ball, { color: DEEP, top: ROSE, at: [-0.14, 0.26, 0], scale: [0.34, 0.26, 0.22], turn: [0, 0, 0.34] })
        .add(f.pillow, { color: ROSE, top: BLUSH, at: [0.14, 0.74, 0], scale: [0.16, 0.96, 0.16] })
        .add(f.ball, { color: BLUSH, top: SNOW, at: [0.14, 1.2, 0], scale: 0.09 })
        .add(f.heart, { color: BLUSH, bare: true, at: [-0.14, 0.26, 0.2], scale: [0.13, 0.13, 0.06] });
      sheen(g, [-0.24, 0.36, 0.18], [0.1, 0.05, 0.03], [0, 0, 0.45]);
      sheen(g, [0.11, 0.96, 0.09], [0.03, 0.14, 0.02], [0, 0, 0]);
      sparkle(g, [0.38, 1.06, 0.12], 0.12);
    });
  },

  'music-note-quaver': (s) => {
    s.group({ at: [0, 0.06, 0], turn: [0, 0, -0.05] }, (g) => {
      g.add(f.ball, { color: SKY, top: CRYSTAL, at: [-0.22, 0.26, 0], scale: [0.34, 0.26, 0.22], turn: [0, 0, 0.34] })
        .add(f.pillow, { color: SKY, top: PALE, at: [0.06, 0.74, 0], scale: [0.16, 0.96, 0.16] })
        .add(f.arc, { color: SKY, top: CRYSTAL, at: [0.22, 0.94, 0], scale: [0.26, 0.26, 0.42], turn: [0, 0, -0.8] })
        .add(f.drop, { color: PALE, top: SNOW, at: [0.42, 0.78, 0], scale: [0.13, 0.22, 0.12], turn: [0, 0, 2.7] })
        .add(f.star, { color: SNOW, bare: true, at: [-0.22, 0.26, 0.2], scale: 0.11 });
      sheen(g, [-0.32, 0.36, 0.18], [0.1, 0.05, 0.03], [0, 0, 0.45]);
      sparkle(g, [-0.34, 0.96, 0.12], 0.12, CRYSTAL);
    });
  },

  'music-note-double-quaver': (s) => {
    s.group({ at: [0, 0.06, 0], turn: [0, 0, -0.04] }, (g) => {
      g.add(f.ball, { color: GOLD, top: LAMP, at: [-0.42, 0.24, 0], scale: [0.3, 0.23, 0.2], turn: [0, 0, 0.32] })
        .add(f.ball, { color: GOLD, top: LAMP, at: [0.24, 0.34, 0], scale: [0.3, 0.23, 0.2], turn: [0, 0, 0.32] })
        .add(f.pillow, { color: GOLD, top: LAMP, at: [-0.18, 0.68, 0], scale: [0.14, 0.86, 0.15] })
        .add(f.pillow, { color: GOLD, top: LAMP, at: [0.48, 0.76, 0], scale: [0.14, 0.84, 0.15] })
        .add(f.pillow, { color: GOLD, top: SNOW, at: [0.15, 1.12, 0], scale: [0.8, 0.2, 0.17], turn: [0, 0, 0.14] })
        .add(f.pillow, { color: ROSE, top: BLUSH, at: [0.15, 0.88, 0], scale: [0.72, 0.12, 0.15], turn: [0, 0, 0.14] });
      sheen(g, [-0.5, 0.33, 0.16], [0.09, 0.04, 0.03], [0, 0, 0.4]);
      sheen(g, [0.16, 0.43, 0.16], [0.09, 0.04, 0.03], [0, 0, 0.4]);
      sparkle(g, [0.16, 1.36, 0.12], 0.12);
    });
  },

  poop: (s) => {
    const choco = 0x9c6b4e;
    const chocoTop = 0xc99672;
    s.add(f.ring, { color: BARK, top: choco, at: [0, 0.18, 0], scale: [0.48, 0.48, 1.05], turn: [Math.PI / 2, 0, 0] })
      .add(f.ball, { color: BARK, top: choco, at: [0, 0.2, 0], scale: [0.54, 0.22, 0.54] })
      .add(f.ring, { color: choco, top: chocoTop, at: [0, 0.42, 0], scale: [0.34, 0.34, 0.96], turn: [Math.PI / 2, 0, 0] })
      .add(f.ball, { color: choco, top: chocoTop, at: [0, 0.44, 0], scale: [0.38, 0.18, 0.38] })
      .add(f.ring, { color: choco, top: PLANK, at: [0, 0.64, 0], scale: [0.2, 0.2, 0.85], turn: [Math.PI / 2, 0, 0] })
      .add(f.drop, { color: chocoTop, top: PLANK, at: [0.03, 0.84, 0], scale: [0.16, 0.22, 0.16], turn: [0, 0, -0.22] });
    sheen(s, [-0.28, 0.26, 0.46], [0.12, 0.05, 0.04], [0, 0, 0.2], CREAM);
    sheen(s, [-0.18, 0.5, 0.34], [0.09, 0.04, 0.03], [0, 0, 0.2], CREAM);
  },

  'gem-pink': (s) => {
    s.group({ at: [0, 0.58, 0], turn: [0, 0.18, -0.06] }, (g) => {
      g.add(f.heart, { color: DEEP, top: ROSE, scale: [0.56, 0.56, 1.05] })
        .add(f.heart, { color: BLUSH, top: SNOW, at: [0, 0.04, 0.18], scale: [0.38, 0.38, 0.35] })
        .add(f.gem, { color: SNOW, bare: true, at: [-0.22, 0.22, 0.27], scale: [0.09, 0.11, 0.04] })
        .add(f.ring, { color: GOLD, at: [0, 0.04, -0.06], scale: [0.52, 0.52, 0.18] });
      sparkle(g, [0.46, 0.42, 0.16], 0.13);
      sparkle(g, [-0.46, -0.24, 0.14], 0.1, BLUSH);
    });
  },

  'gem-blue': (s) => {
    s.group({ at: [0, 0.58, 0], turn: [0.12, 0.25, 0.08] }, (g) => {
      g.add(f.crystal, { color: SKY, top: CRYSTAL, scale: [0.68, 0.62, 0.68] })
        .add(f.tube, { color: PALE, top: SNOW, bare: true, at: [0, 0.38, 0], scale: [0.27, 0.06, 0.27] })
        .add(f.ring, { color: CRYSTAL, bare: true, at: [0, 0.18, 0], scale: [0.42, 0.42, 0.12], turn: [Math.PI / 2, 0, 0] });
      sheen(g, [-0.14, 0.22, 0.36], [0.1, 0.14, 0.04], [0, 0, 0.2]);
      sparkle(g, [0.42, 0.36, 0.18], 0.13, CRYSTAL);
      sparkle(g, [-0.42, -0.2, 0.16], 0.1);
    });
  },

  'gem-gold': (s) => {
    s.group({ at: [0, 0.56, 0], turn: [0.08, 0.2, -0.08] }, (g) => {
      g.add(f.box, { color: GOLD, top: LAMP, scale: [0.68, 0.86, 0.32] })
        .add(f.box, { color: LAMP, top: SNOW, at: [0, 0, 0.12], scale: [0.48, 0.66, 0.16] })
        .add(f.box, { color: GOLD, top: SNOW, bare: true, at: [0, 0, 0.19], scale: [0.3, 0.46, 0.06] });
      for (const [x, y] of [
        [-0.3, 0.38],
        [0.3, 0.38],
        [-0.3, -0.38],
        [0.3, -0.38],
      ] as [number, number][]) {
        g.add(f.gem, { color: SNOW, at: [x, y, 0.14], scale: 0.08 });
      }
      sparkle(g, [0.42, 0.46, 0.18], 0.14);
      sparkle(g, [-0.44, -0.3, 0.16], 0.1);
    });
  },

  'gem-clear': (s) => {
    s.group({ at: [0, 0.58, 0], turn: [0.1, 0.22, 0.05] }, (g) => {
      g.add(f.gem, { color: PALE, top: SNOW, scale: [0.54, 0.64, 0.54] })
        .add(f.gem, { color: CRYSTAL, top: SNOW, at: [0, 0, 0], scale: [0.6, 0.36, 0.6], turn: [0, Math.PI / 4, 0] })
        .add(f.gem, { color: ROSE, bare: true, at: [-0.14, 0.16, 0.32], scale: [0.1, 0.14, 0.04] })
        .add(f.gem, { color: SKY, bare: true, at: [0.16, -0.06, 0.34], scale: [0.09, 0.12, 0.04] });
      sparkle(g, [0.46, 0.48, 0.16], 0.15);
      sparkle(g, [-0.46, 0.34, 0.16], 0.11, CRYSTAL);
      sparkle(g, [0.38, -0.38, 0.14], 0.1, BLUSH);
    });
  },

  acorn: (s) => {
    s.group({ at: [0, 0.04, 0], turn: [0, 0, -0.14] }, (g) => {
      g.add(f.drop, { color: WOOD, top: PLANK, at: [0, 0.42, 0], scale: [0.42, 0.44, 0.42], turn: [Math.PI, 0, 0] })
        .add(f.dome, { color: BARK, top: WOOD, at: [0, 0.56, 0], scale: [0.52, 0.36, 0.52] })
        .add(f.ring, { color: BARK, top: WOOD, at: [0, 0.58, 0], scale: [0.48, 0.48, 0.36], turn: [Math.PI / 2, 0, 0] })
        .add(f.stick, { color: BARK, at: [0, 0.98, 0], scale: [0.06, 0.24, 0.06], turn: [0, 0, 0.22] })
        .add(f.drop, { color: LEAF, top: LEAFTOP, at: [0.22, 0.92, 0.08], scale: [0.12, 0.22, 0.06], turn: [0.1, 0, -1.0] });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        g.add(f.pebble, { color: WOOD, bare: true, at: [Math.cos(a) * 0.42, 0.72, Math.sin(a) * 0.42], scale: 0.07 });
      }
      sheen(g, [-0.18, 0.4, 0.36], [0.08, 0.14, 0.04], [0, 0, 0.2], CREAM);
    });
  },

  pinecone: (s) => {
    s.add(f.ball, { color: BARK, top: WOOD, at: [0, 0.54, 0], scale: [0.4, 0.54, 0.4] });
    const rows: [number, number, number][] = [
      [0.24, 0.34, 6],
      [0.48, 0.4, 7],
      [0.72, 0.34, 6],
      [0.92, 0.22, 5],
    ];
    for (const [y, rad, n] of rows) {
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n + y * 2;
        s.add(f.drop, {
          color: BARK,
          top: PLANK,
          at: [Math.cos(a) * rad, y, Math.sin(a) * rad],
          scale: [0.12, 0.16, 0.08],
          turn: [0.45, -a + Math.PI / 2, 0],
        });
      }
    }
    s.add(f.stick, { color: BARK, at: [0, 1.12, 0], scale: [0.05, 0.14, 0.05] })
      .add(f.ball, { color: SNOW, top: PAPER, at: [0.04, 1.04, 0.08], scale: [0.22, 0.09, 0.2] });
  },

  feather: (s) => {
    s.group({ at: [0, 0.56, 0], turn: [0, 0, -0.58] }, (g) => {
      g.add(f.stick, { color: CREAM, top: SNOW, at: [0, -0.06, 0], scale: [0.045, 1.16, 0.045] })
        .add(f.drop, { color: ROSE, top: BLUSH, at: [0, 0.16, -0.02], scale: [0.34, 0.52, 0.1] })
        .add(f.drop, { color: PALE, top: SNOW, bare: true, at: [0, 0.34, 0.04], scale: [0.24, 0.32, 0.06] })
        .add(f.ball, { color: SKY, top: CRYSTAL, bare: true, at: [0, 0.06, 0.06], scale: [0.2, 0.12, 0.05] });
      for (const side of [-1, 1] as number[]) {
        g.add(f.box, { color: ROSE, bare: true, at: [side * 0.24, 0.14, 0.04], scale: [0.18, 0.04, 0.04], turn: [0, 0, side * 0.5] })
          .add(f.box, { color: BLUSH, bare: true, at: [side * 0.22, -0.04, 0.04], scale: [0.16, 0.04, 0.04], turn: [0, 0, side * 0.45] });
      }
      g.add(f.ball, { color: GOLD, at: [0, -0.62, 0], scale: 0.06 });
      sparkle(g, [0.32, 0.48, 0.12], 0.11);
    });
  },

  oldkey: (s) => {
    s.group({ at: [0, 0.62, 0], turn: [0, 0, -0.5] }, (g) => {
      g.add(f.ring, { color: GOLD, top: LAMP, at: [0, 0.38, 0], scale: [0.32, 0.32, 0.42] })
        .add(f.heart, { color: ROSE, top: BLUSH, at: [0, 0.38, 0.04], scale: [0.18, 0.18, 0.24] })
        .add(f.ball, { color: GOLD, top: SNOW, at: [0, 0.72, 0], scale: 0.08 })
        .add(f.stick, { color: GOLD, top: LAMP, at: [0, -0.18, 0], scale: [0.085, 0.78, 0.085] })
        .add(f.ring, { color: GOLD, top: SNOW, at: [0, 0.04, 0], scale: [0.14, 0.14, 0.22], turn: [Math.PI / 2, 0, 0] })
        .add(f.pillow, { color: GOLD, top: LAMP, at: [0.18, -0.34, 0], scale: [0.24, 0.11, 0.1] })
        .add(f.pillow, { color: GOLD, top: LAMP, at: [0.22, -0.5, 0], scale: [0.3, 0.12, 0.1] })
        .add(f.ball, { color: GOLD, top: LAMP, at: [0, -0.58, 0], scale: 0.1 });
      sparkle(g, [-0.36, 0.56, 0.12], 0.11);
    });
  },

  teacup: (s) => {
    s.add(f.tube, { color: PALE, top: SNOW, at: [0, 0.06, 0], scale: [0.76, 0.08, 0.76] })
      .add(f.ring, { color: ROSE, top: BLUSH, at: [0, 0.09, 0], scale: [0.74, 0.74, 0.16], turn: [Math.PI / 2, 0, 0] })
      .add(f.dome, { color: PAPER, top: SNOW, at: [0, 0.62, 0], scale: [0.54, 0.52, 0.54], turn: [Math.PI, 0, 0] })
      .add(f.ring, { color: GOLD, top: LAMP, at: [0, 0.62, 0], scale: [0.54, 0.54, 0.18], turn: [Math.PI / 2, 0, 0] })
      .add(f.tube, { color: PLANK, top: GOLD, at: [0, 0.57, 0], scale: [0.48, 0.05, 0.48] })
      .add(f.arc, { color: PAPER, top: SNOW, at: [0.52, 0.42, 0], scale: [0.22, 0.22, 0.22], turn: [0, 0, -Math.PI / 2] })
      .add(f.heart, { color: ROSE, top: BLUSH, bare: true, at: [0, 0.36, 0.49], scale: [0.16, 0.16, 0.08] })
      .add(f.ball, { color: SNOW, bare: true, at: [-0.08, 0.84, 0], scale: [0.07, 0.09, 0.07] })
      .add(f.ball, { color: SNOW, bare: true, at: [0.06, 0.96, 0], scale: [0.06, 0.08, 0.06] });
  },

  ribbon: (s) => {
    s.group({ at: [0, 0.48, 0], turn: [0, 0, 0.06] }, (g) => {
      ribbonBow(g, [0, 0.08, 0], 1.25, ROSE, BLUSH, DEEP);
      g.add(f.crystal, { color: CRYSTAL, top: SNOW, at: [0, 0.12, 0.22], scale: [0.14, 0.16, 0.1] });
      sheen(g, [-0.46, 0.28, 0.16], [0.14, 0.06, 0.04], [0, 0, 0.25]);
      sheen(g, [0.46, 0.28, 0.16], [0.14, 0.06, 0.04], [0, 0, -0.25]);
      sparkle(g, [0.64, 0.42, 0.14], 0.12);
    });
  },

  button: (s) => {
    s.group({ at: [0, 0.56, 0], turn: [-0.15, 0.14, 0.1] }, (g) => {
      g.add(f.tube, { color: SKY, top: PALE, scale: [0.56, 0.18, 0.56], turn: [Math.PI / 2, 0, 0] })
        .add(f.ring, { color: PALE, top: SNOW, at: [0, 0, 0.08], scale: [0.48, 0.48, 0.3], turn: [0, 0, 0] });
      for (const [x, y] of [
        [-0.14, 0.14],
        [0.14, 0.14],
        [-0.14, -0.14],
        [0.14, -0.14],
      ] as [number, number][]) {
        g.add(f.tube, { color: INK, bare: true, at: [x, y, 0.09], scale: [0.065, 0.04, 0.065], turn: [Math.PI / 2, 0, 0] });
      }
      g.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0, 0.13], scale: [0.36, 0.07, 0.06], turn: [0, 0, Math.PI / 4] })
        .add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0, 0.14], scale: [0.36, 0.07, 0.06], turn: [0, 0, -Math.PI / 4] });
      sheen(g, [-0.26, 0.28, 0.12], [0.12, 0.05, 0.03], [0, 0, 0.55]);
    });
  },

  marble: (s) => {
    s.group({ at: [0, 0.52, 0] }, (g) => {
      g.add(f.ball, { color: WATER, top: CRYSTAL, scale: 0.52 })
        .add(f.ring, { color: ROSE, top: BLUSH, bare: true, scale: [0.34, 0.34, 0.42], turn: [0.7, 0.6, 0.2] })
        .add(f.ring, { color: LILAC, top: SNOW, bare: true, scale: [0.32, 0.32, 0.36], turn: [-0.6, 0.9, 0.4] })
        .add(f.ball, { color: LAMP, bare: true, at: [0.1, -0.06, 0.38], scale: 0.11 })
        .add(f.ball, { color: SNOW, bare: true, at: [-0.14, -0.18, 0.38], scale: 0.07 });
      sheen(g, [-0.2, 0.24, 0.38], [0.16, 0.1, 0.06], [0, 0, 0.55]);
      sheen(g, [-0.04, 0.34, 0.36], [0.06, 0.05, 0.04]);
      sparkle(g, [0.42, 0.4, 0.22], 0.12);
    });
  },

  bell: (s) => {
    s.group({ at: [0, 0.04, 0], turn: [0, 0, 0.12] }, (g) => {
      g.add(f.ball, { color: GOLD, top: LAMP, at: [0, 0.14, 0], scale: 0.14 })
        .add(f.taper, { color: GOLD, top: LAMP, at: [0, 0.5, 0], scale: [0.54, 0.56, 0.54] })
        .add(f.dome, { color: GOLD, top: SNOW, at: [0, 0.72, 0], scale: [0.34, 0.28, 0.34] })
        .add(f.ring, { color: GOLD, top: SNOW, at: [0, 0.24, 0], scale: [0.54, 0.54, 0.36], turn: [Math.PI / 2, 0, 0] })
        .add(f.ring, { color: GOLD, top: LAMP, at: [0, 1.04, 0], scale: [0.12, 0.12, 0.22] });
      ribbonBow(g, [0, 0.94, 0.18], 0.65, ROSE, BLUSH, DEEP);
      sheen(g, [-0.22, 0.6, 0.34], [0.09, 0.18, 0.04], [0, 0, 0.25]);
    });
  },

  compass: (s) => {
    s.group({ at: [0, 0.54, 0], turn: [-0.2, 0.12, -0.06] }, (g) => {
      g.add(f.tube, { color: GOLD, top: LAMP, scale: [0.56, 0.2, 0.56], turn: [Math.PI / 2, 0, 0] })
        .add(f.ring, { color: GOLD, top: SNOW, at: [0, 0, 0.08], scale: [0.52, 0.52, 0.32] })
        .add(f.tube, { color: PAPER, top: SNOW, at: [0, 0, 0.07], scale: [0.46, 0.06, 0.46], turn: [Math.PI / 2, 0, 0] })
        .add(f.ring, { color: GOLD, top: LAMP, at: [0, 0.64, 0], scale: [0.14, 0.14, 0.2] })
        .add(f.cone, { color: DEEP, top: ROSE, at: [0.1, 0.1, 0.12], scale: [0.09, 0.32, 0.06], turn: [0, 0, -0.78] })
        .add(f.cone, { color: SKY, top: PALE, at: [-0.1, -0.1, 0.12], scale: [0.09, 0.32, 0.06], turn: [0, 0, 2.36] })
        .add(f.ball, { color: GOLD, at: [0, 0, 0.15], scale: 0.08 });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        g.add(f.ball, { color: INK, bare: true, at: [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.11], scale: 0.04 });
      }
    });
  },

  musicbox: (s) => {
    s.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.28, 0], scale: [0.94, 0.52, 0.72] })
      .add(f.box, { color: GOLD, top: LAMP, at: [0, 0.3, 0.36], scale: [0.18, 0.14, 0.06] })
      .add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.76, -0.34], scale: [0.94, 0.64, 0.1], turn: [-0.28, 0, 0] })
      .add(f.box, { color: CRYSTAL, top: SNOW, glow: 0.4, bare: true, at: [0, 0.76, -0.28], scale: [0.74, 0.46, 0.04], turn: [-0.28, 0, 0] })
      .add(f.box, { color: PAPER, top: SNOW, at: [0, 0.54, 0], scale: [0.8, 0.06, 0.58] })
      .add(f.tube, { color: GOLD, top: LAMP, at: [0, 0.6, 0.02], scale: [0.22, 0.08, 0.22] })
      .add(f.crystal, { color: SKY, top: CRYSTAL, at: [0, 0.84, 0.02], scale: [0.16, 0.24, 0.16], turn: [Math.PI, 0, 0] })
      .add(f.stick, { color: GOLD, at: [0.56, 0.28, 0], scale: [0.04, 0.24, 0.04], turn: [0, 0, Math.PI / 2] })
      .add(f.ring, { color: GOLD, top: LAMP, at: [0.68, 0.28, 0], scale: [0.12, 0.12, 0.2], turn: [0, Math.PI / 2, 0] });
    for (const [x, z] of [
      [-0.36, 0.24],
      [0.36, 0.24],
      [-0.36, -0.24],
      [0.36, -0.24],
    ] as [number, number][]) {
      s.add(f.ball, { color: GOLD, at: [x, 0.05, z], scale: 0.06 });
    }
    sparkle(s, [0.34, 1.04, 0.12], 0.11);
  },

  bottle: (s) => {
    s.group({ at: [0, 0.04, 0], turn: [0, 0, -0.18] }, (g) => {
      g.add(f.tube, { color: CRYSTAL, top: PALE, at: [0, 0.42, 0], scale: [0.38, 0.64, 0.38] })
        .add(f.dome, { color: CRYSTAL, top: SNOW, at: [0, 0.72, 0], scale: [0.38, 0.22, 0.38] })
        .add(f.tube, { color: PALE, top: SNOW, at: [0, 0.96, 0], scale: [0.16, 0.26, 0.16] })
        .add(f.ring, { color: CRYSTAL, top: SNOW, at: [0, 1.08, 0], scale: [0.18, 0.18, 0.24], turn: [Math.PI / 2, 0, 0] })
        .add(f.taper, { color: WOOD, top: PLANK, at: [0, 1.18, 0], scale: [0.15, 0.2, 0.15], turn: [Math.PI, 0, 0] })
        .add(f.tube, { color: CREAM, top: PAPER, bare: true, at: [0.02, 0.46, 0.08], scale: [0.14, 0.5, 0.14], turn: [0, 0, 0.28] })
        .add(f.ring, { color: ROSE, bare: true, at: [0.02, 0.46, 0.08], scale: [0.15, 0.15, 0.18], turn: [Math.PI / 2, 0, 0.28] })
        .add(f.star, { color: GOLD, top: LAMP, bare: true, at: [-0.14, 0.26, 0.26], scale: 0.1 });
      sheen(g, [-0.18, 0.52, 0.32], [0.07, 0.24, 0.03], [0, 0, 0]);
    });
  },

  ticket: (s) => {
    s.group({ at: [0, 0.48, 0], turn: [0, 0.08, 0.16] }, (g) => {
      g.add(f.box, { color: ROSE, top: BLUSH, scale: [1.14, 0.66, 0.1] })
        .add(f.box, { color: PAPER, top: SNOW, bare: true, at: [-0.14, 0, 0.04], scale: [0.74, 0.48, 0.05] })
        .add(f.box, { color: SKY, top: PALE, at: [0.4, 0, 0.03], scale: [0.22, 0.54, 0.07] })
        .add(f.star, { color: GOLD, top: LAMP, at: [-0.18, 0.02, 0.09], scale: 0.22 });
      for (const y of [-0.18, 0, 0.18] as number[]) {
        g.add(f.ball, { color: INK, bare: true, at: [0.26, y, 0.06], scale: 0.035 });
      }
      for (const side of [-1, 1] as number[]) {
        g.add(f.ball, { color: GOLD, at: [side * 0.56, 0, 0], scale: [0.07, 0.1, 0.07] });
      }
    });
  },

  photocard: (s) => {
    s.group({ at: [0, 0.58, 0], turn: [0, -0.14, 0.08] }, (g) => {
      g.add(f.pillow, { color: LILAC, top: CRYSTAL, scale: [0.76, 1.04, 0.08] })
        .add(f.pillow, { color: ROSE, top: SKY, bare: true, at: [0, 0, 0.03], scale: [0.68, 0.96, 0.05] })
        .add(f.box, { color: PAPER, top: SNOW, bare: true, at: [0, 0.04, 0.045], scale: [0.56, 0.72, 0.04] })
        .add(f.crystal, { color: ROSE, top: CRYSTAL, at: [0, 0.08, 0.08], scale: [0.28, 0.3, 0.1] })
        .add(f.box, { color: BLUSH, bare: true, at: [0, -0.38, 0.05], scale: [0.4, 0.06, 0.03] });
      sparkle(g, [0.26, 0.34, 0.1], 0.11);
      sparkle(g, [-0.26, -0.22, 0.1], 0.09, CRYSTAL);
    });
  },

  album: (s) => {
    s.group({ at: [0, 0.52, 0], turn: [0.22, -0.2, 0.04] }, (g) => {
      g.add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0, 0], scale: [0.84, 0.94, 0.28] })
        .add(f.box, { color: PAPER, top: SNOW, at: [0.05, 0, 0], scale: [0.78, 0.86, 0.2] })
        .add(f.pillow, { color: DEEP, top: ROSE, at: [-0.38, 0, 0], scale: [0.16, 0.96, 0.3] })
        .add(f.box, { color: SKY, top: PALE, at: [0.04, 0, 0.14], scale: [0.14, 0.92, 0.06] })
        .add(f.box, { color: SKY, top: PALE, at: [0.04, 0.04, 0.14], scale: [0.8, 0.14, 0.06] });
      ribbonBow(g, [0.04, 0.06, 0.2], 0.62, GOLD, LAMP, DEEP);
    });
  },

  envelope: (s) => {
    s.group({ at: [0, 0.46, 0], turn: [0, 0, -0.06] }, (g) => {
      g.add(f.pillow, { color: CREAM, top: SNOW, scale: [1.06, 0.74, 0.14] })
        .add(f.roof, { color: PALE, top: PAPER, at: [0, 0.34, 0.07], scale: [0.98, 0.42, 0.05], turn: [Math.PI, 0, 0] })
        .add(f.box, { color: BLUSH, bare: true, at: [-0.26, -0.14, 0.075], scale: [0.44, 0.04, 0.02], turn: [0, 0, 0.54] })
        .add(f.box, { color: BLUSH, bare: true, at: [0.26, -0.14, 0.075], scale: [0.44, 0.04, 0.02], turn: [0, 0, -0.54] })
        .add(f.heart, { color: DEEP, top: ROSE, at: [0, -0.02, 0.12], scale: [0.22, 0.22, 0.24] });
      sheen(g, [-0.07, 0.06, 0.18], [0.05, 0.03, 0.02], [0, 0, 0.4]);
    });
  },

  gift: (s) => {
    s.group({ at: [0, 0, 0], turn: [0, 0.25, 0] }, (g) => {
      g.add(f.pillow, { color: SKY, top: PALE, at: [0, 0.38, 0], scale: [0.84, 0.74, 0.84] })
        .add(f.pillow, { color: PALE, top: SNOW, at: [0, 0.76, 0], scale: [0.92, 0.22, 0.92] })
        .add(f.box, { color: ROSE, top: BLUSH, at: [0, 0.44, 0], scale: [0.18, 0.88, 0.94] })
        .add(f.box, { color: ROSE, top: BLUSH, at: [0, 0.44, 0], scale: [0.94, 0.88, 0.18] });
      ribbonBow(g, [0, 0.98, 0.04], 0.92, ROSE, BLUSH, DEEP);
      sparkle(g, [0.54, 1.04, 0.2], 0.11);
    });
  },

  book: (s) => {
    s.group({ at: [0, 0.16, 0], turn: [0.48, 0, 0] }, (g) => {
      g.add(f.pillow, { color: LILAC, top: PALE, at: [-0.36, -0.04, 0], scale: [0.72, 0.1, 0.86], turn: [0, 0, -0.18] })
        .add(f.pillow, { color: LILAC, top: PALE, at: [0.36, -0.04, 0], scale: [0.72, 0.1, 0.86], turn: [0, 0, 0.18] })
        .add(f.pillow, { color: PAPER, top: SNOW, at: [-0.34, 0.05, 0], scale: [0.64, 0.12, 0.76], turn: [0, 0, -0.16] })
        .add(f.pillow, { color: PAPER, top: SNOW, at: [0.34, 0.05, 0], scale: [0.64, 0.12, 0.76], turn: [0, 0, 0.16] })
        .add(f.stick, { color: ROSE, top: BLUSH, at: [0, 0.04, 0.18], scale: [0.05, 0.56, 0.03], turn: [Math.PI / 2, 0, 0] })
        .add(f.heart, { color: ROSE, top: BLUSH, bare: true, at: [-0.34, 0.13, -0.04], scale: [0.16, 0.16, 0.08], turn: [-Math.PI / 2, 0, 0] });
      for (const z of [-0.18, 0, 0.18] as number[]) {
        g.add(f.box, { color: SKY, bare: true, at: [0.34, 0.13, z], scale: [0.38, 0.03, 0.05], turn: [0, 0, 0.16] });
      }
    });
  },

  star: (s) => {
    s.group({ at: [0, 0.54, 0], turn: [0, 0.1, -0.12] }, (g) => {
      g.add(f.star, { color: GOLD, top: LAMP, scale: [0.58, 0.58, 1.1] })
        .add(f.star, { color: SNOW, bare: true, at: [0, 0.02, 0.16], scale: [0.32, 0.32, 0.35] })
        .add(f.gem, { color: ROSE, top: BLUSH, bare: true, at: [0, 0, 0.24], scale: [0.1, 0.12, 0.05] });
      sheen(g, [-0.1, 0.28, 0.2], [0.08, 0.1, 0.04], [0, 0, 0.3]);
      sparkle(g, [0.48, 0.44, 0.16], 0.13);
      sparkle(g, [-0.48, -0.22, 0.14], 0.1);
    });
  },

  moon: (s) => {
    s.group({ at: [0, 0.54, 0], turn: [0, 0.08, 0.22] }, (g) => {
      const pts: [number, number, number][] = [
        [0.14, 0.44, 0.16],
        [-0.14, 0.34, 0.23],
        [-0.28, 0.08, 0.27],
        [-0.22, -0.22, 0.25],
        [0.02, -0.4, 0.21],
        [0.26, -0.36, 0.14],
      ];
      for (const [x, y, r] of pts) {
        g.add(f.ball, { color: GOLD, top: LAMP, at: [x, y, 0], scale: [r, r, r * 0.85] });
      }
      sheen(g, [-0.34, 0.18, 0.2], [0.08, 0.14, 0.04], [0, 0, 0.25]);
      sparkle(g, [0.32, 0.12, 0.12], 0.14);
      sparkle(g, [0.14, -0.08, 0.12], 0.09, CRYSTAL);
    });
  },

  sun: (s) => {
    s.group({ at: [0, 0.58, 0] }, (g) => {
      g.add(f.ball, { color: GOLD, top: LAMP, scale: [0.42, 0.42, 0.32] })
        .add(f.ball, { color: SNOW, bare: true, at: [0, 0.02, 0.24], scale: [0.22, 0.22, 0.1] });
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        g.add(f.drop, {
          color: i % 2 ? ROSE : GOLD,
          top: LAMP,
          at: [Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0],
          scale: [0.11, 0.18, 0.1],
          turn: [0, 0, a - Math.PI / 2],
        });
      }
      sheen(g, [-0.14, 0.18, 0.28], [0.1, 0.06, 0.04], [0, 0, 0.5]);
    });
  },

  cloud: (s) => {
    s.group({ at: [0, 0.36, 0] }, (g) => {
      const puffs: [number, number, number, number][] = [
        [-0.46, -0.02, 0, 0.28],
        [-0.18, 0.14, 0.02, 0.34],
        [0.18, 0.18, 0, 0.36],
        [0.48, -0.02, 0.02, 0.27],
        [0, -0.08, 0.04, 0.3],
      ];
      for (const [x, y, z, r] of puffs) {
        g.add(f.ball, { color: PALE, top: SNOW, at: [x, y, z], scale: [r * 1.15, r, r * 0.9] });
      }
      g.add(f.pillow, { color: PALE, top: SNOW, at: [0, -0.1, 0], scale: [0.96, 0.36, 0.42] })
        .add(f.star, { color: LAMP, top: SNOW, at: [0.22, 0.12, 0.32], scale: 0.11 });
      sheen(g, [-0.22, 0.32, 0.22], [0.14, 0.06, 0.04], [0, 0, 0.2]);
    });
  },

  snowflake: (s) => {
    s.group({ at: [0, 0.58, 0], turn: [0, 0, 0.12] }, (g) => {
      for (let i = 0; i < 3; i++) {
        g.add(f.pillow, { color: CRYSTAL, top: SNOW, scale: [0.12, 1.08, 0.12], turn: [0, 0, (i * Math.PI) / 3] });
      }
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        g.add(f.gem, { color: PALE, top: SNOW, at: [Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0], scale: 0.12, turn: [0, 0, a] });
      }
      g.add(f.gem, { color: SKY, top: SNOW, at: [0, 0, 0.06], scale: 0.18 })
        .add(f.ball, { color: SNOW, glow: 0.6, at: [0, 0, 0.14], scale: 0.08 });
    });
  },

  umbrella: (s) => {
    s.group({ at: [0, 0.06, 0], turn: [0, 0, -0.12] }, (g) => {
      g.add(f.stick, { color: CREAM, top: PAPER, at: [0, 0.56, 0], scale: [0.045, 1.04, 0.045] })
        .add(f.arc, { color: ROSE, top: BLUSH, at: [0.11, 0.14, 0], scale: [0.12, 0.12, 0.22], turn: [0, 0, Math.PI] })
        .add(f.dome, { color: ROSE, top: BLUSH, at: [0, 0.64, 0], scale: [0.64, 0.46, 0.64] })
        .add(f.ball, { color: GOLD, top: LAMP, at: [0, 1.14, 0], scale: 0.08 });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        g.add(f.ball, { color: i % 2 ? PAPER : SKY, top: SNOW, at: [Math.cos(a) * 0.56, 0.66, Math.sin(a) * 0.56], scale: [0.16, 0.12, 0.16] });
      }
      g.add(f.heart, { color: SNOW, bare: true, at: [0, 0.86, 0.5], scale: [0.15, 0.15, 0.07], turn: [-0.45, 0, 0] });
    });
  },

  note: (s) => {
    s.group({ at: [0, 0.54, 0], turn: [0, 0, 0.08] }, (g) => {
      g.add(f.pillow, { color: CREAM, top: LAMP, scale: [0.84, 0.94, 0.09] })
        .add(f.box, { color: BLUSH, bare: true, at: [0, 0.16, 0.055], scale: [0.56, 0.06, 0.03] })
        .add(f.box, { color: SKY, bare: true, at: [-0.04, 0, 0.055], scale: [0.48, 0.06, 0.03] })
        .add(f.box, { color: SKY, bare: true, at: [-0.1, -0.16, 0.055], scale: [0.36, 0.06, 0.03] })
        .add(f.roof, { color: GOLD, top: CREAM, at: [0.3, -0.36, 0.06], scale: [0.22, 0.22, 0.05], turn: [0, 0, 0.78] })
        .add(f.ball, { color: DEEP, top: ROSE, at: [0, 0.42, 0.14], scale: 0.12 })
        .add(f.stick, { color: STONE, at: [0, 0.42, 0.08], scale: [0.04, 0.12, 0.04], turn: [Math.PI / 2, 0, 0] });
      sheen(g, [-0.04, 0.46, 0.24], [0.04, 0.03, 0.02]);
    });
  },

  bag: (s) => {
    s.add(f.pillow, { color: SKY, top: PALE, at: [0, 0.48, 0], scale: [0.84, 0.9, 0.5] })
      .add(f.dome, { color: SKY, top: PALE, at: [0, 0.84, 0], scale: [0.4, 0.26, 0.25] })
      .add(f.pillow, { color: ROSE, top: BLUSH, at: [0, 0.28, 0.26], scale: [0.64, 0.42, 0.22] })
      .add(f.pillow, { color: PAPER, top: SNOW, at: [0, 0.7, 0.14], scale: [0.76, 0.26, 0.34], turn: [0.18, 0, 0] })
      .add(f.arc, { color: ROSE, top: BLUSH, at: [0, 1.06, 0], scale: [0.18, 0.18, 0.22] })
      .add(f.heart, { color: GOLD, top: LAMP, at: [0, 0.56, 0.34], scale: [0.16, 0.16, 0.14] })
      .add(f.box, { color: GOLD, at: [0, 0.38, 0.38], scale: [0.36, 0.05, 0.04] });
    for (const side of [-1, 1] as number[]) {
      s.add(f.pillow, { color: ROSE, top: BLUSH, at: [side * 0.46, 0.36, 0], scale: [0.16, 0.38, 0.28] })
        .add(f.pillow, { color: DEEP, top: ROSE, at: [side * 0.24, 0.5, -0.28], scale: [0.14, 0.72, 0.1] });
    }
  },

  paw: (s) => {
    s.group({ at: [0, 0.48, 0], turn: [-0.24, 0, 0.04] }, (g) => {
      g.add(f.pillow, { color: PAPER, top: SNOW, at: [0, -0.02, 0], scale: [0.96, 0.86, 0.34] })
        .add(f.ball, { color: ROSE, top: BLUSH, at: [0, -0.1, 0.16], scale: [0.28, 0.22, 0.14] });
      for (const [x, y, rot] of [
        [-0.32, 0.18, 0.36],
        [-0.12, 0.3, 0.12],
        [0.12, 0.3, -0.12],
        [0.32, 0.18, -0.36],
      ] as Triple[]) {
        g.add(f.ball, { color: ROSE, top: BLUSH, at: [x, y, 0.16], scale: [0.11, 0.14, 0.1], turn: [0, 0, rot] });
      }
      sheen(g, [-0.1, -0.02, 0.28], [0.09, 0.05, 0.03], [0, 0, 0.35]);
    });
  },

  chat: (s) => {
    s.group({ at: [0, 0.54, 0] }, (g) => {
      g.add(f.pillow, { color: PAPER, top: SNOW, at: [0, 0.08, 0], scale: [1.08, 0.74, 0.34] })
        .add(f.drop, { color: PALE, top: PAPER, at: [-0.32, -0.34, 0], scale: [0.16, 0.24, 0.14], turn: [0, 0, 2.55] });
      for (const [x, col] of [
        [-0.26, ROSE],
        [0, SKY],
        [0.26, GOLD],
      ] as [number, number][]) {
        g.add(f.ball, { color: col, top: SNOW, at: [x, 0.08, 0.18], scale: 0.11 });
      }
      sheen(g, [-0.3, 0.36, 0.17], [0.18, 0.05, 0.03], [0, 0, 0.1]);
    });
  },

  dance: (s) => {
    s.add(f.stick, { color: STONE, top: PEBBLE, at: [0, 1.06, 0], scale: [0.04, 0.28, 0.04] })
      .add(f.ball, { color: PALE, top: SNOW, at: [0, 0.5, 0], scale: 0.48 })
      .add(f.ring, { color: SKY, bare: true, at: [0, 0.5, 0], scale: [0.47, 0.47, 0.12], turn: [Math.PI / 2, 0, 0] })
      .add(f.ring, { color: ROSE, bare: true, at: [0, 0.72, 0], scale: [0.4, 0.4, 0.12], turn: [Math.PI / 2, 0, 0] })
      .add(f.ring, { color: LILAC, bare: true, at: [0, 0.28, 0], scale: [0.4, 0.4, 0.12], turn: [Math.PI / 2, 0, 0] });
    for (const [x, y, col] of [
      [-0.2, 0.62, ROSE],
      [0.18, 0.56, CRYSTAL],
      [0, 0.36, LAMP],
      [-0.18, 0.36, SKY],
      [0.22, 0.34, LILAC],
    ] as [number, number, number][]) {
      s.add(f.box, { color: col, glow: 0.5, bare: true, at: [x, y, 0.44], scale: [0.12, 0.12, 0.05] });
    }
    sparkle(s, [0.54, 0.86, 0.16], 0.17);
    sparkle(s, [-0.52, 0.22, 0.16], 0.14, CRYSTAL);
  },

  gear: (s) => {
    s.group({ at: [0, 0.58, 0], turn: [0, 0.12, 0.1] }, (g) => {
      g.add(f.ring, { color: SKY, top: PALE, scale: [0.36, 0.36, 0.9] })
        .add(f.ring, { color: PAPER, top: SNOW, at: [0, 0, 0.06], scale: [0.22, 0.22, 0.32] });
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        g.add(f.pillow, {
          color: SKY,
          top: PALE,
          at: [Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0],
          scale: [0.2, 0.18, 0.24],
          turn: [0, 0, a],
        });
      }
      sheen(g, [-0.24, 0.28, 0.14], [0.12, 0.05, 0.03], [0, 0, 0.5]);
    });
  },
};

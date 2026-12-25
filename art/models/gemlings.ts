import { forms as f, type Triple } from '../kit/sculpt';
import type { Critter } from '../kit/critter';
import {
  BLUSH,
  CREAM,
  CRYSTAL,
  DEEP,
  GOLD,
  LAMP,
  LEAF,
  LEAFTOP,
  LILAC,
  PALE,
  PAPER,
  PLANK,
  ROSE,
  SNOW,
} from '../kit/palette';

const HEAD: Triple = [0.72, 0.66, 0.6];
const BODY: Triple = [0.4, 0.3, 0.34];

export const GEMLINGS: Record<string, Critter> = {
  'puffle-blue': {
    coat: 0x6c9ce6,
    coatTop: 0xaad0ff,
    belly: 0xe2f0ff,
    feet: 0x527cc7,
    hands: 0x527cc7,
    cheek: ROSE,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.58, 0.02], turn: [0.06, 0, p.tail * 0.1] }, () => {
        s.add(f.pillow, { color: 0x8cc0ff, top: 0xd8f0ff, at: [0, 0.02, 0], scale: [0.38, 0.11, 0.32] });
        s.add(f.crystal, { color: 0x72c8ff, top: 0xf0fcff, at: [0, 0.25, 0], scale: [0.34, 0.32, 0.34] });
        s.add(f.ball, { color: SNOW, bare: true, at: [0, 0.472, 0], scale: [0.11, 0.025, 0.11] });
        for (const side of [-1, 1] as const) {
          s.add(f.crystal, {
            color: 0x64b4f5,
            top: 0xdcf6ff,
            at: [side * 0.27, 0.11, 0.02],
            scale: [0.17, 0.19, 0.17],
            turn: [0.05, 0, side * -0.52],
          });
        }
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.62, 0.12, -0.02], turn: [0.08, side * -0.18, side * (-1.05 + p.ears * 0.45)] }, () => {
          s.add(f.drop, { color: 0x6c9ce6, top: 0xaad0ff, at: [0, 0.14, 0], scale: [0.15, 0.2, 0.075] });
          s.add(f.drop, { color: 0xd8eeff, bare: true, at: [0, 0.12, 0.052], scale: [0.065, 0.12, 0.035] });
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [-0.3, 0.22, -0.25], turn: [0.12, 0.15, 0.8 + p.tail * 0.4] }, () => {
        s.add(f.drop, { color: 0x6c9ce6, top: 0xaad0ff, at: [0, 0.16, 0], scale: [0.12, 0.18, 0.1] });
        s.add(f.gem, { color: 0x72c8ff, top: 0xf0fcff, at: [0, 0.36, 0], scale: [0.095, 0.12, 0.095] });
      });
    },
  },
  'puffle-pink': {
    coat: ROSE,
    coatTop: 0xffd4df,
    belly: 0xfff0f5,
    feet: 0xd6728e,
    hands: 0xd6728e,
    cheek: 0xff8ea6,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.58, 0.03], turn: [0.05, 0, p.tail * 0.12] }, () => {
        s.add(f.heart, { color: DEEP, top: 0xffa6be, at: [0, 0.26, 0], scale: [0.24, 0.24, 0.34], turn: [0, 0, -0.06] });
        s.add(f.heart, { color: 0xffdce6, bare: true, at: [0, 0.28, 0.08], scale: [0.12, 0.12, 0.14], turn: [0, 0, -0.06] });
        s.add(f.ball, { color: BLUSH, top: PAPER, at: [0, 0.07, 0.08], scale: [0.085, 0.07, 0.075] });
        for (const side of [-1, 1] as const) {
          s.add(f.drop, {
            color: BLUSH,
            top: PAPER,
            at: [side * 0.15, 0.07, 0.06],
            scale: [0.075, 0.12, 0.065],
            turn: [0, 0, side * 1.4],
          });
        }
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.58, 0.22, -0.02], turn: [0.05, 0, side * (-2.45 + p.ears * 0.5)] }, () => {
          s.add(f.pillow, { color: ROSE, top: 0xffd4df, at: [0, 0.19, 0], scale: [0.22, 0.42, 0.1] });
          s.add(f.pillow, { color: BLUSH, top: PAPER, at: [0, 0.08, 0.01], scale: [0.24, 0.08, 0.115] });
          for (const split of [-1, 1] as const) {
            s.add(f.drop, {
              color: 0xee90a6,
              top: ROSE,
              at: [split * 0.055, 0.38, 0],
              scale: [0.065, 0.1, 0.055],
              turn: [0, 0, split * -0.16],
            });
          }
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [0.3, 0.22, -0.25], turn: [0.12, -0.1, -0.82 - p.tail * 0.4] }, () => {
        s.add(f.ball, { color: ROSE, top: 0xffd4df, at: [0, 0.14, 0], scale: [0.08, 0.2, 0.08] });
        s.add(f.heart, { color: DEEP, top: 0xffa6be, at: [0, 0.32, 0], scale: [0.12, 0.12, 0.18] });
      });
    },
  },
  'puffle-green': {
    coat: 0x6ec29a,
    coatTop: 0xb0e8c8,
    belly: 0xe6faee,
    feet: 0x4d9c78,
    hands: 0x4d9c78,
    cheek: BLUSH,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.56, 0.02], turn: [0.08, 0, p.tail * 0.08] }, () => {
        s.add(f.pillow, { color: LEAF, top: LEAFTOP, at: [0, 0.04, 0], scale: [0.48, 0.12, 0.36] });
        s.add(f.box, { color: 0x3ea878, top: 0x7ee0ac, at: [0, 0.19, 0], scale: [0.46, 0.28, 0.32] });
        s.add(f.box, { color: 0x5cc994, top: 0xb0f4cf, at: [0, 0.34, 0], scale: [0.35, 0.12, 0.24] });
        s.add(f.box, { color: 0x9ef0c6, top: 0xe8fff2, at: [0, 0.42, 0], scale: [0.22, 0.085, 0.16] });
        s.add(f.box, { color: 0xc2fce0, bare: true, at: [0, 0.2, 0.155], scale: [0.26, 0.14, 0.03] });
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.52, 0.42, 0], turn: [0.05, 0, side * (-0.75 + p.ears * 0.48)] }, () => {
          s.add(f.stick, { color: LEAF, top: LEAFTOP, at: [0, 0.1, 0], scale: [0.05, 0.22, 0.05] });
          s.add(f.ball, {
            color: LEAF,
            top: LEAFTOP,
            at: [side * 0.04, 0.28, 0.01],
            scale: [0.15, 0.21, 0.07],
            turn: [0, 0, side * -0.32],
          });
          s.add(f.drop, {
            color: LEAFTOP,
            top: 0xd8f8b8,
            at: [side * -0.07, 0.2, 0.02],
            scale: [0.075, 0.11, 0.05],
            turn: [0, 0, side * 0.52],
          });
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [-0.3, 0.22, -0.25], turn: [0.1, 0.15, 0.78 + p.tail * 0.42] }, () => {
        s.add(f.stick, { color: LEAF, top: LEAFTOP, at: [0, 0.12, 0], scale: [0.05, 0.24, 0.05] });
        for (const split of [-1, 1] as const) {
          s.add(f.drop, {
            color: LEAF,
            top: LEAFTOP,
            at: [split * 0.08, 0.26, 0],
            scale: [0.095, 0.13, 0.06],
            turn: [0, 0, split * -0.5],
          });
        }
      });
    },
  },
  'puffle-black': {
    coat: 0x5d4f72,
    coatTop: 0x7e6e96,
    belly: 0xc2a8e8,
    feet: 0x423654,
    hands: 0x423654,
    cheek: 0xd88cc6,
    eye: 0x2d203d,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.56, -0.02], turn: [-0.28, 0, p.tail * 0.08] }, () => {
        const shards: [number, number, number, number, number, number, number, number][] = [
          [0, 0.34, -0.06, 0.16, 0.62, -0.1, 0.3, 0.04],
          [0.04, 0.22, 0.12, 0.12, 0.44, -0.02, 0.7, -0.14],
          [-0.2, 0.22, -0.02, 0.13, 0.46, -0.14, 0.15, 0.34],
          [0.2, 0.2, -0.04, 0.12, 0.42, -0.16, 0.5, -0.36],
        ];
        for (const [x, y, z, sx, sy, rx, ry, rz] of shards) {
          s.add(f.spike, {
            color: 0x403452,
            top: 0x907cb4,
            at: [x, y, z],
            scale: [sx, sy, sx],
            turn: [rx, ry, rz],
          });
        }
        s.add(f.gem, { color: LILAC, top: 0xeadcff, at: [0, 0.08, 0.09], scale: [0.12, 0.1, 0.1] });
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.54, 0.36, -0.02], turn: [0.05, side * -0.2, side * (-0.65 + p.ears * 0.45)] }, () => {
          s.add(f.cone, { color: 0x5d4f72, top: 0x7e6e96, at: [0, 0.16, 0], scale: [0.16, 0.34, 0.08] });
          s.add(f.cone, {
            color: 0x5d4f72,
            top: 0x73638a,
            at: [side * 0.09, 0.08, -0.01],
            scale: [0.09, 0.2, 0.06],
            turn: [0, 0, side * -0.5],
          });
          s.add(f.cone, { color: 0xc2a8e8, bare: true, at: [0, 0.13, 0.044], scale: [0.085, 0.21, 0.04] });
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [0.3, 0.2, -0.25], turn: [0.1, -0.1, -0.92 - p.tail * 0.45] }, () => {
        s.add(f.stick, { color: 0x423654, top: 0x6a5a82, at: [0, 0.14, 0], scale: [0.05, 0.28, 0.05] });
        s.add(f.gem, { color: 0x423654, top: LILAC, at: [0, 0.31, 0], scale: [0.12, 0.15, 0.07] });
      });
    },
  },
  'puffle-purple': {
    coat: 0xa486d6,
    coatTop: 0xd2bef5,
    belly: 0xf0e8ff,
    feet: 0x7e60b5,
    hands: 0x7e60b5,
    cheek: ROSE,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.56, 0.01], turn: [0.06, 0, p.tail * 0.1] }, () => {
        s.add(f.pebble, { color: 0x7e54ba, top: LILAC, at: [0, 0.04, 0], scale: [0.32, 0.1, 0.26] });
        const points: [number, number, number, number, number, number, number][] = [
          [0, 0.22, 0, 0.2, 0.28, -0.04, -0.06],
          [-0.2, 0.15, 0.04, 0.15, 0.22, -0.08, 0.44],
          [0.22, 0.16, -0.02, 0.16, 0.24, 0.06, -0.48],
          [0.06, 0.1, 0.16, 0.12, 0.16, -0.34, -0.22],
          [-0.12, 0.14, -0.14, 0.13, 0.2, 0.32, 0.26],
        ];
        for (const [x, y, z, sx, sy, rx, rz] of points) {
          s.add(f.crystal, {
            color: 0xe6c8ff,
            top: 0x804ec2,
            at: [x, y, z],
            scale: [sx, sy, sx],
            turn: [Math.PI + rx, 0, rz],
          });
        }
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.58, 0.22, -0.02], turn: [0.05, side * -0.15, side * (-0.55 + p.ears * 0.42)] }, () => {
          s.add(f.arc, {
            color: 0xa486d6,
            top: 0xd2bef5,
            at: [side * 0.14, 0.1, 0],
            scale: [0.2, 0.22, 0.42],
            turn: [0, 0, side * -0.55],
          });
          s.add(f.ball, { color: 0xcab4f5, top: 0xf0e8ff, at: [side * 0.26, 0.03, 0.02], scale: [0.095, 0.095, 0.08] });
          s.add(f.ball, { color: 0x8654c8, top: 0xe6c8ff, at: [side * 0.17, 0.06, 0.06], scale: 0.055 });
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [-0.32, 0.24, -0.24], turn: [0.1, 0.2, 0.2 + p.tail * 0.35] }, () => {
        s.add(f.arc, { color: 0xa486d6, top: 0xd2bef5, at: [-0.14, 0.06, 0], scale: [0.22, 0.22, 0.44], turn: [0, 0, 0.3] });
        s.add(f.arc, {
          color: 0x9474cc,
          top: 0xc8b2f2,
          at: [-0.18, 0.03, 0.02],
          scale: [0.13, 0.13, 0.38],
          turn: [0, 0, Math.PI + 0.4],
        });
        s.add(f.ball, { color: 0xe4d4ff, top: SNOW, at: [-0.14, 0.04, 0.04], scale: 0.085 });
      });
    },
  },
  'puffle-red': {
    coat: 0xe87484,
    coatTop: 0xffb2bc,
    belly: 0xffeef0,
    feet: 0xc24f64,
    hands: 0xc24f64,
    cheek: 0xff929e,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.56, 0], turn: [0, 0, p.tail * 0.1] }, () => {
        s.add(f.pillow, { color: 0xc84464, top: 0xee7c94, at: [0, 0.04, 0.01], scale: [0.18, 0.12, 0.54] });
        const mohawk: [number, number, number, number, number, number][] = [
          [0.14, 0.24, 0.14, 0.34, 0.17, 0.38],
          [0.26, 0.02, 0.17, 0.48, 0.21, 0.02],
          [0.18, -0.22, 0.15, 0.4, 0.19, -0.36],
        ];
        for (const [y, z, sx, sy, sz, rx] of mohawk) {
          s.add(f.spike, { color: 0xba3256, top: 0xff96ae, at: [0, y, z], scale: [sx, sy, sz], turn: [rx, 0, 0] });
        }
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.44, 0.48, 0.06], turn: [0.15, 0, side * (-0.48 + p.ears * 0.32)] }, () => {
          s.add(f.tube, { color: 0xc24f64, top: 0xe87484, at: [0, 0.02, 0], scale: [0.125, 0.06, 0.125] });
          s.add(f.drop, { color: 0xf4d2b8, top: PAPER, at: [0, 0.12, 0], scale: [0.11, 0.14, 0.11] });
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [0.28, 0.2, -0.25], turn: [0.1, -0.1, -0.78 - p.tail * 0.4] }, () => {
        s.add(f.cone, { color: 0xe87484, top: 0xffb2bc, at: [0, 0.16, 0], scale: [0.13, 0.34, 0.13] });
        s.add(f.spike, { color: 0xba3256, top: 0xff96ae, at: [-0.08, 0.12, 0], scale: [0.065, 0.12, 0.065], turn: [0, 0, 1.2] });
        s.add(f.spike, { color: 0xba3256, top: 0xff96ae, at: [-0.05, 0.24, 0], scale: [0.055, 0.1, 0.055], turn: [0, 0, 1.1] });
      });
    },
  },
  'puffle-yellow': {
    coat: 0xf7cf68,
    coatTop: 0xfff0a8,
    belly: 0xfffbe0,
    feet: 0xdca542,
    hands: 0xdca542,
    cheek: 0xff9d94,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.58, 0.02], turn: [0.04, 0, p.tail * 0.12] }, () => {
        s.add(f.star, { color: 0xefa42c, top: 0xfff49e, at: [0, 0.26, 0], scale: [0.28, 0.28, 0.36], turn: [0, 0, 0.06] });
        s.add(f.star, { color: 0xfff9cc, bare: true, at: [0, 0.26, 0.072], scale: [0.15, 0.15, 0.14], turn: [0, 0, 0.06] });
        for (const side of [-1, 1] as const) {
          s.add(f.ball, { color: GOLD, top: LAMP, at: [side * 0.21, 0.06, 0.04], scale: [0.075, 0.065, 0.075] });
        }
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.54, 0.44, -0.04], turn: [0.06, side * -0.15, side * (-0.55 + p.ears * 0.3)] }, () => {
          s.add(f.ball, { color: 0xf7cf68, top: 0xfff0a8, at: [0, 0.16, 0], scale: [0.25, 0.25, 0.085] });
          s.add(f.ball, { color: 0xffd2c4, bare: true, at: [0, 0.15, 0.048], scale: [0.15, 0.15, 0.05] });
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [-0.28, 0.2, -0.25], turn: [0.1, 0.15, 0.65 + p.tail * 0.45] }, () => {
        s.add(f.arc, { color: 0xdca542, top: GOLD, at: [-0.08, 0.12, 0], scale: [0.16, 0.18, 0.34], turn: [0, 0, -0.4] });
        s.add(f.star, { color: GOLD, top: 0xfff8be, at: [-0.22, 0.2, 0.02], scale: [0.11, 0.11, 0.16] });
      });
    },
  },
  'puffle-white': {
    coat: 0xebf2fc,
    coatTop: SNOW,
    belly: 0xf7f2ff,
    feet: 0xc2d0ea,
    hands: 0xc2d0ea,
    cheek: BLUSH,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.58, 0.02], turn: [0.06, 0, p.tail * 0.1] }, () => {
        s.add(f.ring, { color: PALE, top: 0xeaf4ff, at: [0, 0.05, 0], scale: [0.24, 0.24, 0.36], turn: [Math.PI / 2, 0, 0] });
        s.add(f.ball, { color: 0xffeef4, top: SNOW, at: [0, 0.22, 0], scale: 0.21 });
        s.add(f.ball, { color: 0xe0f0ff, top: SNOW, at: [-0.2, 0.12, 0.04], scale: 0.13 });
        s.add(f.ball, { color: CREAM, top: SNOW, at: [0.2, 0.13, 0.02], scale: 0.14 });
        s.add(f.ball, { color: 0xeee6ff, top: SNOW, at: [0.04, 0.26, -0.15], scale: 0.11 });
        s.add(f.ball, { color: SNOW, bare: true, at: [-0.06, 0.29, 0.18], scale: 0.045 });
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.62, 0.18, -0.02], turn: [0.04, side * -0.12, side * (-0.95 + p.ears * 0.4)] }, () => {
          s.add(f.drop, { color: PALE, top: SNOW, at: [0, 0.16, 0], scale: [0.1, 0.18, 0.07] });
          s.add(f.drop, {
            color: 0xdfeafa,
            top: SNOW,
            at: [side * -0.09, 0.11, 0.01],
            scale: [0.08, 0.14, 0.06],
            turn: [0, 0, side * 0.62],
          });
          s.add(f.drop, {
            color: 0xdfeafa,
            top: SNOW,
            at: [side * 0.09, 0.1, 0.01],
            scale: [0.08, 0.14, 0.06],
            turn: [0, 0, side * -0.62],
          });
          s.add(f.ball, { color: CRYSTAL, top: SNOW, at: [0, 0.06, 0.05], scale: 0.055 });
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [0.3, 0.24, -0.25], turn: [0.05, 0, -0.35 - p.tail * 0.3] }, () => {
        const puffs: [number, number, number, number, number, number][] = [
          [0.08, 0.08, 0, 0.18, 0.16, 0.15],
          [0.14, 0.2, 0.02, 0.14, 0.13, 0.13],
          [0.24, 0.09, -0.01, 0.13, 0.12, 0.12],
          [-0.02, 0.04, 0.03, 0.13, 0.12, 0.12],
        ];
        for (const [x, y, z, sx, sy, sz] of puffs) {
          s.add(f.ball, { color: PALE, top: SNOW, at: [x, y, z], scale: [sx, sy, sz] });
        }
      });
    },
  },
  'puffle-orange': {
    coat: 0xf49d64,
    coatTop: 0xffcfa0,
    belly: 0xfff4e4,
    feet: 0xd47644,
    hands: 0xd47644,
    cheek: 0xff928c,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.56, 0.02], turn: [0.06, 0, p.tail * 0.1] }, () => {
        s.add(f.dome, { color: 0xf08c3a, top: GOLD, at: [0, 0.02, 0], scale: [0.28, 0.15, 0.18] });
        const rays: [number, number, number, number, number][] = [
          [0, 0.25, 0.1, 0.18, 0],
          [-0.16, 0.21, 0.09, 0.155, 0.46],
          [0.16, 0.21, 0.09, 0.155, -0.46],
          [-0.28, 0.12, 0.08, 0.13, 0.92],
          [0.28, 0.12, 0.08, 0.13, -0.92],
        ];
        for (const [x, y, sx, sy, rz] of rays) {
          s.add(f.drop, { color: 0xe67c30, top: 0xffe484, at: [x, y, 0], scale: [sx, sy, sx], turn: [0, 0, rz] });
        }
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.48, 0.44, -0.02], turn: [0.06, side * -0.18, side * (-0.52 + p.ears * 0.42)] }, () => {
          s.add(f.cone, { color: 0xf49d64, top: 0xffc896, at: [0, 0.2, 0], scale: [0.18, 0.42, 0.11] });
          s.add(f.cone, { color: 0x9c5538, top: 0x7d402a, at: [0, 0.35, 0], scale: [0.095, 0.16, 0.065] });
          s.add(f.cone, { color: CREAM, bare: true, at: [0, 0.15, 0.058], scale: [0.1, 0.26, 0.048] });
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [-0.32, 0.22, -0.25], turn: [0.15, 0.2, 0.85 + p.tail * 0.4] }, () => {
        s.add(f.drop, { color: 0xf49d64, top: 0xffc896, at: [0, 0.28, 0], scale: [0.24, 0.32, 0.22] });
        s.add(f.drop, { color: CREAM, top: PAPER, at: [0, 0.52, 0], scale: [0.16, 0.17, 0.15] });
      });
    },
  },
  'puffle-brown': {
    coat: 0xb98c6e,
    coatTop: 0xe3bfa0,
    belly: 0xf8ebdc,
    feet: 0x8f664b,
    hands: 0x8f664b,
    cheek: ROSE,
    head: HEAD,
    body: BODY,
    onHead: (s, p) => {
      s.group({ at: [0, 0.56, 0.02], turn: [0.06, 0, p.tail * 0.08] }, () => {
        const moss: [number, number, number, number, number, number][] = [
          [-0.22, 0.06, 0.08, 0.15, 0.1, 0.13],
          [0.22, 0.05, 0.06, 0.14, 0.09, 0.12],
          [0, 0.05, 0.16, 0.16, 0.09, 0.12],
          [-0.12, 0.06, -0.12, 0.14, 0.09, 0.12],
          [0.14, 0.06, -0.11, 0.14, 0.09, 0.12],
        ];
        for (const [x, y, z, sx, sy, sz] of moss) {
          s.add(f.blob, { color: LEAF, top: LEAFTOP, at: [x, y, z], scale: [sx, sy, sz] });
        }
        s.add(f.ball, { color: LEAFTOP, top: 0xdcf7b4, at: [0.14, 0.11, 0.14], scale: 0.055 });
        s.group({ at: [-0.02, 0.04, 0], turn: [0.02, 0.2, -0.08] }, () => {
          s.add(f.stick, { color: 0x766460, top: 0xbaa8a0, at: [0, 0.18, 0], scale: [0.16, 0.32, 0.16] });
          s.add(f.cone, { color: 0xbaa8a0, top: 0xeee4dc, at: [0, 0.415, 0], scale: [0.16, 0.16, 0.16] });
        });
        s.group({ at: [0.16, 0.02, 0.02], turn: [0.06, 0, -0.45] }, () => {
          s.add(f.stick, { color: 0x6e5d5a, top: 0xb09d96, at: [0, 0.12, 0], scale: [0.11, 0.22, 0.11] });
          s.add(f.cone, { color: 0xb09d96, top: 0xe4d8d0, at: [0, 0.285, 0], scale: [0.11, 0.12, 0.11] });
        });
      });
      for (const side of [-1, 1] as const) {
        s.group({ at: [side * 0.52, 0.46, -0.02], turn: [0.05, side * -0.12, side * (-0.52 + p.ears * 0.28)] }, () => {
          s.add(f.ball, { color: 0xb98c6e, top: 0xe3bfa0, at: [0, 0.09, 0], scale: [0.18, 0.17, 0.14] });
          s.add(f.ball, { color: PLANK, bare: true, at: [0, 0.08, 0.09], scale: [0.1, 0.095, 0.065] });
        });
      }
    },
    behind: (s, p) => {
      s.group({ at: [0.26, 0.24, -0.26], turn: [0, 0, -0.2 - p.tail * 0.25] }, () => {
        s.add(f.ball, { color: 0xb98c6e, top: 0xe3bfa0, at: [0.1, 0.06, -0.02], scale: [0.16, 0.15, 0.15] });
        s.add(f.blob, { color: LEAF, top: LEAFTOP, at: [0.12, 0.16, 0], scale: [0.075, 0.055, 0.065] });
      });
    },
  },
};

import { forms as f } from '../kit/sculpt';
import type { Critter } from '../kit/critter';
import { BLUSH, CREAM, DEEP, GOLD, LAMP, LEAF, LEAFTOP, LILAC, PALE, PAPER, ROSE, SNOW } from '../kit/palette';

export const GEMLINGS: Record<string, Critter> = {
  'puffle-blue': {
    coat: 0x6c9ce6,
    coatTop: 0xaad0ff,
    belly: 0xe2f0ff,
    cheek: ROSE,
    fluff: true,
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
    },
  },
  'puffle-pink': {
    coat: ROSE,
    coatTop: 0xffd4df,
    belly: 0xfff0f5,
    cheek: 0xff8ea6,
    fluff: true,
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
    },
  },
  'puffle-green': {
    coat: 0x6ec29a,
    coatTop: 0xb0e8c8,
    belly: 0xe6faee,
    cheek: BLUSH,
    fluff: true,
    onHead: (s, p) => {
      s.group({ at: [0, 0.56, 0.02], turn: [0.08, 0, p.tail * 0.08] }, () => {
        s.add(f.pillow, { color: LEAF, top: LEAFTOP, at: [0, 0.04, 0], scale: [0.48, 0.12, 0.36] });
        s.add(f.box, { color: 0x3ea878, top: 0x7ee0ac, at: [0, 0.19, 0], scale: [0.46, 0.28, 0.32] });
        s.add(f.box, { color: 0x5cc994, top: 0xb0f4cf, at: [0, 0.34, 0], scale: [0.35, 0.12, 0.24] });
        s.add(f.box, { color: 0x9ef0c6, top: 0xe8fff2, at: [0, 0.42, 0], scale: [0.22, 0.085, 0.16] });
        s.add(f.box, { color: 0xc2fce0, bare: true, at: [0, 0.2, 0.155], scale: [0.26, 0.14, 0.03] });
      });
    },
  },
  'puffle-black': {
    coat: 0x5d4f72,
    coatTop: 0x7e6e96,
    belly: 0xc2a8e8,
    cheek: 0xd88cc6,
    eye: 0x2d203d,
    fluff: true,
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
    },
  },
  'puffle-purple': {
    coat: 0xa486d6,
    coatTop: 0xd2bef5,
    belly: 0xf0e8ff,
    cheek: ROSE,
    fluff: true,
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
    },
  },
  'puffle-red': {
    coat: 0xe87484,
    coatTop: 0xffb2bc,
    belly: 0xffeef0,
    cheek: 0xff929e,
    fluff: true,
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
    },
  },
  'puffle-yellow': {
    coat: 0xf7cf68,
    coatTop: 0xfff0a8,
    belly: 0xfffbe0,
    cheek: 0xff9d94,
    fluff: true,
    onHead: (s, p) => {
      s.group({ at: [0, 0.58, 0.02], turn: [0.04, 0, p.tail * 0.12] }, () => {
        s.add(f.star, { color: 0xefa42c, top: 0xfff49e, at: [0, 0.26, 0], scale: [0.28, 0.28, 0.36], turn: [0, 0, 0.06] });
        s.add(f.star, { color: 0xfff9cc, bare: true, at: [0, 0.26, 0.072], scale: [0.15, 0.15, 0.14], turn: [0, 0, 0.06] });
        for (const side of [-1, 1] as const) {
          s.add(f.ball, { color: GOLD, top: LAMP, at: [side * 0.21, 0.06, 0.04], scale: [0.075, 0.065, 0.075] });
        }
      });
    },
  },
  'puffle-white': {
    coat: 0xebf2fc,
    coatTop: SNOW,
    belly: 0xf7f2ff,
    cheek: BLUSH,
    fluff: true,
    onHead: (s, p) => {
      s.group({ at: [0, 0.58, 0.02], turn: [0.06, 0, p.tail * 0.1] }, () => {
        s.add(f.ring, { color: PALE, top: 0xeaf4ff, at: [0, 0.05, 0], scale: [0.24, 0.24, 0.36], turn: [Math.PI / 2, 0, 0] });
        s.add(f.ball, { color: 0xffeef4, top: SNOW, at: [0, 0.22, 0], scale: 0.21 });
        s.add(f.ball, { color: 0xe0f0ff, top: SNOW, at: [-0.2, 0.12, 0.04], scale: 0.13 });
        s.add(f.ball, { color: CREAM, top: SNOW, at: [0.2, 0.13, 0.02], scale: 0.14 });
        s.add(f.ball, { color: 0xeee6ff, top: SNOW, at: [0.04, 0.26, -0.15], scale: 0.11 });
        s.add(f.ball, { color: SNOW, bare: true, at: [-0.06, 0.29, 0.18], scale: 0.045 });
      });
    },
  },
  'puffle-orange': {
    coat: 0xf49d64,
    coatTop: 0xffcfa0,
    belly: 0xfff4e4,
    cheek: 0xff928c,
    fluff: true,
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
    },
  },
  'puffle-brown': {
    coat: 0xb98c6e,
    coatTop: 0xe3bfa0,
    belly: 0xf8ebdc,
    cheek: ROSE,
    fluff: true,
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
    },
  },
};

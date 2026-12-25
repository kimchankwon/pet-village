import type Phaser from 'phaser';
import { onCanvas } from './ground';

export type BackdropKind = 'hills' | 'sky' | 'hall' | 'cafe' | 'sea' | 'stage' | 'theatre';

export interface BackdropPlan {
  floor: number;
  top?: number;
  horizon?: number;
}

type Painter = (context: CanvasRenderingContext2D, wide: number, tall: number, at: { floor: number; horizon: number }) => void;

const BUNTING = ['#f7a8b8', '#ffd982', '#9fd8c0', '#a9bbe2', '#fffaf6'];

const scatter = (i: number, salt: number) => {
  const roll = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return roll - Math.floor(roll);
};

function sweep(context: CanvasRenderingContext2D, top: number, bottom: number, stops: string[]) {
  const wash = context.createLinearGradient(0, top, 0, bottom);
  stops.forEach((colour, index) => wash.addColorStop(index / (stops.length - 1), colour));
  return wash;
}

function glow(context: CanvasRenderingContext2D, x: number, y: number, reach: number, rgb: string, strength: number) {
  const light = context.createRadialGradient(x, y, 0, x, y, reach);
  light.addColorStop(0, `rgba(${rgb},${strength})`);
  light.addColorStop(1, `rgba(${rgb},0)`);
  context.fillStyle = light;
  context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
}

function cloud(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
  for (const [colour, drop] of [['rgba(214,222,242,0.75)', size * 0.1], ['rgba(255,255,255,0.95)', 0]] as const) {
    context.fillStyle = colour;
    context.beginPath();
    for (const [dx, dy, radius] of [[-0.62, 0.05, 0.3], [-0.24, -0.14, 0.4], [0.22, -0.08, 0.36], [0.6, 0.07, 0.27]] as const) {
      context.moveTo(x + dx * size + radius * size, y + dy * size + drop);
      context.arc(x + dx * size, y + dy * size + drop, radius * size, 0, 7);
    }
    context.roundRect(x - size * 0.9, y, size * 1.8, size * 0.34 + drop, size * 0.17);
    context.fill();
  }
}

function pine(context: CanvasRenderingContext2D, x: number, y: number, tall: number, shade: string, snow: string) {
  context.fillStyle = '#b58f7c';
  context.beginPath();
  context.roundRect(x - tall * 0.05, y - tall * 0.16, tall * 0.1, tall * 0.18, tall * 0.03);
  context.fill();
  for (let tier = 0; tier < 3; tier++) {
    const base = y - tall * (0.12 + tier * 0.25);
    const half = tall * (0.32 - tier * 0.07);
    const rise = tall * 0.4;
    context.fillStyle = shade;
    context.beginPath();
    context.moveTo(x, base - rise);
    context.quadraticCurveTo(x + half * 0.5, base - rise * 0.4, x + half, base - tall * 0.03);
    context.quadraticCurveTo(x, base + tall * 0.07, x - half, base - tall * 0.03);
    context.quadraticCurveTo(x - half * 0.5, base - rise * 0.4, x, base - rise);
    context.fill();
    context.fillStyle = snow;
    context.beginPath();
    context.moveTo(x, base - rise);
    context.quadraticCurveTo(x + half * 0.3, base - rise * 0.62, x + half * 0.5, base - rise * 0.42);
    context.quadraticCurveTo(x, base - rise * 0.24, x - half * 0.5, base - rise * 0.42);
    context.quadraticCurveTo(x - half * 0.3, base - rise * 0.62, x, base - rise);
    context.fill();
  }
}

function ridge(context: CanvasRenderingContext2D, wide: number, tall: number, line: (x: number) => number, fill: string | CanvasGradient) {
  context.fillStyle = fill;
  context.beginPath();
  context.moveTo(0, tall);
  for (let x = 0; x <= wide + 8; x += 8) context.lineTo(x, line(x));
  context.lineTo(wide, tall);
  context.fill();
}

function bunting(context: CanvasRenderingContext2D, wide: number, y: number, sag: number, spans: number) {
  const span = wide / spans;
  for (let s = 0; s < spans; s++) {
    const from = s * span;
    context.strokeStyle = '#c9b3cf';
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(from, y);
    context.quadraticCurveTo(from + span / 2, y + sag * 2, from + span, y);
    context.stroke();
    const flags = Math.round(span / 44);
    for (let i = 0; i < flags; i++) {
      const t = (i + 0.5) / flags;
      const x = from + t * span;
      const hang = y + sag * 4 * t * (1 - t);
      context.fillStyle = BUNTING[(i + s) % BUNTING.length]!;
      context.beginPath();
      context.moveTo(x - 12, hang);
      context.lineTo(x + 12, hang);
      context.quadraticCurveTo(x + 5, hang + 14, x, hang + 24);
      context.quadraticCurveTo(x - 5, hang + 14, x - 12, hang);
      context.fill();
    }
  }
}

function snowfield(context: CanvasRenderingContext2D, wide: number, tall: number, from: number) {
  context.fillStyle = sweep(context, from, tall, ['#ffffff', '#eef2fc', '#dfe6f7']);
  context.fillRect(0, from, wide, tall - from);
  context.fillStyle = 'rgba(190,204,234,0.35)';
  for (let i = 0; i < wide / 90; i++) {
    const x = (i * 211) % wide;
    const y = from + 18 + ((i * 97) % Math.max(20, tall - from - 20));
    context.beginPath();
    context.ellipse(x, y, 26 + (i % 4) * 9, 4 + (i % 3), 0, 0, 7);
    context.fill();
  }
}

function paintSky(context: CanvasRenderingContext2D, wide: number, tall: number, horizon: number) {
  context.fillStyle = sweep(context, 0, horizon, ['#b9cbf0', '#dfe4f8', '#fdeef0']);
  context.fillRect(0, 0, wide, tall);
  glow(context, wide * 0.78, horizon * 0.42, horizon * 0.75, '255,240,205', 0.85);
  for (let i = 0; i < Math.ceil(wide / 260); i++) cloud(context, 130 + i * 270 + (i % 2) * 40, horizon * (0.2 + (i % 3) * 0.14), 58 + (i % 3) * 16);
}

const hills: Painter = (context, wide, tall, { floor, horizon }) => {
  paintSky(context, wide, tall, horizon);
  ridge(context, wide, tall, (x) => horizon - 74 - Math.sin(x / 170) * 36 - Math.sin(x / 67) * 9, '#cfd8f2');
  ridge(context, wide, tall, (x) => horizon - 34 - Math.sin(x / 130 + 2) * 24, '#dfe6f8');
  for (let i = 0; i < wide / 46; i++) {
    const x = i * 46 + ((i * 29) % 21);
    pine(context, x, horizon + 8 - Math.sin(x / 130 + 2) * 12, 54 + ((i * 17) % 30), '#a9cdbf', '#f4f8ff');
  }
  ridge(context, wide, tall, (x) => horizon + 6 + Math.sin(x / 210) * 8, '#f1f4fd');
  for (let i = 0; i < wide / 210; i++) {
    const x = 40 + i * 214 + ((i * 53) % 60);
    pine(context, x, horizon + 34 + (i % 2) * 14, 104 + ((i * 31) % 34), '#83bfa8', '#ffffff');
  }
  snowfield(context, wide, tall, floor);
};

const sky: Painter = (context, wide, tall, { floor, horizon }) => {
  paintSky(context, wide, tall, horizon);
  ridge(context, wide, tall, (x) => horizon - 60 - Math.sin(x / 190) * 40 - Math.sin(x / 71) * 9, '#cfd8f2');
  ridge(context, wide, tall, (x) => horizon - 18 - Math.sin(x / 140 + 2) * 22, '#e2e8f9');
  for (let i = 0; i < wide / 60; i++) pine(context, i * 60 + ((i * 29) % 25), horizon + 18, 58 + ((i * 17) % 34), '#a9cdbf', '#f4f8ff');
  snowfield(context, wide, tall, floor);
};

function planks(context: CanvasRenderingContext2D, wide: number, tall: number, from: number, stops: string[], seam: string) {
  context.fillStyle = sweep(context, from, tall, stops);
  context.fillRect(0, from, wide, tall - from);
  context.strokeStyle = seam;
  context.lineWidth = 2;
  for (let i = -8; i <= 8; i++) {
    context.beginPath();
    context.moveTo(wide / 2 + i * (wide / 13), from);
    context.lineTo(wide / 2 + i * (wide / 8), tall);
    context.stroke();
  }
  context.fillStyle = 'rgba(120,90,130,0.14)';
  context.fillRect(0, from, wide, 7);
}

function pane(context: CanvasRenderingContext2D, x: number, y: number, wide: number, tall: number) {
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.roundRect(x - 9, y - 9, wide + 18, tall + 18, 26);
  context.fill();
  context.save();
  context.beginPath();
  context.roundRect(x, y, wide, tall, 18);
  context.clip();
  context.fillStyle = sweep(context, y, y + tall, ['#b9cbf0', '#fdeef0']);
  context.fillRect(x, y, wide, tall);
  cloud(context, x + wide * 0.35, y + tall * 0.35, 26);
  context.fillStyle = '#f4f7ff';
  context.beginPath();
  context.ellipse(x + wide * 0.3, y + tall * 1.02, wide * 0.6, tall * 0.28, 0, 0, 7);
  context.ellipse(x + wide * 0.9, y + tall * 1.05, wide * 0.5, tall * 0.36, 0, 0, 7);
  context.fill();
  pine(context, x + wide * 0.74, y + tall * 0.9, tall * 0.5, '#9bcab7', '#ffffff');
  context.restore();
  context.fillStyle = '#ffffff';
  context.fillRect(x + wide / 2 - 3, y, 6, tall);
  context.beginPath();
  context.roundRect(x - 18, y + tall + 6, wide + 36, 12, 6);
  context.fill();
}

const indoor = (wall: string[], stripe: string, dado: string, floorTone: string[]): Painter => (context, wide, tall, { floor, horizon }) => {
  context.fillStyle = sweep(context, 0, floor, wall);
  context.fillRect(0, 0, wide, floor);
  context.fillStyle = stripe;
  for (let x = 0; x < wide; x += 64) context.fillRect(x, 0, 32, floor);
  const panes = Math.max(1, Math.floor(wide / 430));
  for (let i = 0; i < panes; i++) {
    const middle = ((i + 0.5) * wide) / panes;
    pane(context, middle - 74, horizon - 176, 148, 126);
    glow(context, middle, horizon - 110, 210, '255,244,220', 0.4);
  }
  context.fillStyle = dado;
  context.fillRect(0, horizon, wide, floor - horizon);
  context.fillStyle = '#ffffff';
  context.fillRect(0, horizon - 5, wide, 10);
  context.strokeStyle = 'rgba(255,255,255,0.7)';
  context.lineWidth = 4;
  for (let x = 24; x < wide; x += 128) {
    context.beginPath();
    context.roundRect(x, horizon + 20, 104, Math.max(8, floor - horizon - 38), 14);
    context.stroke();
  }
  planks(context, wide, tall, floor, floorTone, 'rgba(150,115,120,0.2)');
};

const sea: Painter = (context, wide, tall, { floor, horizon }) => {
  paintSky(context, wide, tall, horizon);
  ridge(context, wide * 0.36, tall, (x) => horizon - 34 * Math.sin((x / (wide * 0.36)) * Math.PI) - 8 * Math.sin(x / 40), '#cfd8f2');
  context.save();
  context.translate(wide * 0.7, 0);
  ridge(context, wide * 0.24, tall, (x) => horizon - 24 * Math.sin((x / (wide * 0.24)) * Math.PI), '#d9e1f6');
  context.restore();
  context.fillStyle = sweep(context, horizon, floor, ['#a9c9ee', '#8dbce6', '#a5d6e6']);
  context.fillRect(0, horizon, wide, tall - horizon);
  context.fillStyle = 'rgba(255,255,255,0.75)';
  context.fillRect(0, horizon - 1, wide, 3);
  context.strokeStyle = 'rgba(255,255,255,0.45)';
  context.lineCap = 'round';
  for (let i = 0; i < wide / 22; i++) {
    const y = horizon + 14 + scatter(i, 3) * Math.max(20, floor - horizon - 40);
    const near = (y - horizon) / (floor - horizon);
    const x = scatter(i, 11) * wide;
    context.lineWidth = 1.5 + near * 2;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + 9 + near * 12, y - 3 - near * 3, x + 18 + near * 26, y);
    context.stroke();
  }
  const shore = (x: number, lift: number) => floor - lift + Math.sin(x / 95) * 9 + Math.sin(x / 41) * 3;
  ridge(context, wide, tall, (x) => shore(x, 16), 'rgba(255,255,255,0.8)');
  ridge(context, wide, tall, (x) => shore(x, 5), sweep(context, floor, tall, ['#fdf0dc', '#f6e2c6']));
  context.fillStyle = 'rgba(222,192,150,0.45)';
  for (let i = 0; i < wide / 16; i++) {
    context.beginPath();
    context.ellipse((i * 137) % wide, floor + 18 + ((i * 71) % Math.max(10, tall - floor - 20)), 3, 1.6, 0, 0, 7);
    context.fill();
  }
};

function curtains(context: CanvasRenderingContext2D, wide: number, floor: number, tones: [string, string, string], swag: string) {
  const reach = Math.min(190, wide * 0.17);
  for (const side of [0, 1]) {
    for (let fold = 0; fold < 6; fold++) {
      const near = fold / 6;
      const x = side ? wide - (near + 1 / 6) * reach : near * reach;
      const cloth = context.createLinearGradient(x, 0, x + reach / 6, 0);
      cloth.addColorStop(0, tones[0]);
      cloth.addColorStop(0.5, tones[1]);
      cloth.addColorStop(1, tones[2]);
      context.fillStyle = cloth;
      context.beginPath();
      context.roundRect(x, -20, reach / 6 + 1, floor + 20 - near * 26, [0, 0, 10, 10]);
      context.fill();
    }
  }
  const drops = Math.max(4, Math.round(wide / 220));
  for (let i = 0; i < drops; i++) {
    const cloth = context.createLinearGradient(0, 0, 0, 74);
    cloth.addColorStop(0, tones[2]);
    cloth.addColorStop(1, tones[1]);
    context.fillStyle = cloth;
    context.beginPath();
    context.ellipse(((i + 0.5) * wide) / drops, -6, (wide / drops) * 0.56, 72, 0, 0, Math.PI);
    context.fill();
    context.strokeStyle = swag;
    context.lineWidth = 5;
    context.stroke();
  }
}

function beams(context: CanvasRenderingContext2D, wide: number, floor: number, colours: string[], strength: number) {
  const count = Math.max(4, Math.round(wide / 230));
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * wide) / count;
    const lean = (i % 2 ? 1 : -1) * 120;
    const beam = context.createLinearGradient(0, 0, 0, floor);
    beam.addColorStop(0, `rgba(${colours[i % colours.length]},${strength})`);
    beam.addColorStop(1, `rgba(${colours[i % colours.length]},0)`);
    context.fillStyle = beam;
    context.beginPath();
    context.moveTo(x - 12, -10);
    context.lineTo(x + 12, -10);
    context.lineTo(x + lean + 130, floor);
    context.lineTo(x + lean - 130, floor);
    context.fill();
  }
}

function boards(context: CanvasRenderingContext2D, wide: number, tall: number, floor: number, stops: string[], edge: string) {
  planks(context, wide, tall, floor, stops, 'rgba(255,255,255,0.22)');
  context.fillStyle = edge;
  context.fillRect(0, floor - 3, wide, 6);
}

const stage: Painter = (context, wide, tall, { floor }) => {
  context.fillStyle = sweep(context, 0, floor, ['#9aa6dc', '#c9b9e8', '#fbd5de']);
  context.fillRect(0, 0, wide, tall);
  beams(context, wide, floor, ['255,247,214', '255,214,226', '214,240,255'], 0.62);
  for (let i = 0; i < wide / 34; i++) {
    context.fillStyle = `rgba(255,255,255,${0.35 + (i % 4) * 0.12})`;
    context.beginPath();
    context.arc((i * 149) % wide, 40 + ((i * 83) % (floor * 0.72)), 2 + (i % 3), 0, 7);
    context.fill();
  }
  glow(context, wide / 2, floor, wide * 0.34, '255,246,214', 0.8);
  curtains(context, wide, floor, ['#f3a9bb', '#fbcbd5', '#e892a8'], '#ffe2a0');
  boards(context, wide, tall, floor, ['#f3d9c6', '#e8c4b0'], '#fffaf6');
};

const theatre: Painter = (context, wide, tall, { floor }) => {
  context.fillStyle = sweep(context, 0, floor, ['#372a52', '#54406f', '#7c5a86']);
  context.fillRect(0, 0, wide, tall);
  beams(context, wide, floor, ['255,220,150', '214,170,230'], 0.2);
  for (let i = 0; i < wide / 40; i++) {
    context.fillStyle = `rgba(255,224,160,${0.12 + (i % 4) * 0.07})`;
    context.beginPath();
    context.arc((i * 149) % wide, 40 + ((i * 83) % (floor * 0.8)), 1.6 + (i % 3), 0, 7);
    context.fill();
  }
  glow(context, wide / 2, floor + 10, wide * 0.36, '255,214,170', 0.32);
  curtains(context, wide, floor, ['#7a2f52', '#a3476c', '#5e2342'], '#e2b758');
  boards(context, wide, tall, floor, ['#5a4066', '#2f2445'], '#e2b758');
};

const PAINTERS: Record<BackdropKind, Painter> = {
  hills: (context, wide, tall, at) => {
    hills(context, wide, tall, at);
    bunting(context, wide, 6, 26, Math.max(2, Math.round(wide / 420)));
  },
  sky,
  hall: indoor(['#e4e2f6', '#f3e6f1'], 'rgba(255,255,255,0.28)', '#d3d6ef', ['#f4e3d3', '#ead0bd']),
  cafe: indoor(['#fde9e4', '#fff4ea'], 'rgba(255,255,255,0.4)', '#f7cac9', ['#f1d9c3', '#e6c4a8']),
  sea,
  stage,
  theatre,
};

export function layBackdrop(scene: Phaser.Scene, kind: BackdropKind, { floor, top = 0, horizon = floor - 90 }: BackdropPlan) {
  const { width, height } = scene.cameras.main;
  const wide = Math.ceil(width);
  const tall = Math.ceil(height);
  const key = `backdrop-${kind}-${wide}x${tall}-${Math.round(floor - top)}`;
  onCanvas(scene, key, wide, tall, (context, _wide, _tall, zoom) => {
    context.scale(zoom, zoom);
    PAINTERS[kind](context, wide, tall, { floor: floor - top, horizon: horizon - top });
  });
  return scene.add.image(0, top, key).setOrigin(0).setDepth(-100);
}

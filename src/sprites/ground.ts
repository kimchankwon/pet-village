import Phaser from 'phaser';
import { TILE } from '../systems/townMap';
import { shapeFrame } from './artwork';

type Has = (tx: number, ty: number) => boolean;
export type GroundKind = 'paving' | 'path' | 'sand' | 'sea' | 'snow';
export interface GroundLayer {
  kind: GroundKind;
  has: Has;
}

const LOOK: Record<GroundKind, { fill: string; rim: string; lip: number; speck: string[] }> = {
  paving: { fill: '#f4dcd8', rim: '#d9aeb4', lip: 5, speck: ['#fbeae5', '#efcfce', '#f7e3da', '#e9d6e8'] },
  path: { fill: '#f7ead6', rim: '#d8bfa4', lip: 5, speck: ['#fdf5e6', '#efdcc2', '#f3e2d6'] },
  sand: { fill: '#fae7c4', rim: '#e6c794', lip: 4, speck: ['#fff3da', '#f1d8ab'] },
  sea: { fill: '#86cfe8', rim: '#ffffff', lip: -7, speck: ['#a8e0f2', '#72c0de'] },
  snow: { fill: '#fbfdff', rim: '#cfdfe6', lip: 4, speck: ['#ffffff', '#eaf3f8'] },
};
const MEADOW = { fill: '#c8e6c0', light: '#d8f0cd', dark: '#b3d9ae', blade: '#97c79a', bloom: ['#ffffff', '#f9c3cf', '#b9c8ee', '#ffe28f'] };

function dice(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function roundedCells(has: Has, cols: number, rows: number, unit: number, round: number): Path2D {
  const path = new Path2D();
  const inside: Has = (tx, ty) => has(Math.min(cols - 1, Math.max(0, tx)), Math.min(rows - 1, Math.max(0, ty)));
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (let ty = 0; ty < rows; ty++) for (let tx = 0; tx < cols; tx++) {
    const x = tx * unit;
    const y = ty * unit;
    if (has(tx, ty)) {
      const radii = corners.map(([dx, dy]) => (!inside(tx + dx, ty) && !inside(tx, ty + dy) ? round : 0));
      path.roundRect(x, y, unit, unit, radii);
      continue;
    }
    for (const [dx, dy] of corners) {
      if (!inside(tx + dx, ty) || !inside(tx, ty + dy)) continue;
      const cx = dx < 0 ? x : x + unit;
      const cy = dy < 0 ? y : y + unit;
      path.moveTo(cx, cy);
      path.lineTo(cx - dx * round, cy);
      path.quadraticCurveTo(cx, cy, cx, cy - dy * round);
      path.closePath();
    }
  }
  return path;
}

function stones(context: CanvasRenderingContext2D, wide: number, tall: number, unit: number, speck: string[], random: () => number) {
  const row = unit / 3;
  for (let y = 0, line = 0; y < tall; y += row, line++) {
    let x = -random() * row;
    while (x < wide) {
      const run = row * (1.05 + random() * 0.7);
      context.fillStyle = speck[Math.floor(random() * speck.length)]!;
      context.globalAlpha = 0.55 + random() * 0.35;
      context.beginPath();
      context.roundRect(x + 1.5, y + 1.5, run - 3, row - 3, row * 0.3);
      context.fill();
      x += run;
    }
  }
  context.globalAlpha = 1;
}

function grains(context: CanvasRenderingContext2D, wide: number, tall: number, speck: string[], random: () => number) {
  for (let i = 0; i < (wide * tall) / 900; i++) {
    context.fillStyle = speck[Math.floor(random() * speck.length)]!;
    context.globalAlpha = 0.5 + random() * 0.4;
    context.beginPath();
    context.ellipse(random() * wide, random() * tall, 1.5 + random() * 3, 1 + random() * 1.6, 0, 0, 7);
    context.fill();
  }
  context.globalAlpha = 1;
}

function meadow(context: CanvasRenderingContext2D, wide: number, tall: number, random: () => number) {
  context.fillStyle = MEADOW.fill;
  context.fillRect(0, 0, wide, tall);
  for (let i = 0; i < (wide * tall) / 26000; i++) {
    const x = random() * wide;
    const y = random() * tall;
    const reach = 50 + random() * 110;
    const pick = random();
    const colour = pick < 0.45 ? '216,240,205' : pick < 0.72 ? '176,216,172' : '250,253,255';
    const patch = context.createRadialGradient(x, y, 0, x, y, reach);
    patch.addColorStop(0, `rgba(${colour},0.85)`);
    patch.addColorStop(0.65, `rgba(${colour},0.55)`);
    patch.addColorStop(1, `rgba(${colour},0)`);
    context.save();
    context.translate(0, y * 0.4);
    context.scale(1, 0.6);
    context.fillStyle = patch;
    context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    context.restore();
  }
  context.lineCap = 'round';
  for (let i = 0; i < (wide * tall) / 5200; i++) {
    const x = random() * wide;
    const y = random() * tall;
    if (random() < 0.8) {
      context.strokeStyle = MEADOW.blade;
      context.globalAlpha = 0.6;
      context.lineWidth = 2;
      context.beginPath();
      for (const lean of [-4, 0, 4]) {
        context.moveTo(x + lean * 0.5, y);
        context.quadraticCurveTo(x + lean * 0.6, y - 5, x + lean * 1.3, y - 7 - (lean ? 0 : 2));
      }
      context.stroke();
    } else {
      const bloom = MEADOW.bloom[Math.floor(random() * MEADOW.bloom.length)]!;
      context.globalAlpha = 0.95;
      context.fillStyle = bloom;
      for (let petal = 0; petal < 5; petal++) {
        const turn = (petal * Math.PI * 2) / 5;
        context.beginPath();
        context.arc(x + Math.cos(turn) * 2.6, y + Math.sin(turn) * 2.4, 2, 0, 7);
        context.fill();
      }
      context.fillStyle = bloom === '#ffe28f' ? '#ffffff' : '#ffd45c';
      context.beginPath();
      context.arc(x, y, 1.6, 0, 7);
      context.fill();
    }
  }
  context.globalAlpha = 1;
}

export function onCanvas(scene: Phaser.Scene, key: string, width: number, height: number, draw: (context: CanvasRenderingContext2D, wide: number, tall: number, zoom: number) => void) {
  if (!scene.textures.exists(key)) {
    const zoom = Math.min(2, 2048 / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * zoom);
    canvas.height = Math.round(height * zoom);
    draw(canvas.getContext('2d')!, canvas.width, canvas.height, zoom);
    shapeFrame(scene.textures.addCanvas(key, canvas)!.get(), width, height);
  }
  return key;
}

export function layGround(scene: Phaser.Scene, key: string, cols: number, rows: number, layers: GroundLayer[]) {
  onCanvas(scene, `ground-${key}`, cols * TILE, rows * TILE, (context, wide, tall, zoom) => {
    const random = dice(key.length * 7919 + cols);
    const unit = TILE * zoom;
    meadow(context, wide, tall, random);
    for (const { kind, has } of layers) {
      const look = LOOK[kind];
      const path = roundedCells(has, cols, rows, unit, unit * (kind === 'sand' || kind === 'sea' ? 0.45 : 0.4));
      context.fillStyle = look.rim;
      context.save();
      context.translate(0, look.lip * zoom * 0.75);
      context.fill(path);
      context.restore();
      context.save();
      context.clip(path);
      context.fillStyle = look.fill;
      context.fillRect(0, 0, wide, tall);
      if (kind === 'paving' || kind === 'path') stones(context, wide, tall, unit, look.speck, random);
      else grains(context, wide, tall, look.speck, random);
      context.restore();
    }
  });
  return scene.add.image(0, 0, `ground-${key}`).setOrigin(0).setDepth(-100);
}

export interface RoomLook {
  wall: string;
  stripe: string;
  trim: string;
  floor: string;
  plank: string;
}

export const ROOMS = {
  home: { wall: '#f9dcdc', stripe: '#fbe8e4', trim: '#ffffff', floor: '#efcfa6', plank: '#e2ba8b' },
  shop: { wall: '#d6e0f4', stripe: '#e4ebf9', trim: '#ffffff', floor: '#efd2ae', plank: '#e0bb92' },
  cafe: { wall: '#fbe6d3', stripe: '#fdf0e2', trim: '#fffaf2', floor: '#f3dcd6', plank: '#e8c6c2' },
} satisfies Record<string, RoomLook>;

export function layRoom(scene: Phaser.Scene, name: keyof typeof ROOMS, x: number, y: number, cols: number, rows: number, wallRows: number) {
  const look = ROOMS[name];
  onCanvas(scene, `room-${name}`, cols * TILE, rows * TILE, (context, wide, tall, zoom) => {
    const random = dice(name.length * 104729);
    const wallTall = wallRows * TILE * zoom;
    context.fillStyle = look.wall;
    context.fillRect(0, 0, wide, wallTall);
    context.fillStyle = look.stripe;
    for (let sx = 0; sx < wide; sx += 48 * zoom) context.fillRect(sx, 0, 24 * zoom, wallTall);
    context.globalAlpha = 0.5;
    context.fillStyle = look.trim;
    for (let sx = 12 * zoom, i = 0; sx < wide; sx += 24 * zoom, i++) for (let sy = (i % 2 ? 14 : 30) * zoom; sy < wallTall; sy += 34 * zoom) {
      context.save();
      context.translate(sx, sy);
      context.rotate(Math.PI / 4);
      context.fillRect(-2.4 * zoom, -2.4 * zoom, 4.8 * zoom, 4.8 * zoom);
      context.restore();
    }
    context.globalAlpha = 1;
    context.fillStyle = look.floor;
    context.fillRect(0, wallTall, wide, tall - wallTall);
    const board = 24 * zoom;
    for (let by = wallTall, line = 0; by < tall; by += board, line++) {
      context.fillStyle = look.plank;
      context.globalAlpha = 0.16 + random() * 0.22;
      context.fillRect(0, by, wide, board);
      context.globalAlpha = 0.75;
      context.fillRect(0, by, wide, 1.4 * zoom);
      for (let bx = (line % 2 ? 70 : 130) * zoom * (0.7 + random() * 0.5); bx < wide; bx += (120 + random() * 60) * zoom) context.fillRect(bx, by, 1.4 * zoom, board);
    }
    context.globalAlpha = 1;
    const shade = context.createLinearGradient(0, wallTall, 0, wallTall + 34 * zoom);
    shade.addColorStop(0, 'rgba(92,60,96,0.26)');
    shade.addColorStop(1, 'rgba(92,60,96,0)');
    context.fillStyle = shade;
    context.fillRect(0, wallTall, wide, 34 * zoom);
    context.fillStyle = look.trim;
    context.fillRect(0, wallTall - 9 * zoom, wide, 9 * zoom);
    context.fillStyle = 'rgba(92,60,96,0.18)';
    context.fillRect(0, wallTall - 1.6 * zoom, wide, 1.6 * zoom);
    context.fillRect(0, wallTall - 10.4 * zoom, wide, 1.4 * zoom);
    const edge = context.createLinearGradient(0, 0, 0, 24 * zoom);
    edge.addColorStop(0, 'rgba(92,60,96,0.2)');
    edge.addColorStop(1, 'rgba(92,60,96,0)');
    context.fillStyle = edge;
    context.fillRect(0, 0, wide, 24 * zoom);
  });
  return scene.add.image(x, y, `room-${name}`).setOrigin(0).setDepth(-100);
}

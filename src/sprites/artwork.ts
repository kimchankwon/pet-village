import Phaser from 'phaser';
import atlas from './atlas.json';

type Sprite = [sheet: string, x: number, y: number, wide: number, tall: number, width: number, height: number, body?: number];

const SPRITES = atlas as unknown as Record<string, Sprite>;
export const SHEETS = [...new Set(Object.values(SPRITES).map(([sheet]) => sheet))];

export function preloadArt(scene: Phaser.Scene) {
  for (const sheet of SHEETS) scene.load.image(sheet, `assets/art/${sheet}.webp`);
}

export function shapeFrame(frame: Phaser.Textures.Frame, width: number, height: number) {
  const size = frame as unknown as Record<string, number>;
  size.width = size.cutWidth = width;
  size.height = size.cutHeight = height;
  size.halfWidth = size.centerX = width / 2;
  size.halfHeight = size.centerY = height / 2;
  const data = (frame as unknown as { data: Record<'sourceSize' | 'spriteSourceSize', { w: number; h: number }> }).data;
  data.sourceSize.w = data.spriteSourceSize.w = width;
  data.sourceSize.h = data.spriteSourceSize.h = height;
}

export function sharedTexture(scene: Phaser.Scene, key: string, from: string): Phaser.Textures.Texture {
  const { textures } = scene;
  if (textures.exists(key)) return textures.get(key);
  return textures.addGLTexture(key, textures.get(from).source[0]!.glTexture!)!;
}

export function lowerArt(scene: Phaser.Scene, key: string, from: number): string {
  const name = `${key}-lower`;
  if (scene.textures.exists(name)) return name;
  const [sheet, x, y, wide, tall, width, height] = SPRITES[key]!;
  const skip = Math.round(tall * from);
  const frame = sharedTexture(scene, name, sheet).get('__BASE');
  frame.setSize(wide, tall - skip, x, y + skip);
  shapeFrame(frame, width, height * (1 - skip / tall));
  return name;
}

function softDisc(scene: Phaser.Scene, key: string, size: number, draw: (context: CanvasRenderingContext2D, size: number) => void) {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * 2;
  const context = canvas.getContext('2d')!;
  context.scale(2, 2);
  draw(context, size);
  const texture = scene.textures.addCanvas(key, canvas)!;
  shapeFrame(texture.get(), size, size);
}

export function sliceArt(scene: Phaser.Scene) {
  for (const [key, [sheet, x, y, wide, tall, width, height, body]] of Object.entries(SPRITES)) {
    if (scene.textures.exists(key)) continue;
    const frame = sharedTexture(scene, key, sheet).get('__BASE');
    frame.setSize(wide, tall, x, y);
    shapeFrame(frame, width, height);
    if (body) frame.customData = { body };
  }
  softDisc(scene, 'smoke', 24, (context, size) => {
    const glow = context.createRadialGradient(10, 9, 1, 12, 12, 11);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.7, '#f3ecfa');
    glow.addColorStop(1, 'rgba(226,214,240,0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, size, size);
  });
  softDisc(scene, 'ripple', 36, (context) => {
    context.strokeStyle = 'rgba(255,255,255,0.9)';
    for (const [radius, width] of [[15, 2], [9, 1.5]] as const) {
      context.lineWidth = width;
      context.beginPath();
      context.ellipse(18, 18, radius, radius * 0.45, 0, 0, Math.PI * 2);
      context.stroke();
    }
  });
  softDisc(scene, 'glow', 64, (context, size) => {
    const glow = context.createRadialGradient(32, 32, 2, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,244,205,0.95)');
    glow.addColorStop(0.4, 'rgba(255,226,160,0.4)');
    glow.addColorStop(1, 'rgba(255,214,150,0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, size, size);
  });
  softDisc(scene, 'petal', 12, (context) => {
    context.fillStyle = '#f9b8c6';
    context.beginPath();
    context.ellipse(6, 6, 5, 3, 0.6, 0, Math.PI * 2);
    context.fill();
  });
  softDisc(scene, 'flake', 8, (context) => {
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(4, 4, 3, 0, Math.PI * 2);
    context.fill();
  });
  softDisc(scene, 'spark', 16, (context) => {
    context.fillStyle = '#fff6cf';
    context.beginPath();
    for (let i = 0; i < 8; i++) {
      const reach = i % 2 ? 2 : 7.5;
      context.lineTo(8 + Math.sin((i * Math.PI) / 4) * reach, 8 - Math.cos((i * Math.PI) / 4) * reach);
    }
    context.fill();
  });
}

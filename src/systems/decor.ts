import type Phaser from 'phaser';
import { propDepth } from './depth';
import { LAMP_DISPLAY_H, PROP_DISPLAY_H, scalePropToHeight, SIGN_DISPLAY_H, TILE, TREE_DISPLAY_H } from './townMap';
import { BODY_FONT, HEAD_FONT, TINT } from '../ui/theme';

export interface Spot {
  tex: string;
  tx: number;
  ty: number;
  displayH?: number;
  solid?: [number, number, number?];
  flip?: boolean;
}

export interface Solid {
  x: number;
  y: number;
  w: number;
  h: number;
}

const DEFAULT_H: Record<string, number> = {
  tree: TREE_DISPLAY_H,
  pine: TREE_DISPLAY_H * 1.12,
  streetlamp: LAMP_DISPLAY_H,
  signpost: SIGN_DISPLAY_H,
};

const LABEL_DEPTH = 900;

export function placeSpot(scene: Phaser.Scene, spot: Spot, solids: Solid[]): Phaser.GameObjects.Image {
  const x = spot.tx * TILE;
  const y = spot.ty * TILE;
  const image = scene.add.image(x, y, spot.tex).setFlipX(Boolean(spot.flip));
  scalePropToHeight(image, spot.displayH ?? DEFAULT_H[spot.tex] ?? PROP_DISPLAY_H);
  image.setDepth(propDepth(image, y + (spot.solid?.[2] ?? 0)));
  if (spot.solid) {
    const [w, h, drop = 0] = spot.solid;
    solids.push({ x, y: y + drop, w, h });
  }
  return image;
}

export function placeLabel(scene: Phaser.Scene, x: number, y: number, words: string, kind: 'name' | 'way' = 'name'): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, words, {
      fontFamily: kind === 'name' ? HEAD_FONT : BODY_FONT,
      fontStyle: kind === 'name' ? '' : 'bold',
      fontSize: kind === 'name' ? '14px' : '12px',
      color: kind === 'name' ? TINT.ink : TINT.deep,
      backgroundColor: `${TINT.paper}ee`,
      padding: { x: 9, y: 3 },
    })
    .setOrigin(0.5)
    .setDepth(LABEL_DEPTH);
}

export function placeWaySign(scene: Phaser.Scene, tx: number, ty: number, words: string, solids: Solid[]) {
  const sign = placeSpot(scene, { tex: 'signpost', tx, ty, solid: [28, 18, 14] }, solids);
  placeLabel(scene, sign.x, sign.y - sign.displayHeight / 2 - 10, words, 'way');
}

export function rippleWater(scene: Phaser.Scene, area: { x: number; y: number; width: number; height: number }, count: number) {
  const drift = (ripple: Phaser.GameObjects.Image, wait: number) => {
    ripple
      .setPosition(area.x + Math.random() * area.width, area.y + Math.random() * area.height)
      .setAlpha(0)
      .setScale(0.8 + Math.random() * 0.9, 0.7);
    scene.tweens.add({
      targets: ripple,
      x: ripple.x + 26,
      alpha: 0.7,
      duration: 1500 + Math.random() * 900,
      delay: wait,
      yoyo: true,
      ease: 'Sine.easeInOut',
      onComplete: () => drift(ripple, Math.random() * 900),
    });
  };
  for (let i = 0; i < count; i++) drift(scene.add.image(0, 0, 'ripple').setDepth(-98), i * 260);
}

export function placeRoomProps(
  scene: Phaser.Scene,
  roomX: number,
  roomY: number,
  props: (readonly [key: string, gx: number, gy: number, tall: number])[],
) {
  for (const [key, gx, gy, tall] of props) {
    const image = scene.add.image(roomX + gx * TILE, roomY + gy * TILE, key);
    scalePropToHeight(image, tall);
    image.setDepth(gy < 2 ? -90 : propDepth(image));
  }
}

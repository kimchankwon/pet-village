import type Phaser from 'phaser';
import { ITEMS, State } from './GameState';
import { toast } from './UI';
import { propDepth } from './depth';
import { playSound } from './audio';
import { TILE } from './townMap';
import { TINT } from '../ui/theme';
import { findsAt, type FindPlace } from '../village/finds';

const FIND_TALL = 26;
const REACH = 46;

export interface Pickable {
  x: number;
  y: number;
  radius: number;
  label: string;
  action: () => void;
  targets: Phaser.GameObjects.Image[];
}

export function scatterFinds(scene: Phaser.Scene, place: FindPlace, into: Pickable[], solids: readonly { x: number; y: number; w: number; h: number }[], onPicked: () => void) {
  const { picked } = State.village;
  for (const find of findsAt(place)) {
    if (picked.includes(find.slot)) continue;
    let x = find.tx * TILE;
    let y = find.ty * TILE;
    const blocker = solids.find((one) => Math.abs(one.x - x) < one.w / 2 + 14 && Math.abs(one.y - y) < one.h / 2 + 14);
    if (blocker) y = blocker.y + blocker.h / 2 + 26;
    x = Math.max(TILE, x);
    const { name, texture } = ITEMS[find.item]!;
    const shadow = scene.add.ellipse(x, y + 10, 24, 8, 0x4a3a5a, 0.16).setDepth(y - 1);
    const image = scene.add.image(x, y, texture);
    image.setScale(FIND_TALL / Math.max(image.width, image.height)).setDepth(propDepth(image));
    const spark = scene.add.image(x + 11, y - 13, 'spark').setDepth(image.depth + 1);
    const motion = scene.tweens.add({ targets: spark, scale: { from: 0.3, to: 1 }, angle: 90, alpha: { from: 0.2, to: 1 }, duration: 700, yoyo: true, repeat: -1, repeatDelay: 500 + Math.random() * 600 });
    const entry: Pickable = {
      x,
      y,
      radius: REACH,
      label: `E / Space / click: Pick up ${name}`,
      targets: [image],
      action: () => {
        const got = State.pickUpFind(find);
        const at = into.indexOf(entry);
        if (at >= 0) into.splice(at, 1);
        if (!got) return;
        playSound(got.first ? 'star' : 'pick');
        toast(scene, x, y - 30, got.first ? `New find: ${name}!` : `${name}!`, TINT.leaf);
        motion.stop();
        spark.destroy();
        shadow.destroy();
        scene.tweens.add({ targets: image, y: y - 44, scale: image.scale * 1.4, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => image.destroy() });
        onPicked();
      },
    };
    into.push(entry);
  }
}

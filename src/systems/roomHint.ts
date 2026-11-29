import Phaser from 'phaser';
import { sceneUiScale } from './hudLayout';
import { isPortraitDesign } from '../game/viewport';

/**
 * The one-line help strip at the top of an interior (House, Shop, Cafe).
 * Desktop keeps the keyboard wording at 12px. Touch screens get tap wording,
 * scaled like the rest of the HUD and wrapped to the screen, starting at `top`
 * (below anything pinned to the top edge).
 */
export function addRoomHint(
  scene: Phaser.Scene,
  opts: { desktop: string; touch: string; color: string; top?: number },
): Phaser.GameObjects.Text {
  const cam = scene.cameras.main;
  const touch = Boolean(scene.sys.game.device.input.touch);
  const k = sceneUiScale(scene.scale);
  // Phones, scaled UI, or a narrow (portrait) window: wrap and clear `top`.
  const compact = touch || k > 1 || isPortraitDesign(cam.width, cam.height);
  const hint = scene.add
    .text(cam.width / 2, 40, touch ? opts.touch : opts.desktop, {
      fontFamily: 'monospace',
      fontSize: `${Math.round(12 * k)}px`,
      color: opts.color,
      align: 'center',
      ...(compact ? { wordWrap: { width: cam.width - 24 * k } } : {}),
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(1000);
  if (opts.top !== undefined && compact) hint.setY(Math.max(40, opts.top + hint.height / 2));
  return hint;
}

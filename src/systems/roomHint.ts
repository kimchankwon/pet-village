import Phaser from 'phaser';
import { sceneUiScale } from './hudLayout';
import { isPortraitDesign } from '../game/viewport';
import { BODY_FONT, TINT } from '../ui/theme';

/**
 * The one-line help strip at the top of an interior (House, Shop, Cafe).
 * Desktop keeps the keyboard wording at 12px. Touch screens get tap wording,
 * scaled like the rest of the HUD and wrapped to the screen, starting at `top`
 * (below anything pinned to the top edge).
 */
export function addRoomHint(
  scene: Phaser.Scene,
  opts: { desktop: string; touch: string; top?: number; reserveRight?: number },
): Phaser.GameObjects.Text {
  const cam = scene.cameras.main;
  const touch = Boolean(scene.sys.game.device.input.touch);
  const k = sceneUiScale(scene.scale);
  // Phones, scaled UI, or a narrow (portrait) window: wrap and clear `top`.
  const compact = touch || k > 1 || isPortraitDesign(cam.width, cam.height);
  const hint = scene.add
    .text(cam.width / 2, 26 * k, touch ? opts.touch : opts.desktop, {
      fontFamily: BODY_FONT,
      fontStyle: 'bold',
      fontSize: `${Math.round(12 * k)}px`,
      color: TINT.soft,
      backgroundColor: `${TINT.paper}ee`,
      padding: { x: 12 * k, y: 4 * k },
      align: 'center',
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(1000);
  // Even a wide desktop window wraps if the one-line hint would run under a
  // button pinned to the top-right corner.
  const collides = opts.reserveRight !== undefined && cam.width / 2 + hint.width / 2 > cam.width - opts.reserveRight - 8;
  if (compact || collides) {
    hint.setWordWrapWidth(cam.width - 24 * k);
    if (opts.top !== undefined) hint.setY(Math.max(40, opts.top + hint.height / 2));
  }
  return hint;
}

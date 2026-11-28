import Phaser from 'phaser';
import { isUiBlocked } from './nav';

/**
 * One header for every mini-game: `[ Back ]` top-left with the game's title
 * beside it, both fixed to the screen. ESC does what the button does.
 *
 * The header sits under the Menu backdrop (depth 2000), so an open picker or
 * confirm dims and covers it the same way in every game.
 *
 * Objects are returned, not registered with the UI camera: scenes with camera
 * zoom pass them to their own `markAsUi` call.
 */
export type MiniGameHeaderOptions = {
  title: string;
  /** Leave (or ask to leave). Called by the button and by ESC. */
  onBack: () => void;
  /** Extra ESC guard on top of `isUiBlocked()`, e.g. the scene's own menu flag. */
  isBlocked?: () => boolean;
};

export type MiniGameHeader = {
  back: Phaser.GameObjects.Text;
  title: Phaser.GameObjects.Text;
};

const HEADER_X = 14;
const HEADER_Y = 10;
const HEADER_DEPTH = 1601;
/** Invisible slack around the button so a thumb need not land on the text. */
const HIT_SLOP = 8;

export function addMiniGameHeader(scene: Phaser.Scene, opts: MiniGameHeaderOptions): MiniGameHeader {
  const back = scene.add
    .text(HEADER_X, HEADER_Y, '[ Back ]', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffb3d1',
      backgroundColor: '#1a1a2ecc',
      padding: { x: 8, y: 6 },
    })
    .setOrigin(0, 0)
    .setScrollFactor(0)
    .setDepth(HEADER_DEPTH);
  back.setInteractive({
    hitArea: new Phaser.Geom.Rectangle(-HIT_SLOP, -HIT_SLOP, back.width + HIT_SLOP * 2, back.height + HIT_SLOP * 2),
    hitAreaCallback: Phaser.Geom.Rectangle.Contains,
    useHandCursor: true,
  });
  back.on('pointerdown', () => opts.onBack());

  const title = scene.add
    .text(back.x + back.width + 14, back.y + back.height / 2, opts.title, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffe066',
      stroke: '#1a1a2e',
      strokeThickness: 3,
    })
    .setOrigin(0, 0.5)
    .setScrollFactor(0)
    .setDepth(HEADER_DEPTH);

  const esc = scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
  if (esc) {
    const onUpdate = () => {
      // Read every frame so a press made while blocked does not fire later.
      if (!Phaser.Input.Keyboard.JustDown(esc)) return;
      if (isUiBlocked() || opts.isBlocked?.()) return;
      opts.onBack();
    };
    scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate);
    });
  }

  return { back, title };
}

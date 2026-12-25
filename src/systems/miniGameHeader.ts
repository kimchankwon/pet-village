import Phaser from 'phaser';
import { sceneUiScale } from './hudLayout';
import { isUiBlocked } from './nav';
import { safeArea } from '../game/safeArea';
import { HEAD_FONT, TINT } from '../ui/theme';

/**
 * One header for every mini-game: `‹ Back` top-left with the game's title
 * beside it, both fixed to the screen. ESC does what the button does.
 *
 * The header sits under the Menu backdrop (depth 2000), so an open picker or
 * confirm dims and covers it the same way in every game.
 *
 * Objects are returned, not registered with the UI camera: scenes with camera
 * zoom pass them to their own `markAsUi` call.
 *
 * Every size is multiplied by the scene's UI scale `k` (1 on desktop), so on
 * a portrait phone the header reads at its design size in CSS px. Scenes place
 * their own status lines below `bottom`.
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
  /** Camera y of the header's bottom edge (the Back button's, excluding hit slop). */
  bottom: number;
  left: number;
  right: number;
  /** UI scale the header was laid out with (see sceneUiScale). */
  k: number;
  /** True on touch devices: scenes show tap wording instead of key hints. */
  touch: boolean;
};

/** Smallest tap target on phones, in CSS px. */
export const MIN_TAP_CSS = 40;

/** A font size scaled for phones; exactly `${n}px` at k = 1. */
export function uiPx(n: number, k: number): string {
  return `${Math.round(n * k)}px`;
}

/**
 * Font size for a small line on a result card scaled by `s` (panelScale):
 * never below ~12 CSS px on phones. Exactly `${n}px` on desktop (s = k = 1).
 */
export function panelPx(n: number, s: number, k: number): string {
  return `${Math.round(Math.max(n * s, 12 * k))}px`;
}

/**
 * Scale for a fixed-width panel (result cards): k, but capped so a panel
 * `panelW` design px wide still fits the camera with a margin. 1 on desktop.
 */
export function panelScale(k: number, panelW: number, camW: number): number {
  return Math.max(1, Math.min(k, (camW - 24) / panelW));
}

/**
 * Make a text button interactive. Desktop (k = 1) keeps the default hit area
 * (the text's bounds). On phones the hit area grows, centred on the text, to
 * at least MIN_TAP_CSS CSS px each way, so a thumb need not land on the glyphs.
 */
export function makeTappable<T extends Phaser.GameObjects.Text>(btn: T, k: number): T {
  if (k <= 1) return btn.setInteractive({ useHandCursor: true });
  const min = MIN_TAP_CSS * k;
  const sx = Math.max(0, (min - btn.width) / 2);
  const sy = Math.max(0, (min - btn.height) / 2);
  return btn.setInteractive({
    hitArea: new Phaser.Geom.Rectangle(-sx, -sy, btn.width + sx * 2, btn.height + sy * 2),
    hitAreaCallback: Phaser.Geom.Rectangle.Contains,
    useHandCursor: true,
  });
}

/** Fill behind a result-card button, by what it does. */
const CARD_BUTTON_BG = { go: TINT.deep, leave: TINT.mist } as const;
const CARD_BUTTON_INK = { go: TINT.white, leave: TINT.ink } as const;

/**
 * A result card's button: a filled box (so it reads as a button without
 * brackets around the words) with a thumb-sized hit area.
 */
export function cardButton<T extends Phaser.GameObjects.Text>(btn: T, k: number, tone: keyof typeof CARD_BUTTON_BG): T {
  btn.setBackgroundColor(CARD_BUTTON_BG[tone]).setColor(CARD_BUTTON_INK[tone]);
  if (k > 1) {
    // Phones: the box itself is the full tap target, not just its hit area.
    btn.setPadding(12 * k, 0);
    btn.setPadding(12 * k, Math.max(0, (MIN_TAP_CSS * k - btn.height) / 2));
  }
  return makeTappable(btn, k);
}

const HEADER_X = 14;
const HEADER_Y = 10;
const HEADER_DEPTH = 1601;
/** Invisible slack around the button so a thumb need not land on the text. */
const HIT_SLOP = 8;

export function addMiniGameHeader(scene: Phaser.Scene, opts: MiniGameHeaderOptions): MiniGameHeader {
  const k = sceneUiScale(scene.scale);
  const touch = Boolean(scene.sys.game.device.input.touch);
  const slop = HIT_SLOP * k;
  const safe = safeArea();
  const back = scene.add
    .text(Math.max(HEADER_X, safe.left) * k, Math.max(HEADER_Y, safe.top) * k, '‹ Back', {
      fontFamily: HEAD_FONT,
      fontSize: uiPx(17, k),
      color: TINT.deep,
      backgroundColor: `${TINT.paper}f2`,
      padding: { x: 14 * k, y: 7 * k },
    })
    .setOrigin(0, 0)
    .setScrollFactor(0)
    .setDepth(HEADER_DEPTH);
  back.setInteractive({
    hitArea: new Phaser.Geom.Rectangle(-slop, -slop, back.width + slop * 2, back.height + slop * 2),
    hitAreaCallback: Phaser.Geom.Rectangle.Contains,
    useHandCursor: true,
  });
  back.on('pointerdown', () => opts.onBack());

  const title = scene.add
    .text(back.x + back.width + 14 * k, back.y + back.height / 2, opts.title, {
      fontFamily: HEAD_FONT,
      fontSize: uiPx(20, k),
      color: TINT.white,
      stroke: TINT.ink,
      strokeThickness: Math.round(4 * k),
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

  return {
    back,
    title,
    bottom: back.y + back.height,
    left: back.x + 4 * k,
    right: scene.cameras.main.width - Math.max(18, safe.right) * k,
    k,
    touch,
  };
}

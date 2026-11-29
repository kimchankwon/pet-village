import Phaser from 'phaser';
import { State } from './GameState';
import { blockUi, isPointerUiBlocked, unblockUi } from './nav';
import { isPortraitDesign, uiScaleFor } from '../game/viewport';
import { markAsUi } from './cameraZoom';
import {
  CHIP_STYLE,
  chipText,
  chipTiersFor,
  isBottomButtonsCompact,
  pickChipTier,
  type ChipLabel,
  type ChipTier,
} from './bottomButtonsPolicy';
import { HUD_PANEL_W, hudPanel, hudPanelHeight, hudRightEdge, promptCenterY, sceneUiScale } from './hudLayout';
import { isEmbedded } from '../embed/nativeBridge';

export { isBottomButtonsCompact } from './bottomButtonsPolicy';

const FONT = { fontFamily: 'monospace', fontSize: '14px', color: '#ffffff' };
const FONT_SM = { fontFamily: 'monospace', fontSize: '12px', color: '#ffffff' };

/** True on phones and tablets: copy says "tap", and key hints are left out. */
export function isTouch(scene: Phaser.Scene): boolean {
  return Boolean(scene.sys.game.device.input.touch);
}

/** Smallest comfortable tap target, in CSS px (= iOS pt). */
const MIN_TAP = 44;
/** Solid chrome behind HUD text, so the world never shows through the words. */
const CHROME_FILL = 0x241f35;
const CHROME_LINE = 0x4a4370;
const CHIP_BG = '#3a3352';

const ROW_IDLE = 0x4a4370;
const ROW_SELECTED = 0x6b63a8;
const ROW_DISABLED = 0x3d3d5c;
const ROW_NAVIGATION = 0x3c5578;
const ROW_BACK = 0x59415f;

/** Max option rows before the menu paginates (fits a 600px-tall bottom sheet). */
export const DEFAULT_MENU_PAGE_SIZE = 5;

// Heads-up display: pet name, coins + pet need bars. Fixed to camera,
// anchored bottom-left (see hudLayout). Sizes scale with the UI scale so the
// panel reads at its design size on phones; it rebuilds when that changes.
export class HUD {
  private scene: Phaser.Scene;
  private root!: Phaser.GameObjects.Container;
  private nameText?: Phaser.GameObjects.Text;
  private coinText?: Phaser.GameObjects.Text;
  private bars: { key: 'hunger' | 'happiness' | 'energy'; fill: Phaser.GameObjects.Rectangle }[] = [];
  private k = 0;
  private barW = 110;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setScrollFactor(0).setDepth(1000);
    markAsUi(scene, this.root);

    this.place();
    scene.scale.on('resize', this.place);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.scale.off('resize', this.place);
    });
  }

  private build(k: number) {
    const scene = this.scene;
    const px = (n: number) => `${Math.round(n * k)}px`;
    this.root.removeAll(true);
    this.bars = [];
    this.barW = 110 * k;

    // In the app the native top bar shows the pet's name and coins; saying
    // both again here only covers more of the village.
    const compact = isEmbedded();
    const panel = scene.add
      .rectangle(0, 0, HUD_PANEL_W * k, hudPanelHeight(compact) * k, CHROME_FILL, 0.94)
      .setOrigin(0)
      .setStrokeStyle(2 * k, CHROME_LINE);
    this.root.add(panel);
    this.nameText = undefined;
    this.coinText = undefined;

    if (!compact) {
      this.nameText = scene.add.text(8 * k, 8 * k, '', { ...FONT, fontSize: px(14), color: '#ffb3d1' });
      const coin = scene.add.image(16 * k, 38 * k, 'coin').setScale(0.9 * k);
      this.coinText = scene.add.text(30 * k, 30 * k, '0', { ...FONT, fontSize: px(14) });
      this.root.add([this.nameText, coin, this.coinText]);
    }
    const firstRow = compact ? 18 : 58;

    const defs: { key: 'hunger' | 'happiness' | 'energy'; label: string; color: number }[] = [
      { key: 'hunger', label: 'Food', color: 0xff9f43 },
      { key: 'happiness', label: 'Happy', color: 0xff7fab },
      { key: 'energy', label: 'Energy', color: 0x74b9ff },
    ];
    defs.forEach((d, i) => {
      const y = (firstRow + i * 20) * k;
      this.root.add(scene.add.text(8 * k, y - 6 * k, d.label, { ...FONT_SM, fontSize: px(12), color: '#c8c8dc' }));
      this.root.add(scene.add.rectangle(68 * k, y, this.barW, 10 * k, 0x3d3d5c).setOrigin(0, 0.5));
      const fill = scene.add.rectangle(68 * k, y, this.barW, 10 * k, d.color).setOrigin(0, 0.5);
      this.root.add(fill);
      this.bars.push({ key: d.key, fill });
    });
    // Children were added after the container was marked; keep them on the UI camera.
    markAsUi(scene, this.root);
  }

  private place = () => {
    const cam = this.scene.cameras.main;
    const k = sceneUiScale(this.scene.scale);
    if (k !== this.k) {
      this.k = k;
      this.build(k);
      this.refresh();
    }
    const touch = Boolean(this.scene.sys.game.device.input.touch);
    const { x, y } = hudPanel(cam.width, cam.height, touch, k);
    this.root.setPosition(x, y);
  };

  refresh() {
    this.nameText?.setText(State.data.petName || 'Your pet');
    this.coinText?.setText(String(State.coins));
    for (const b of this.bars) {
      b.fill.width = Math.max(0, (State.data.pet[b.key] / 100) * this.barW);
    }
  }
}

export function toast(scene: Phaser.Scene, x: number, y: number, msg: string, color = '#ffffff') {
  // World-space: callers pass sprite / pointer world positions so the toast
  // stays over the action when the camera scrolls or zooms.
  const k = sceneUiScale(scene.scale);
  const t = scene.add
    .text(x, y, msg, {
      ...FONT,
      fontSize: `${Math.round(14 * k)}px`,
      color,
      stroke: '#1a1a2e',
      strokeThickness: Math.round(4 * k),
    })
    .setOrigin(0.5)
    .setDepth(1500);
  scene.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 1200, onComplete: () => t.destroy() });
}

export interface MenuOption {
  label: string;
  icon?: string;
  disabled?: boolean;
  /** If true, selecting does not close the menu (used for page turns). */
  keepOpen?: boolean;
  /** Gives navigation rows a distinct visual treatment. */
  tone?: 'normal' | 'navigation' | 'back';
  onSelect: () => void;
}

export interface MenuLayout {
  subtitle?: string;
  anchor?: 'center' | 'bottom';
  face?: string;
  /** 0-based page when options are paginated. */
  page?: number;
  pageSize?: number;
  /** Keep highlight on this enabled-row index after open/rebuild. */
  initialSelected?: number;
  /** Nested menus use this for a visible Back row, dim-click, and Escape. */
  back?: {
    label?: string;
    onSelect: () => void;
  };
}

/** Resolve a global option index to its page and enabled-row highlight. */
export function menuFocusForIndex(
  options: MenuOption[],
  focusIndex: number,
  pageSize = DEFAULT_MENU_PAGE_SIZE,
) {
  const safeIndex = Math.max(0, Math.min(focusIndex, Math.max(0, options.length - 1)));
  const page = Math.floor(safeIndex / pageSize);
  const pageStart = page * pageSize;
  const initialSelected = options
    .slice(pageStart, safeIndex)
    .filter((option) => !option.disabled).length;
  return { page, initialSelected };
}

function resolveLayout(subtitleOrLayout?: string | MenuLayout): MenuLayout {
  if (subtitleOrLayout == null) return {};
  if (typeof subtitleOrLayout === 'string') return { subtitle: subtitleOrLayout };
  return subtitleOrLayout;
}

type MenuRow = {
  opt: MenuOption;
  row: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
};

/**
 * Modal list menu. Long option lists paginate so the panel stays on-screen.
 * Navigate with arrows/WASD; confirm with Space/E; ESC closes.
 */
function fitMenuLabel(label: Phaser.GameObjects.Text, maxWidth: number, k: number) {
  if (label.width <= maxWidth) return;
  // Phones wrap sooner rather than shrink: 13 is the smallest a row gets there.
  for (const size of k > 1 ? [13] : [13, 12, 11]) {
    label.setFontSize(Math.round(size * k));
    if (label.width <= maxWidth) return;
  }
  // Still too long: wrap and let the row grow, rather than shrinking further.
  // Scaled-up (phone) menus wrap at 13 so the text stays readable; desktop
  // keeps its long-standing 11px wrap.
  if (k > 1) label.setFontSize(Math.round(13 * k));
  label.setWordWrapWidth(maxWidth, true);
  label.setLineSpacing(-2);
}

/** Factor that keeps menu design px at least as large as CSS px (see uiScaleFor). */
function menuUiScale(scene: Phaser.Scene): number {
  return uiScaleFor(scene.scale.displaySize.width, scene.scale.width);
}

export class Menu {
  /** Open menus, oldest first — lets callers close the topmost (e.g. an I keypress). */
  private static openStack: Menu[] = [];

  /** Close the topmost open menu. Returns true if one was closed. */
  static closeTop(): boolean {
    const top = Menu.openStack[Menu.openStack.length - 1];
    if (!top) return false;
    top.close();
    return true;
  }

  private objects: Phaser.GameObjects.GameObject[] = [];
  private scene: Phaser.Scene;
  private rows: MenuRow[] = [];
  private enabledIndexes: number[] = [];
  private selected = 0;
  private keys: Phaser.Input.Keyboard.Key[] = [];
  private closed = false;
  private layout: MenuLayout = {};
  /** UI scale for this menu (see menuUiScale). */
  private k = 1;
  onClose?: () => void;

  constructor(
    scene: Phaser.Scene,
    title: string,
    options: MenuOption[],
    subtitleOrLayout?: string | MenuLayout,
  ) {
    this.scene = scene;
    const layout = resolveLayout(subtitleOrLayout);
    this.layout = layout;
    const cam = scene.cameras.main;
    const hasFace = Boolean(layout.face && scene.textures.exists(layout.face));
    const pageSize = layout.pageSize ?? DEFAULT_MENU_PAGE_SIZE;
    const page = Math.max(0, layout.page ?? 0);
    const totalPages = Math.max(1, Math.ceil(options.length / pageSize));
    const safePage = Math.min(page, totalPages - 1);
    const pageOptions = options.slice(safePage * pageSize, (safePage + 1) * pageSize);

    const navOptions: MenuOption[] = [];
    if (safePage > 0) {
      navOptions.push({
        label: '‹ Previous page',
        keepOpen: true,
        tone: 'navigation',
        onSelect: () => this.turnPage(title, options, layout, safePage - 1),
      });
    }
    if (safePage < totalPages - 1) {
      navOptions.push({
        label: 'Next page ›',
        keepOpen: true,
        tone: 'navigation',
        onSelect: () => this.turnPage(title, options, layout, safePage + 1),
      });
    }
    const backOptions: MenuOption[] = layout.back
      ? [
          {
            label: layout.back.label ?? '← Back',
            tone: 'back',
            onSelect: layout.back.onSelect,
          },
        ]
      : [];
    const visibleOptions = [...pageOptions, ...navOptions, ...backOptions];

    // Portrait phones show the design canvas below 1:1 — scale every size by k
    // so menu text stays legible there; k is 1 on desktop.
    // Short canvases (landscape phones) cap k so a full page still fits.
    const unscaledH =
      56 + (hasFace ? 36 : 0) + (layout.subtitle ? 26 : 0) + visibleOptions.length * 44 + 28;
    const k = Math.max(1, Math.min(menuUiScale(scene), (cam.height - 24) / unscaledH));
    this.k = k;
    const px = (n: number) => `${Math.round(n * k)}px`;
    const faceSlot = hasFace ? 78 * k : 0;
    const maxChars = visibleOptions.reduce(
      (m, o) => Math.max(m, o.label.length),
      Math.max(layout.subtitle?.length ?? 0, title.length),
    );
    const w = Math.min(
      Phaser.Math.Clamp(110 + Math.min(maxChars, 52) * 8.5 + faceSlot / k, 380, 640) * k,
      cam.width - 24,
    );
    const baseRowH = 44 * k;
    const wrapW = w - faceSlot - 36 * k;

    // Measure subtitle for real before sizing the panel (fixes “Wearing: …” wrap).
    let subtitleH = 0;
    let subtitlePreview: Phaser.GameObjects.Text | null = null;
    if (layout.subtitle) {
      subtitlePreview = scene.add
        .text(0, -9999, layout.subtitle, {
          ...FONT_SM,
          fontSize: px(13),
          color: '#ffe066',
          wordWrap: { width: wrapW },
        })
        .setVisible(false);
      subtitleH = Math.max(26 * k, subtitlePreview.height + 10 * k);
    }

    // Measure option labels too: a label that has to wrap makes its row taller.
    const labelLeft = 24 * k;
    const iconW = 26 * k;
    const labels = visibleOptions.map((opt) => {
      const label = scene.add
        .text(0, -9999, opt.label, {
          ...FONT,
          fontSize: px(14),
          color: opt.disabled ? '#8a8a9e' : '#ffffff',
        })
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(2003);
      fitMenuLabel(label, w - labelLeft - 18 * k - (opt.icon ? iconW : 0), k);
      return label;
    });
    const rowHeights = labels.map((label) => Math.max(baseRowH, label.height + 14 * k));
    const rowsH = rowHeights.reduce((sum, rh) => sum + rh, 0);

    const headerExtra = hasFace ? 36 * k : 0;
    const hintH = 28 * k;
    const h = 56 * k + headerExtra + subtitleH + rowsH + hintH;
    const maxH = cam.height - 24;
    const panelH = Math.min(h, maxH);
    const cx = cam.width / 2;
    const cy =
      layout.anchor === 'bottom' ? cam.height - 16 - panelH / 2 : cam.height / 2;

    const dim = scene.add
      .rectangle(0, 0, cam.width, cam.height, 0x000000, 0.45)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(2000)
      .setInteractive();
    // Stop the event so the scene never sees this pointer as “click to walk”
    // (which would cancel a move emote started from the same tap).
    dim.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, event?: Phaser.Types.Input.EventData) => {
      event?.stopPropagation();
      this.goBackOrClose(layout);
    });

    const panel = scene.add
      .rectangle(cx, cy, w, panelH, 0x2a2440, 0.97)
      .setScrollFactor(0)
      .setDepth(2001)
      .setStrokeStyle(3 * k, 0xffb3d1)
      .setInteractive();
    panel.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, event?: Phaser.Types.Input.EventData) => {
      event?.stopPropagation();
    });

    const headerLeft = cx - w / 2 + faceSlot;
    const titleX = hasFace ? headerLeft + 12 * k : cx;
    const titleOrigin = hasFace ? 0 : 0.5;
    const titleY = cy - panelH / 2 + (hasFace ? 28 : 20) * k;

    if (hasFace && layout.face) {
      const faceX = cx - w / 2 + faceSlot / 2;
      const faceY = cy - panelH / 2 + 44 * k;
      const faceBg = scene.add
        .rectangle(faceX, faceY, 64 * k, 64 * k, 0x1a1626)
        .setStrokeStyle(2 * k, 0xffe066)
        .setScrollFactor(0)
        .setDepth(2002);
      const face = scene.add
        .image(faceX, faceY, layout.face)
        .setScrollFactor(0)
        .setDepth(2003);
      face.setScale(Math.min(2.2 * k, (52 * k) / Math.max(face.width, face.height)));
      this.objects.push(faceBg, face);
    }

    const titleText = scene.add
      .text(titleX, titleY, title, { ...FONT, fontSize: px(16), color: '#ffb3d1' })
      .setOrigin(titleOrigin, 0.5)
      .setScrollFactor(0)
      .setDepth(2002);
    this.objects.push(dim, panel, titleText);

    if (totalPages > 1) {
      const badge = scene.add
        .text(cx + w / 2 - 18 * k, titleY, `${safePage + 1} / ${totalPages}`, {
          ...FONT_SM,
          fontSize: px(10),
          color: '#ffe066',
          backgroundColor: '#171326',
          padding: { x: 6 * k, y: 3 * k },
        })
        .setOrigin(1, 0.5)
        .setScrollFactor(0)
        .setDepth(2003);
      this.objects.push(badge);
    }

    let top = cy - panelH / 2 + (hasFace ? 58 : 42) * k;
    if (layout.subtitle && subtitlePreview) {
      subtitlePreview
        .setPosition(titleX, top)
        .setOrigin(titleOrigin, 0)
        .setScrollFactor(0)
        .setDepth(2002)
        .setVisible(true);
      this.objects.push(subtitlePreview);
      top += subtitleH;
    } else if (hasFace) {
      top = cy - panelH / 2 + 78 * k;
    }
    subtitlePreview = null;

    visibleOptions.forEach((opt, i) => {
      const rowH = rowHeights[i]!;
      const y = top + rowH / 2;
      top += rowH;
      const idleColor =
        opt.tone === 'back' ? ROW_BACK : opt.tone === 'navigation' ? ROW_NAVIGATION : ROW_IDLE;
      const row = scene.add
        .rectangle(cx, y, w - 24 * k, rowH - 6 * k, opt.disabled ? ROW_DISABLED : idleColor)
        .setScrollFactor(0)
        .setDepth(2002);
      if (!opt.disabled) {
        row.setInteractive({ useHandCursor: true });
        row.on('pointerover', () => {
          this.selected = this.enabledIndexes.indexOf(i);
          this.paintSelection();
        });
        row.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, event?: Phaser.Types.Input.EventData) => {
          event?.stopPropagation();
          this.activate(i);
        });
        this.enabledIndexes.push(i);
      }
      let tx = cx - w / 2 + labelLeft;
      if (opt.icon) {
        const icon = scene.add.image(tx + 4 * k, y, opt.icon).setScrollFactor(0).setDepth(2003);
        icon.setScale(Math.min(1.2 * k, (30 * k) / icon.height));
        this.objects.push(icon);
        tx += iconW;
      }
      const label = labels[i]!.setPosition(tx, y);
      this.objects.push(row, label);
      this.rows.push({ opt, row, label });
    });

    const hint = scene.add
      .text(
        cx,
        cy + panelH / 2 - 14 * k,
        // Phones have no keyboard: tell them what a tap outside the panel does.
        scene.sys.game.device.input.touch
          ? `Tap outside to ${layout.back ? 'go back' : 'close'}`
          : `↑↓ / WASD  ·  Space / E select  ·  ESC ${layout.back ? 'back' : 'close'}`,
        {
          ...FONT_SM,
          // 12 on phones: 10 CSS px was the smallest text in the game.
          fontSize: px(scene.sys.game.device.input.touch ? 12 : 10),
          color: '#a9a9c0',
        },
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(2002);
    this.objects.push(hint);
    markAsUi(scene, ...this.objects);

    blockUi();
    Menu.openStack.push(this);
    // If the scene tears down while this menu is open, close it so openStack
    // and the UI block counter stay balanced (same pattern as HUD SHUTDOWN).
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (!this.closed) this.close();
    });
    // Stay on the option the caller asked for (e.g. clothes toggle rebuild),
    // instead of always jumping the highlight back to the top row.
    const want = layout.initialSelected ?? 0;
    this.selected =
      this.enabledIndexes.length === 0
        ? 0
        : Math.max(0, Math.min(want, this.enabledIndexes.length - 1));
    this.paintSelection();
    this.bindKeys();
  }

  /** Close this page without firing onClose, then open another page that inherits it. */
  private turnPage(
    title: string,
    options: MenuOption[],
    layout: MenuLayout,
    page: number,
  ) {
    const preserveOnClose = this.onClose;
    this.onClose = undefined;
    this.close();
    const next = new Menu(this.scene, title, options, { ...layout, page, initialSelected: 0 });
    next.onClose = preserveOnClose;
  }

  private goBackOrClose(layout: MenuLayout) {
    if (!layout.back) {
      this.close();
      return;
    }
    const goBack = layout.back.onSelect;
    this.close();
    goBack();
  }

  private paintSelection() {
    for (let i = 0; i < this.rows.length; i++) {
      const { opt, row, label } = this.rows[i]!;
      if (opt.disabled) {
        row.setFillStyle(ROW_DISABLED);
        label.setColor('#8a8a9e');
        continue;
      }
      const on = this.enabledIndexes[this.selected] === i;
      const idleColor =
        opt.tone === 'back' ? ROW_BACK : opt.tone === 'navigation' ? ROW_NAVIGATION : ROW_IDLE;
      row.setFillStyle(on ? ROW_SELECTED : idleColor);
      row.setStrokeStyle(on ? 2 * this.k : 0, 0xffe066);
      label.setColor(on ? '#ffe066' : '#ffffff');
    }
  }

  private move(delta: number) {
    if (this.enabledIndexes.length === 0) return;
    const n = this.enabledIndexes.length;
    this.selected = (this.selected + delta + n * 10) % n;
    this.paintSelection();
  }

  private activate(optionIndex: number) {
    const entry = this.rows[optionIndex];
    if (!entry || entry.opt.disabled) return;
    const fn = entry.opt.onSelect;
    const keep = entry.opt.keepOpen;
    // keepOpen handlers (page turns) close/rebuild themselves; don't double-close.
    if (!keep) this.close();
    fn();
  }

  private confirm() {
    const idx = this.enabledIndexes[this.selected];
    if (idx == null) return;
    this.activate(idx);
  }

  private bindKeys() {
    const kb = this.scene.input.keyboard;
    if (!kb) return;
    const Codes = Phaser.Input.Keyboard.KeyCodes;
    const bind = (code: number, fn: () => void) => {
      const key = kb.addKey(code, false);
      key.on('down', fn);
      this.keys.push(key);
    };
    bind(Codes.UP, () => this.move(-1));
    bind(Codes.DOWN, () => this.move(1));
    bind(Codes.W, () => this.move(-1));
    bind(Codes.S, () => this.move(1));
    bind(Codes.A, () => this.move(-1));
    bind(Codes.D, () => this.move(1));
    bind(Codes.LEFT, () => this.move(-1));
    bind(Codes.RIGHT, () => this.move(1));
    bind(Codes.SPACE, () => this.confirm());
    bind(Codes.ENTER, () => this.confirm());
    bind(Codes.E, () => this.confirm());
    bind(Codes.ESC, () => this.goBackOrClose(this.layout));
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    // Only drop our listeners — do NOT removeKey(). Menu shares the same
    // Key objects as the scene (WASD / arrows / E / ESC); removing them
    // permanently kills keyboard movement after closing with Escape.
    for (const key of this.keys) {
      key.removeAllListeners();
      key.reset();
    }
    this.keys = [];
    this.objects.forEach((o) => o.destroy());
    this.objects = [];
    this.rows = [];
    const idx = Menu.openStack.indexOf(this);
    if (idx >= 0) Menu.openStack.splice(idx, 1);
    unblockUi();
    this.onClose?.();
  }
}

export type BottomButtonDef = ChipLabel & { onTap: () => void };

export function bottomButtonsCompact(scene: Phaser.Scene): boolean {
  const cam = scene.cameras.main;
  return isBottomButtonsCompact({
    touch: Boolean(scene.sys.game.device.input.touch),
    width: cam.width,
    height: cam.height,
  });
}

/**
 * Bottom action chips (Inventory / Pet / Quest / Chat / Moves).
 * Desktop keeps the full type size and shortens the words until the row clears
 * the HUD (`[ Inventory · I ]` → `[ Inv · I ]` → `[Inv]`); touch, portrait and
 * narrow canvases use the compact row of tap-sized chips. In landscape the row
 * sits bottom-right beside the HUD; in portrait it is centred along the bottom
 * edge, under the HUD and joystick (see hudLayout).
 */
export function bottomButtons(
  scene: Phaser.Scene,
  buttons: BottomButtonDef[],
  before: () => void,
) {
  const nodes: Phaser.GameObjects.Text[] = [];
  for (const def of buttons) {
    const b = scene.add
      .text(0, 0, chipText(def, 'full'), FONT)
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(1450)
      .setInteractive({ useHandCursor: true });
    b.on('pointerdown', () => {
      // A canvas text field (chat) owns the keyboard; opening a menu behind it
      // would hand Enter and Escape to two listeners at once.
      if (isPointerUiBlocked()) return;
      before();
      def.onTap();
    });
    nodes.push(b);
  }
  markAsUi(scene, ...nodes);

  /** Lay the row out in `tier`; returns the row's left edge. */
  const layoutRow = (tier: ChipTier, k: number) => {
    const c = scene.cameras.main;
    const st = CHIP_STYLE[tier];
    const padX = st.padX * k;
    let rx = c.width - st.edge * k;
    const ry = st.rowH ? c.height - (st.edge + st.rowH / 2) * k : c.height - st.edge - 18;
    nodes.forEach((b, i) => {
      b.setStyle({
        ...FONT,
        fontSize: `${Math.round(st.fontSize * k)}px`,
        color: '#ffe066',
        // Solid, and lighter than the letterbox around a small room, so the
        // chip keeps its shape wherever the row lands.
        backgroundColor: st.rowH ? CHIP_BG : '#1a1a2ecc',
      });
      b.setText(chipText(buttons[i]!, tier));
      // setStyle ignores `padding`; it has to go through setPadding.
      if (st.rowH) {
        // Fixed-height chip: centre the measured line in a tap-sized box.
        b.setPadding(padX, 0);
        b.setPadding(padX, Math.max(0, (st.rowH * k - b.height) / 2));
      } else {
        b.setPadding(padX, st.padY * k);
      }
      b.setPosition(rx, ry);
      rx -= b.width + st.gap * k;
    });
    return rx + st.gap * k;
  };
  const relayout = () => {
    const cam = scene.cameras.main;
    const k = sceneUiScale(scene.scale);
    const portrait = isPortraitDesign(cam.width, cam.height);
    // Portrait rows span the bottom edge; landscape rows must clear the HUD.
    const leftLimit = (tier: ChipTier) => (portrait ? CHIP_STYLE[tier].edge * k : hudRightEdge(k) + 12 * k);
    const tiers = chipTiersFor({
      touch: Boolean(scene.sys.game.device.input.touch),
      width: cam.width,
      height: cam.height,
    });
    const tier = pickChipTier(tiers, (t) => layoutRow(t, k) >= leftLimit(t));
    const left = layoutRow(tier, k);
    if (portrait) {
      const shift = Math.max(0, (left - leftLimit(tier)) / 2);
      for (const b of nodes) b.x -= shift;
    }
  };
  relayout();
  scene.scale.on('resize', relayout);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off('resize', relayout);
  });
}

/** Leading keyboard hint on interaction prompts ("E / Space / click — Enter house"). */
const TOUCH_PROMPT_KEYS = /^E(?: \/ Space)? \/ click — /;

/** What a prompt says on a phone: the action alone ("Enter house"). */
export function touchPromptText(msg: string): string {
  return msg.replace(TOUCH_PROMPT_KEYS, '');
}

/**
 * The "you can do this here" line. With a keyboard it names the keys. On a
 * phone it is the button: a thumb-sized bar low on the screen that does the
 * thing when tapped, so nobody has to guess what "tap" was pointing at.
 */
export class Prompt {
  private text: Phaser.GameObjects.Text;
  private scene: Phaser.Scene;
  private k = 0;
  private touch: boolean;
  private action?: () => void;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.touch = isTouch(scene);
    this.text = scene.add
      .text(0, 0, '', {
        ...FONT,
        color: this.touch ? '#a8e6cf' : '#ffffff',
        backgroundColor: this.touch ? '#0d3d2a' : '#1a1a2ecc',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1200)
      .setVisible(false);
    if (this.touch) {
      this.text.setInteractive({ useHandCursor: true });
      this.text.on(
        'pointerdown',
        (_p: Phaser.Input.Pointer, _x: number, _y: number, event?: Phaser.Types.Input.EventData) => {
          // Never also a "walk here" tap for the scene underneath.
          event?.stopPropagation();
          if (!this.text.visible || isPointerUiBlocked()) return;
          const run = this.action;
          // Next tick: the action may open a menu or change scene, and neither
          // should happen halfway through Phaser handing out this tap.
          if (run) this.scene.time.delayedCall(0, run);
        },
      );
    }
    markAsUi(scene, this.text);
    this.place();
    scene.scale.on('resize', this.place);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.scale.off('resize', this.place);
    });
  }

  private place = () => {
    const cam = this.scene.cameras.main;
    const k = sceneUiScale(this.scene.scale);
    if (k !== this.k) {
      this.k = k;
      this.text.setFontSize(Math.round(14 * k));
    }
    // Desktop keeps its unwrapped single line; scaled-up text may need two.
    if (k > 1) this.text.setWordWrapWidth(cam.width - 56 * k);
    if (this.touch) {
      // Measure the bare line, then pad it out to a full tap target.
      this.text.setPadding(18 * k, 0);
      this.text.setPadding(18 * k, Math.max(8 * k, (MIN_TAP * k - this.text.height) / 2));
    } else {
      this.text.setPadding(10 * k, 5 * k);
    }
    const y = promptCenterY(cam.width, cam.height, this.touch, this.text.width, this.text.height, k);
    this.text.setPosition(cam.width / 2, y);
  };

  /** `action` is what a tap on the prompt does (phones only). */
  show(msg: string, action?: () => void) {
    this.action = action;
    const text = this.touch ? touchPromptText(msg) : msg;
    if (this.text.text !== text) {
      this.text.setText(text);
      this.place();
    }
    this.text.setVisible(true);
  }

  hide() {
    this.action = undefined;
    this.text.setVisible(false);
  }
}

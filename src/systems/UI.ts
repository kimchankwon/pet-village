import Phaser from 'phaser';
import { State } from './GameState';
import { blockUi, isPointerUiBlocked, requestLeave, unblockUi } from './nav';
import { uiScaleFor } from '../game/viewport';
import { markAsUi } from './cameraZoom';
import { petTextureKey } from './pets';
import { chipRow, HUD_PANEL_H, HUD_PANEL_W, hudPanel, promptCenterY, sceneUiScale, sceneView } from './hudLayout';
import { playSound } from './audio';
import { BODY_FONT, HEAD_FONT, hue, TINT } from '../ui/theme';

const FONT = { fontFamily: BODY_FONT, fontStyle: 'bold', fontSize: '14px', color: TINT.ink };
const FONT_SM = { fontFamily: BODY_FONT, fontStyle: 'bold', fontSize: '12px', color: TINT.soft };

/** True on phones and tablets: copy says "tap", and key hints are left out. */
export function isTouch(scene: Phaser.Scene): boolean {
  return Boolean(scene.sys.game.device.input.touch);
}

/** Smallest comfortable tap target, in CSS px (= iOS pt). */
const MIN_TAP = 44;
const ROW_FILL = { normal: TINT.white, navigation: TINT.mist, back: TINT.blush } as const;

/** Max option rows before the menu paginates (fits a 600px-tall bottom sheet). */
export const DEFAULT_MENU_PAGE_SIZE = 5;

const NEEDS = [
  { key: 'hunger', icon: 'cookie', color: '#f6a95c' },
  { key: 'happiness', icon: 'heart', color: '#f07fa0' },
  { key: 'energy', icon: 'sun', color: '#7fa3dc' },
] as const;
const BAR_W = 30;
const BAR_H = 8;
const FACE = 48;

function pill(graphics: Phaser.GameObjects.Graphics, wide: number, tall: number, tone: number) {
  const round = tall / 2;
  graphics.fillStyle(tone).fillRect(round, -round, wide - tall, tall).fillCircle(round, 0, round).fillCircle(wide - round, 0, round);
}

export class HUD {
  private readonly root: Phaser.GameObjects.Container;
  private nameText?: Phaser.GameObjects.Text;
  private coinText?: Phaser.GameObjects.Text;
  private coin?: Phaser.GameObjects.Image;
  private face?: Phaser.GameObjects.Image;
  private bars: { key: (typeof NEEDS)[number]['key']; fill: Phaser.GameObjects.Graphics; tone: number }[] = [];
  private k = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.root = scene.add.container(0, 0).setScrollFactor(0).setDepth(1190);
    markAsUi(scene, this.root);
    this.place();
    scene.scale.on('resize', this.place);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off('resize', this.place));
  }

  private build(k: number) {
    const { scene } = this;
    const px = (n: number) => `${Math.round(n * k)}px`;
    this.root.removeAll(true);
    this.bars = [];
    const panel = scene.add
      .rectangle(0, 0, HUD_PANEL_W * k, HUD_PANEL_H * k, hue(TINT.paper), 0.95)
      .setOrigin(0)
      .setRounded((HUD_PANEL_H / 2) * k)
      .setStrokeStyle(2 * k, hue(TINT.rose));
    const disc = scene.add.circle((HUD_PANEL_H / 2) * k, (HUD_PANEL_H / 2) * k, (FACE / 2) * k, hue(TINT.mist));
    this.face = scene.add.image(disc.x, disc.y, petTextureKey(State.data.petSpecies, 'idle1'));
    this.nameText = scene.add.text(64 * k, 19 * k, '', { fontFamily: HEAD_FONT, fontSize: px(16), color: TINT.ink }).setOrigin(0, 0.5);
    this.coinText = scene.add.text((HUD_PANEL_W - 18) * k, 19 * k, '0', { ...FONT, fontSize: px(14), color: TINT.deep }).setOrigin(1, 0.5);
    this.coin = scene.add.image(0, 19 * k, 'coin');
    this.coin.setScale((17 * k) / this.coin.height);
    this.root.add([panel, disc, this.face, this.nameText, this.coin, this.coinText]);
    NEEDS.forEach(({ key, icon, color }, index) => {
      const x = (72 + index * 49) * k;
      const y = 42 * k;
      const badge = scene.add.image(x, y, icon);
      badge.setScale((17 * k) / Math.max(badge.width, badge.height));
      const track = scene.add.graphics({ x: x + 11 * k, y });
      pill(track, BAR_W * k, BAR_H * k, hue(TINT.line));
      const fill = scene.add.graphics({ x: x + 11 * k, y });
      this.root.add([track, fill, badge]);
      this.bars.push({ key, fill, tone: hue(color) });
    });
    markAsUi(scene, this.root);
  }

  private place = () => {
    const view = sceneView(this.scene);
    if (view.k !== this.k) {
      this.k = view.k;
      this.build(view.k);
      this.refresh();
    }
    const { x, y } = hudPanel(view);
    this.root.setPosition(x, y);
  };

  refresh() {
    if (!this.root.scene) return;
    const { k } = this;
    this.nameText?.setText(State.data.petName || 'Your pet');
    this.coinText?.setText(String(State.coins));
    if (this.nameText && this.coinText && this.coin) {
      this.coin.x = this.coinText.x - this.coinText.width - 12 * k;
      const room = this.coin.x - 14 * k - this.nameText.x;
      this.nameText.setScale(Math.min(1, room / Math.max(1, this.nameText.width)));
    }
    if (this.face) {
      this.face.setTexture(petTextureKey(State.data.petSpecies, State.petExpression() === 'sad' ? 'sad' : 'idle1'));
      this.face.setScale((44 * k) / this.face.height);
    }
    for (const { key, fill, tone } of this.bars) {
      const wide = (State.data.pet[key] / 100) * BAR_W * k;
      fill.clear();
      if (wide > 1) pill(fill, Math.max(wide, BAR_H * k), BAR_H * k, tone);
    }
  }
}

export function toast(scene: Phaser.Scene, x: number, y: number, msg: string, color: string = TINT.ink) {
  // World-space: callers pass sprite / pointer world positions so the toast
  // stays over the action when the camera scrolls or zooms.
  const cam = scene.cameras.main;
  const k = sceneUiScale(scene.scale) / Math.max(1, cam.zoom);
  const seen = cam.zoom > 1 ? cam.worldView : null;
  const inView = seen && seen.width > 0 ? Phaser.Math.Clamp(y, seen.top + 70 * k, seen.bottom - 40 * k) : y;
  y = inView;
  const t = scene.add
    .text(x, y, msg, {
      ...FONT,
      fontSize: `${Math.round(14 * k)}px`,
      color,
      align: 'center',
      backgroundColor: `${TINT.paper}f2`,
      padding: { x: 12 * k, y: 5 * k },
    })
    .setOrigin(0.5)
    .setDepth(1500)
    .setScale(0.8);
  scene.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, y: y - 34, alpha: 0, delay: 1100, duration: 600, ease: 'Sine.easeIn', onComplete: () => t.destroy() });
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
  private static openStack: { close(): void }[] = [];

  static track(panel: { close(): void }) {
    blockUi();
    Menu.openStack.push(panel);
  }

  static untrack(panel: { close(): void }) {
    const at = Menu.openStack.indexOf(panel);
    if (at >= 0) Menu.openStack.splice(at, 1);
    unblockUi();
  }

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
      (hasFace ? 84 : 42 + (layout.subtitle ? 26 : 0)) + visibleOptions.length * 44 + 30;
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
          color: TINT.soft,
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
          color: opt.disabled ? TINT.faint : TINT.ink,
        })
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(2003);
      fitMenuLabel(label, w - labelLeft - 18 * k - (opt.icon ? iconW : 0), k);
      return label;
    });
    const rowHeights = labels.map((label) => Math.max(baseRowH, label.height + 14 * k));
    const rowsH = rowHeights.reduce((sum, rh) => sum + rh, 0);

    const headerH = hasFace ? Math.max(82 * k, 58 * k + subtitleH) : 42 * k + subtitleH;
    const hintH = 30 * k;
    const h = headerH + rowsH + hintH;
    const maxH = cam.height - 24;
    const panelH = Math.min(h, maxH);
    const cx = cam.width / 2;
    const cy =
      layout.anchor === 'bottom' ? cam.height - 16 - panelH / 2 : cam.height / 2;

    const dim = scene.add
      .rectangle(0, 0, cam.width, cam.height, hue(TINT.ink), 0.38)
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
      .rectangle(cx, cy, w, panelH, hue(TINT.paper))
      .setRounded(22 * k)
      .setScrollFactor(0)
      .setDepth(2001)
      .setStrokeStyle(3 * k, hue(TINT.rose))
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
        .rectangle(faceX, faceY, 64 * k, 64 * k, hue(TINT.mist))
        .setRounded(18 * k)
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
      .text(titleX, titleY, title, { fontFamily: HEAD_FONT, fontSize: px(19), color: TINT.deep })
      .setOrigin(titleOrigin, 0.5)
      .setScrollFactor(0)
      .setDepth(2002);
    this.objects.push(dim, panel, titleText);

    if (totalPages > 1) {
      const badge = scene.add
        .text(cx + w / 2 - 18 * k, titleY, `${safePage + 1} / ${totalPages}`, {
          ...FONT_SM,
          fontSize: px(10),
          color: TINT.deep,
          backgroundColor: TINT.blush,
          padding: { x: 6 * k, y: 3 * k },
        })
        .setOrigin(1, 0.5)
        .setScrollFactor(0)
        .setDepth(2003);
      this.objects.push(badge);
    }

    const top0 = cy - panelH / 2;
    let top = top0 + headerH;
    if (layout.subtitle && subtitlePreview) {
      subtitlePreview
        .setPosition(titleX, top0 + (hasFace ? 50 : 38) * k)
        .setOrigin(titleOrigin, 0)
        .setScrollFactor(0)
        .setDepth(2002)
        .setVisible(true);
      this.objects.push(subtitlePreview);
    }
    subtitlePreview = null;

    visibleOptions.forEach((opt, i) => {
      const rowH = rowHeights[i]!;
      const y = top + rowH / 2;
      top += rowH;
      const row = scene.add
        .rectangle(cx, y, w - 24 * k, rowH - 6 * k, hue(ROW_FILL[opt.tone ?? 'normal']))
        .setRounded(13 * k)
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
          color: TINT.faint,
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
        row.setFillStyle(hue(TINT.line), 0.45);
        label.setColor(TINT.faint);
        continue;
      }
      const on = this.enabledIndexes[this.selected] === i;
      row.setFillStyle(hue(on ? TINT.rose : ROW_FILL[opt.tone ?? 'normal']));
      row.setStrokeStyle((on ? 2 : 1.4) * this.k, hue(on ? TINT.deep : TINT.line));
      label.setColor(on ? TINT.deep : TINT.ink);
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
    playSound('open');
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

export interface BottomButtonDef {
  name: string;
  icon: string;
  key?: string;
  onTap: () => void;
}

export function bottomButtons(scene: Phaser.Scene, buttons: BottomButtonDef[], before: () => void) {
  const chips = [...buttons, { name: 'Menu', icon: 'gear', key: 'Esc', onTap: requestLeave }].map((def) => {
    const box = scene.add.rectangle(0, 0, 10, 10, hue(TINT.paper), 0.95).setOrigin(0);
    const icon = scene.add.image(0, 0, def.icon);
    const label = scene.add.text(0, 0, def.name, FONT_SM).setOrigin(0.5, 1);
    const root = scene.add.container(0, 0, [box, icon, label]).setScrollFactor(0).setDepth(1450);
    box.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      if (isPointerUiBlocked()) return;
      before();
      playSound('open');
      scene.tweens.add({ targets: root, scale: { from: 0.92, to: 1 }, duration: 160, ease: 'Back.easeOut' });
      def.onTap();
    });
    return { def, root, box, icon, label };
  });
  markAsUi(scene, ...chips.map(({ root }) => root));

  const relayout = () => {
    const view = sceneView(scene);
    const { size, step, left, top } = chipRow(view, chips.length);
    chips.forEach(({ root, box, icon, label }, index) => {
      root.setPosition(left + index * step, top);
      box.setSize(size, size).setRounded(size * 0.3).setStrokeStyle(size * 0.035, hue(TINT.rose));
      box.input?.hitArea.setTo(0, 0, size, size);
      icon.setPosition(size / 2, size * 0.4).setScale((size * 0.54) / Math.max(icon.frame.width, icon.frame.height));
      label.setFontSize(Math.round(size * 0.205)).setPosition(size / 2, size * 0.96);
    });
  };
  relayout();
  scene.scale.on('resize', relayout);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off('resize', relayout));
}

/** Leading keyboard hint on interaction prompts ("E / Space / click — Enter house"). */
const TOUCH_PROMPT_KEYS = /^E(?: \/ Space)? \/ click: /;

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
        color: this.touch ? TINT.white : TINT.ink,
        backgroundColor: this.touch ? TINT.deep : `${TINT.paper}f2`,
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
    const view = sceneView(this.scene);
    const { k } = view;
    if (k !== this.k) {
      this.k = k;
      this.text.setFontSize(Math.round(14 * k));
    }
    // Desktop keeps its unwrapped single line; scaled-up text may need two.
    if (k > 1) this.text.setWordWrapWidth(view.w - 56 * k);
    if (this.touch) {
      // Measure the bare line, then pad it out to a full tap target.
      this.text.setPadding(18 * k, 0);
      this.text.setPadding(18 * k, Math.max(8 * k, (MIN_TAP * k - this.text.height) / 2));
    } else {
      this.text.setPadding(10 * k, 5 * k);
    }
    this.text.setPosition(view.w / 2, promptCenterY(view, this.text.width, this.text.height));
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

import type Phaser from 'phaser';
import { Overlay } from './overlay';
import { playSound } from './audio';
import { isPortraitDesign } from '../game/viewport';
import { BODY_FONT, HEAD_FONT, hue, TINT } from '../ui/theme';

export interface AlbumCell {
  icon: string;
  known: boolean;
  name: string;
  note: string;
  badge?: string;
  open?: () => void;
}

export interface AlbumOptions {
  title: string;
  subtitle: string;
  cells: AlbumCell[];
  onBack: () => void;
  onClose: () => void;
}

export function openAlbum(scene: Phaser.Scene, { title, subtitle, cells, onBack, onClose }: AlbumOptions) {
  const overlay = new Overlay(scene);
  const { w, h, k, safe } = overlay.view;
  const portrait = isPortraitDesign(w, h);
  const margin = 12 * k;
  const side = Math.max(safe.left, safe.right) * k + margin;
  const wide = Math.min(w - side * 2, 720 * k);
  const tall = portrait ? Math.min(h - (safe.top + safe.bottom) * k - margin * 2, 620 * k) : Math.min(h - margin * 2, 440 * k);
  const left = (w - wide) / 2;
  const top = portrait ? (h - tall) / 2 : margin + (h - margin * 2 - tall) / 2;
  const text = (x: number, y: number, words: string, size: number, colour: string, head = false) =>
    scene.add.text(x, y, words, { fontFamily: head ? HEAD_FONT : BODY_FONT, fontStyle: head ? '' : 'bold', fontSize: `${Math.round(size * k)}px`, color: colour });

  const panel = scene.add.rectangle(left, top, wide, tall, hue(TINT.paper)).setOrigin(0).setRounded(24 * k).setStrokeStyle(3 * k, hue(TINT.rose)).setInteractive();
  panel.on('pointerdown', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event?: Phaser.Types.Input.EventData) => event?.stopPropagation());
  overlay.add(panel);
  overlay.add(text(left + 22 * k, top + 14 * k, title, 20, TINT.deep, true));
  overlay.add(text(left + 22 * k, top + 40 * k, subtitle, 12, TINT.soft));

  const button = (label: string, right: number, run: () => void) => {
    const words = text(0, 0, label, 14, TINT.deep, true).setOrigin(0.5);
    const box = scene.add.rectangle(0, 0, Math.max(words.width + 28 * k, 44 * k), 40 * k, hue(TINT.blush)).setRounded(20 * k).setStrokeStyle(1.5 * k, hue(TINT.rose)).setInteractive({ useHandCursor: true });
    const x = right - box.width / 2;
    const y = top + 32 * k;
    overlay.add(box.setPosition(x, y));
    overlay.add(words.setPosition(x, y));
    box.on('pointerdown', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event?: Phaser.Types.Input.EventData) => {
      event?.stopPropagation();
      run();
    });
    return right - box.width - 8 * k;
  };
  overlay.onClose = onClose;
  const beside = button('✕', left + wide - 14 * k, () => overlay.close());
  button('Back', beside, () => {
    overlay.close();
    onBack();
  });

  const pad = 18 * k;
  const headTall = 66 * k;
  const infoWide = portrait ? wide - pad * 2 : Math.min(wide * 0.34, 236 * k);
  const infoTall = portrait ? 168 * k : tall - headTall - pad;
  const gridWide = portrait ? wide - pad * 2 : wide - infoWide - pad * 3;
  const gridTall = portrait ? tall - headTall - infoTall - pad * 2 : tall - headTall - pad;
  let columns = 1;
  let size = 0;
  for (let count = 1; count <= cells.length; count++) {
    const fit = Math.min(gridWide / count, gridTall / Math.ceil(cells.length / count), 92 * k);
    if (fit > size) [columns, size] = [count, fit];
  }
  const gridLeft = left + pad + (gridWide - columns * size) / 2;
  const gridTop = top + headTall + Math.max(0, (gridTall - Math.ceil(cells.length / columns) * size) / 2);
  const infoLeft = portrait ? left + pad : left + wide - infoWide - pad;
  const infoTop = portrait ? top + tall - infoTall - pad : top + headTall;

  overlay.add(scene.add.rectangle(infoLeft, infoTop, infoWide, infoTall, hue(TINT.mist)).setOrigin(0).setRounded(18 * k));
  const bigTall = portrait ? 84 * k : Math.min(110 * k, infoTall * 0.4);
  const big = overlay.add(scene.add.image(portrait ? infoLeft + 60 * k : infoLeft + infoWide / 2, portrait ? infoTop + infoTall / 2 : infoTop + 14 * k + bigTall / 2, cells[0]?.icon ?? 'spark'));
  const wordsLeft = portrait ? infoLeft + 120 * k : infoLeft + 14 * k;
  const wordsWide = portrait ? infoWide - 134 * k : infoWide - 28 * k;
  const wordsTop = portrait ? infoTop + 22 * k : infoTop + bigTall + 26 * k;
  const name = overlay.add(text(wordsLeft, wordsTop, '', 17, TINT.ink, true)).setWordWrapWidth(wordsWide);
  const about = overlay.add(text(wordsLeft, wordsTop, '', 13, TINT.soft)).setWordWrapWidth(wordsWide).setLineSpacing(3 * k);

  const boxes: Phaser.GameObjects.Rectangle[] = [];
  let chosen = -1;
  const choose = (index: number) => {
    const cell = cells[index];
    if (!cell) return;
    if (index === chosen && cell.open) {
      overlay.onClose = undefined;
      overlay.close();
      cell.open();
      return;
    }
    if (chosen >= 0) playSound('open');
    chosen = index;
    boxes.forEach((box, at) => box.setFillStyle(hue(at === index ? TINT.rose : TINT.white)).setStrokeStyle(1.5 * k, hue(at === index ? TINT.deep : TINT.line)));
    big.setTexture(cell.icon);
    big.setScale(bigTall / Math.max(big.width, big.height));
    if (cell.known) big.clearTint();
    else big.setTintFill(hue(TINT.sky));
    name.setText(cell.name);
    about.setText(cell.note).setY(name.y + name.height + 6 * k);
  };

  cells.forEach((cell, index) => {
    const x = gridLeft + (index % columns) * size + size / 2;
    const y = gridTop + Math.floor(index / columns) * size + size / 2;
    const box = scene.add.rectangle(x, y, size - 6 * k, size - 6 * k, hue(TINT.white)).setRounded(12 * k).setInteractive({ useHandCursor: true });
    box.on('pointerdown', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event?: Phaser.Types.Input.EventData) => {
      event?.stopPropagation();
      choose(index);
    });
    boxes.push(box);
    overlay.add(box);
    const icon = overlay.add(scene.add.image(x, cell.badge ? y - size * 0.08 : y, cell.icon));
    icon.setScale((size * (cell.badge ? 0.56 : 0.66)) / Math.max(icon.width, icon.height));
    if (!cell.known) icon.setTintFill(hue(TINT.line));
    if (cell.badge) overlay.add(text(x, y + size * 0.36, cell.badge, Math.max(9, size / k / 6.4), TINT.deep).setOrigin(0.5));
  });
  choose(Math.max(0, cells.findIndex((cell) => cell.known)));
  overlay.settle();
  return overlay;
}

import type Phaser from 'phaser';
import { Overlay } from './overlay';
import { isPortraitDesign } from '../game/viewport';
import { BODY_FONT, HEAD_FONT, hue, TINT } from '../ui/theme';
import { residentById, RESIDENTS } from '../village/residents';
import { cardNote } from '../village/talk';

const BACKS = ['#f7cac9', '#c9d8f3', '#ffe3a8', '#c8ebda', '#e2d3f5', '#ffd3c2'] as const;
const CARD_W = 168;
const CARD_H = 252;

export const cardTone = (id: string) => BACKS[RESIDENTS.findIndex((one) => one.id === id) % BACKS.length] ?? BACKS[0];

export function drawCard(scene: Phaser.Scene, id: string, tall: number): Phaser.GameObjects.Container {
  const who = residentById(id)!;
  const s = tall / CARD_H;
  const frame = scene.add.rectangle(0, 0, CARD_W * s, CARD_H * s, hue(TINT.white)).setRounded(14 * s).setStrokeStyle(2 * s, hue(TINT.rose));
  const back = scene.add.rectangle(0, -14 * s, (CARD_W - 18) * s, (CARD_H - 46) * s, hue(cardTone(id))).setRounded(10 * s);
  const shine = scene.add.image(0, -16 * s, 'glow').setDisplaySize(190 * s, 190 * s).setAlpha(0.9);
  const portrait = scene.add.image(0, 82 * s, who.face).setOrigin(0.5, 1);
  portrait.setScale(Math.min((150 * s) / portrait.height, (140 * s) / portrait.width));
  const sparks = [[-58, -96, 1.1], [56, -84, 0.8], [-52, 12, 0.7], [60, 30, 1]].map(([x, y, size]) => scene.add.image(x! * s, y! * s, 'spark').setScale(size! * s));
  const name = scene.add.text(0, (CARD_H / 2 - 18) * s, who.name, { fontFamily: HEAD_FONT, fontSize: `${Math.round(16 * s)}px`, color: TINT.deep }).setOrigin(0.5);
  return scene.add.container(0, 0, [frame, back, shine, portrait, ...sparks, name]);
}

export function showPhotoCard(scene: Phaser.Scene, id: string, news = ''): Overlay {
  const overlay = new Overlay(scene, 0.55);
  const { w, h, k } = overlay.view;
  const portrait = isPortraitDesign(w, h);
  const tall = Math.min(h * (portrait ? 0.46 : 0.8), 340 * k);
  const wide = (tall * CARD_W) / CARD_H;
  const room = portrait ? w - 48 * k : Math.min(w - wide - 90 * k, 330 * k);
  const left = (w - wide - room - 26 * k) / 2;
  const card = overlay.add(drawCard(scene, id, tall)).setPosition(portrait ? w / 2 : left + wide / 2, portrait ? h * 0.34 : h / 2);
  const words = `“${cardNote(id)}”${news ? `\n\n${news}` : ''}`;
  overlay.add(
    scene.add
      .text(portrait ? w / 2 : left + wide + 26 * k, portrait ? h * 0.34 + tall / 2 + 26 * k : h / 2, words, {
        fontFamily: BODY_FONT,
        fontStyle: 'bold',
        fontSize: `${Math.round(17 * k)}px`,
        color: TINT.white,
        align: portrait ? 'center' : 'left',
        wordWrap: { width: room },
        lineSpacing: 5 * k,
      })
      .setOrigin(portrait ? 0.5 : 0, portrait ? 0 : 0.5),
  );
  overlay.settle();
  card.setScale(0.2).setAngle(-14);
  scene.tweens.add({ targets: card, scale: 1, angle: -3, duration: 420, ease: 'Back.easeOut' });
  return overlay;
}

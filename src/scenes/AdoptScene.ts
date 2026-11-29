import Phaser from 'phaser';
import { isEmbedded } from '../embed/nativeBridge';
import { State } from '../systems/GameState';
import {
  CLASSIC_PETS,
  MASCOT_PETS,
  PET_SPECIES,
  PET_SPECIES_LIST,
  PUFFLE_PETS,
  petAnimKey,
  petDrawScale,
  petTextureKey,
  type PetSpecies,
} from '../systems/pets';
import { bindSceneResize } from '../systems/sceneResize';
import { keyboardLift, softKeyboardInset } from '../systems/chat';
import { validatePetName } from '../systems/profileNameRules';
import { adoptLayout, type AdoptPlan, type RowPlan } from '../systems/adoptLayout';
import { isPortraitDesign, uiScaleFor } from '../game/viewport';

const FONT = { fontFamily: 'monospace', fontSize: '14px', color: '#efe8ff' };
/** Target display heights so every card in a row matches, regardless of texture size. */
const COMPANION_DISPLAY_H = 61; // was 32×1.9
const PUFFLE_DISPLAY_H = 50; // was 32×1.55
/** Selected cards grow relative to base (not +fixed) so plate pets stay sane. */
const SELECTED_SCALE_MULT = 1.2;

/** Reads as a suggestion, not a pre-filled value; the field itself starts empty. */
/** The name field's height in CSS px. */
const NAME_FIELD_H = 40;
/** Smallest comfortable tap target, in CSS px (= iOS pt). */
const MIN_TAP_CSS = 44;

function nameHint(species: PetSpecies): string {
  return `e.g. ${PET_SPECIES[species].defaultName}`;
}

/**
 * First-run screen: pick a Tamagotchi or Club Penguin Puffle and name them.
 */
export class AdoptScene extends Phaser.Scene {
  private selected: PetSpecies = 'mametchi';
  private cards: Partial<
    Record<PetSpecies, { ring: Phaser.GameObjects.Rectangle; sprite: Phaser.GameObjects.Sprite }>
  > = {};
  private nameInput!: HTMLInputElement;
  private errorText!: Phaser.GameObjects.Text;
  private plan!: AdoptPlan;
  private startButton!: Phaser.GameObjects.Text;
  /** CSS px the game is slid up by while the keyboard covers the name field. */
  private lift = 0;

  constructor() {
    super('Adopt');
  }

  create(data?: { species?: PetSpecies; name?: string }) {
    this.cameras.main.setBackgroundColor('#152030');
    const cx = this.cameras.main.width / 2;
    const cy = this.cameras.main.height / 2;
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.add.rectangle(cx, cy, w, h, 0x152030).setDepth(-10);
    const plan = adoptLayout(w, h, isPortraitDesign(w, h), uiScaleFor(this.scale.displaySize.width, w), isEmbedded());
    this.plan = plan;
    const k = plan.k;
    const px = (size: number) => `${Math.round(size * k)}px`;

    // The app's own top bar already says "Pet Village".
    if (plan.title !== null) {
      this.add
        .text(cx, plan.title, 'Pet Village', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: px(16),
          color: '#7ed6a8',
        })
        .setOrigin(0.5);
    }

    this.add
      .text(cx, plan.choose, 'Choose your pet', { ...FONT, fontSize: px(20), color: '#ffb3d1' })
      .setOrigin(0.5);

    const heading = (y: number, label: string) =>
      this.add.text(cx, y, label, { ...FONT, fontSize: px(13), color: '#ffe066' }).setOrigin(0.5);
    heading(plan.groups.classic.heading, 'Tamagotchi');
    this.layoutRow(CLASSIC_PETS, plan.groups.classic, COMPANION_DISPLAY_H);
    heading(plan.groups.mascot.heading, 'Friends');
    this.layoutRow(MASCOT_PETS, plan.groups.mascot, COMPANION_DISPLAY_H);
    heading(plan.groups.puffle.heading, 'Puffles');
    this.layoutRow(PUFFLE_PETS, plan.groups.puffle, PUFFLE_DISPLAY_H);

    this.selectSpecies(data?.species ?? 'mametchi');

    this.add
      .text(cx, plan.nameLabel, 'Name your pet', { ...FONT, fontSize: px(13), color: '#c8c8dc' })
      .setOrigin(0.5);

    this.nameInput = document.createElement('input');
    this.nameInput.type = 'text';
    this.nameInput.maxLength = 16;
    // Empty on open — only a soft placeholder hint. Pre-filling species defaults
    // made two friends hit the same name and get stuck on adopt.
    this.nameInput.placeholder = nameHint('mametchi');
    this.nameInput.value = data?.name ?? '';
    this.nameInput.autocomplete = 'off';
    this.nameInput.spellcheck = false;
    // iOS would "fix" a pet's name into a dictionary word.
    this.nameInput.setAttribute('autocorrect', 'off');
    this.nameInput.setAttribute('autocapitalize', 'words');
    Object.assign(this.nameInput.style, {
      position: 'absolute',
      width: '220px',
      height: `${NAME_FIELD_H}px`,
      border: '3px solid #3a3352',
      borderRadius: '0',
      background: '#161225',
      color: '#efe8ff',
      fontFamily: 'VT323, monospace',
      fontSize: '22px',
      textAlign: 'center',
      outline: 'none',
      zIndex: '20',
      boxSizing: 'border-box',
    } as CSSStyleDeclaration);
    this.game.canvas.parentElement?.appendChild(this.nameInput);
    this.positionNameInput();
    bindSceneResize(this.scale, this.events, this.positionNameInput);
    const builtFor = { w, h, k: plan.k };
    bindSceneResize(this.scale, this.events, () => {
      const cam = this.cameras.main;
      const k = adoptLayout(cam.width, cam.height, isPortraitDesign(cam.width, cam.height), uiScaleFor(this.scale.displaySize.width, cam.width), isEmbedded()).k;
      if (cam.width === builtFor.w && cam.height === builtFor.h && k === builtFor.k) return;
      this.scene.restart({ species: this.selected, name: this.nameInput.value });
    });

    this.errorText = this.add
      .text(cx, plan.error, '', { ...FONT, fontSize: px(13), color: '#ff8f8f', align: 'center', wordWrap: { width: w - 32 * k } })
      .setOrigin(0.5);

    const start = this.add
      .text(cx, plan.start, 'Start adventure', {
        ...FONT,
        fontSize: px(18),
        color: '#7ed6a8',
        backgroundColor: '#0d3d2a',
        padding: { x: Math.round(20 * k), y: Math.round(10 * k) },
      })
      .setOrigin(0.5);
    // Phones: a full 44pt target, however far the layout had to shrink.
    const cssPerPx = this.scale.displaySize.width / w;
    if (k > 1) start.setPadding(Math.round(20 * k), Math.max(Math.round(10 * k), (MIN_TAP_CSS / cssPerPx - (start.height - 2 * Math.round(10 * k))) / 2));
    start.setInteractive({ useHandCursor: true });

    start.on('pointerover', () => start.setColor('#a8e6cf'));
    start.on('pointerout', () => start.setColor('#7ed6a8'));
    start.on('pointerdown', () => this.confirm());
    this.startButton = start;

    // iOS slides its keyboard over the page without resizing it, and the app's
    // WebView can't scroll, so the field and Start vanished under it. Slide the
    // game up while the keyboard is open instead.
    const viewport = window.visualViewport;
    this.nameInput.addEventListener('focus', this.liftForKeyboard);
    this.nameInput.addEventListener('blur', this.liftForKeyboard);
    viewport?.addEventListener('resize', this.liftForKeyboard);
    viewport?.addEventListener('scroll', this.liftForKeyboard);
    // game.destroy() (guest -> sign in) skips SHUTDOWN, so clean up on either.
    let unbound = false;
    const unbindViewport = () => {
      if (unbound) return;
      unbound = true;
      viewport?.removeEventListener('resize', this.liftForKeyboard);
      viewport?.removeEventListener('scroll', this.liftForKeyboard);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unbindViewport);
    this.events.once(Phaser.Scenes.Events.DESTROY, unbindViewport);

    this.nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.confirm();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.teardownDom());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.teardownDom());
  }

  private layoutRow(
    defs: typeof CLASSIC_PETS | typeof PUFFLE_PETS | typeof MASCOT_PETS,
    row: RowPlan,
    displayH: number,
  ) {
    const k = this.plan.k;
    const { spacing, cardW, cardH, perRow } = row;

    defs.forEach((def, i) => {
      const r = Math.floor(i / perRow);
      const inRow = Math.min(perRow, defs.length - r * perRow);
      const x = this.cameras.main.width / 2 + ((i % perRow) - (inRow - 1) / 2) * spacing;
      const centerY = row.rows[r]!;
      const ring = this.add
        .rectangle(x, centerY, cardW, cardH, 0x2a2440, 0.95)
        .setStrokeStyle(2, 0x3a3352)
        .setInteractive({ useHandCursor: true });

      const scale = petDrawScale(this, def.id, displayH * k);
      const sprite = this.add
        .sprite(x, centerY - (def.group === 'puffle' ? 8 : 10) * k, petTextureKey(def.id, 'idle1'))
        .setScale(scale)
        .setInteractive({ useHandCursor: true });
      sprite.play(petAnimKey(def.id, 'bounce'));

      const label = this.add
        .text(x, centerY + cardH / 2 - 13 * k, def.label.replace(' Puffle', ''), {
          ...FONT,
          fontSize: `${Math.round((def.group === 'puffle' ? 11 : 12) * k)}px`,
          color: '#ffe066',
        })
        .setOrigin(0.5);
      // Long names (Kuchipatchi, Mame Kitty) ran past narrow cards on the 7-wide row.
      for (let size = parseInt(label.style.fontSize as string, 10); label.width > cardW - 6 && size > 8; ) {
        label.setFontSize(--size);
      }

      const pick = () => this.selectSpecies(def.id);
      ring.on('pointerdown', pick);
      sprite.on('pointerdown', pick);
      this.cards[def.id] = { ring, sprite };
    });
  }

  private positionNameInput = () => {
    const parent = this.game.canvas.parentElement;
    if (!parent) return;
    const canvasRect = this.game.canvas.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();
    const scaleX = canvasRect.width / this.scale.width;
    const scaleY = canvasRect.height / this.scale.height;
    const left = canvasRect.left - parentRect.left + (this.scale.width / 2) * scaleX - 110;
    const top = canvasRect.top - parentRect.top + this.plan.nameInput * scaleY - NAME_FIELD_H / 2;
    this.nameInput.style.left = `${left}px`;
    this.nameInput.style.top = `${top}px`;
  };

  private liftForKeyboard = () => {
    const host = this.game.canvas.parentElement;
    if (!host || !this.startButton) return;
    let next = 0;
    if (document.activeElement === this.nameInput) {
      const canvasRect = this.game.canvas.getBoundingClientRect();
      const scaleY = canvasRect.height / this.scale.height;
      // Undo the current slide so the maths starts from the resting layout.
      const startBottom = canvasRect.top + this.lift + this.startButton.getBounds().bottom * scaleY;
      next = keyboardLift(startBottom, softKeyboardInset(window.visualViewport, window.innerHeight), window.innerHeight);
    }
    this.setLift(next);
  };

  private setLift(px: number) {
    if (px === this.lift) return;
    this.lift = px;
    const host = this.game.canvas.parentElement;
    if (host) host.style.transform = px ? `translateY(${-px}px)` : '';
    // Phaser maps touches through the canvas's cached bounds (gone mid-destroy).
    this.scale?.updateBounds();
  }

  private selectSpecies(species: PetSpecies) {
    this.selected = species;
    for (const def of PET_SPECIES_LIST) {
      const card = this.cards[def.id];
      if (!card) continue;
      const on = def.id === species;
      card.ring.setStrokeStyle(2, on ? 0x7ed6a8 : 0x3a3352);
      card.ring.setFillStyle(on ? 0x342a52 : 0x2a2440, 0.95);
      const displayH = def.group === 'puffle' ? PUFFLE_DISPLAY_H : COMPANION_DISPLAY_H;
      const base = petDrawScale(this, def.id, displayH * this.plan.k);
      card.sprite.setScale(on ? base * SELECTED_SCALE_MULT : base);
    }
    if (this.nameInput) {
      // Placeholder only — never overwrite a typed name when browsing pets.
      this.nameInput.placeholder = nameHint(species);
    }
  }

  private confirming = false;

  private async confirm() {
    if (this.confirming) return;
    let name: string;
    if (!this.nameInput.value.trim()) {
      this.errorText.setText('Name your pet first.');
      this.nameInput.focus();
      return;
    }
    try {
      name = validatePetName(this.nameInput.value);
    } catch (error) {
      // The rule's own wording runs to 80 characters; this fits a phone.
      this.errorText.setText('Use up to 16 letters, numbers or spaces.');
      this.nameInput.focus();
      return;
    }
    this.confirming = true;
    try {
      await State.adopt(this.selected, name);
    } catch (err) {
      this.confirming = false;
      const message = err instanceof Error ? err.message : '';
      this.errorText.setText(
        /pet name is already taken/i.test(message)
          ? 'That name is taken. Try another.'
          : 'Couldn’t save your pet. Try again.',
      );
      return;
    }
    this.teardownDom();
    this.scene.start('Town');
  }

  private teardownDom() {
    this.setLift(0);
    this.nameInput?.remove();
  }
}

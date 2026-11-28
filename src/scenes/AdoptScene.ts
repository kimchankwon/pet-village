import Phaser from 'phaser';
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
import { validatePetName } from '../systems/profileNameRules';

const FONT = { fontFamily: 'monospace', fontSize: '14px', color: '#efe8ff' };
/** Target display heights so every card in a row matches, regardless of texture size. */
const COMPANION_DISPLAY_H = 61; // was 32×1.9
const PUFFLE_DISPLAY_H = 50; // was 32×1.55
/** Selected cards grow relative to base (not +fixed) so plate pets stay sane. */
const SELECTED_SCALE_MULT = 1.2;

/** Reads as a suggestion, not a pre-filled value; the field itself starts empty. */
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
  private oy = 0;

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
    this.oy = Math.max(0, Math.round((h - 600) / 2));
    const oy = this.oy;

    this.add
      .text(cx, oy + 36, 'Pet Village', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '16px',
        color: '#7ed6a8',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, oy + 68, 'Choose your pet', { ...FONT, fontSize: '20px', color: '#ffb3d1' })
      .setOrigin(0.5);

    this.add
      .text(cx, oy + 90, 'Pick a companion, then give them a name.', {
        ...FONT,
        fontSize: '12px',
        color: '#a89bc4',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, oy + 113, 'Tamagotchi', { ...FONT, fontSize: '13px', color: '#ffe066' })
      .setOrigin(0.5);
    // 7 classic pets — tighter spacing so the row still fits.
    this.layoutRow(CLASSIC_PETS, oy + 168, 88, COMPANION_DISPLAY_H, 84);

    this.add
      .text(cx, oy + 232, 'Friends', { ...FONT, fontSize: '13px', color: '#ffe066' })
      .setOrigin(0.5);
    this.layoutRow(MASCOT_PETS, oy + 288, 140, COMPANION_DISPLAY_H, 100);

    this.add
      .text(cx, oy + 352, 'Puffles', { ...FONT, fontSize: '13px', color: '#ffe066' })
      .setOrigin(0.5);
    this.layoutRow(PUFFLE_PETS, oy + 408, 72, PUFFLE_DISPLAY_H, 88);

    this.selectSpecies(data?.species ?? 'mametchi');

    this.add
      .text(cx, oy + 468, 'Pet name', { ...FONT, fontSize: '13px', color: '#c8c8dc' })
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
    Object.assign(this.nameInput.style, {
      position: 'absolute',
      width: '220px',
      height: '34px',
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
    const builtFor = { w, h };
    bindSceneResize(this.scale, this.events, () => {
      const cam = this.cameras.main;
      if (cam.width === builtFor.w && cam.height === builtFor.h) return;
      this.scene.restart({ species: this.selected, name: this.nameInput.value });
    });

    this.errorText = this.add
      .text(cx, oy + 534, '', { ...FONT, fontSize: '13px', color: '#ff6b6b' })
      .setOrigin(0.5);

    const start = this.add
      .text(cx, oy + 568, '[ Start adventure ]', {
        ...FONT,
        fontSize: '18px',
        color: '#7ed6a8',
        backgroundColor: '#0d3d2a',
        padding: { x: 16, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    start.on('pointerover', () => start.setColor('#a8e6cf'));
    start.on('pointerout', () => start.setColor('#7ed6a8'));
    start.on('pointerdown', () => this.confirm());

    this.nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.confirm();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.teardownDom());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.teardownDom());
  }

  private layoutRow(
    defs: typeof CLASSIC_PETS | typeof PUFFLE_PETS | typeof MASCOT_PETS,
    centerY: number,
    spacing: number,
    displayH: number,
    cardH: number,
  ) {
    const n = defs.length;
    spacing = Math.min(spacing, (this.cameras.main.width - 16) / n);
    const startX = this.cameras.main.width / 2 - ((n - 1) * spacing) / 2;
    const cardW = Math.min(180, spacing - 8);

    defs.forEach((def, i) => {
      const x = startX + i * spacing;
      const ring = this.add
        .rectangle(x, centerY, cardW, cardH, 0x2a2440, 0.95)
        .setStrokeStyle(2, 0x3a3352)
        .setInteractive({ useHandCursor: true });

      const scale = petDrawScale(this, def.id, displayH);
      const sprite = this.add
        .sprite(x, centerY - (def.group === 'puffle' ? 8 : 10), petTextureKey(def.id, 'idle1'))
        .setScale(scale)
        .setInteractive({ useHandCursor: true });
      sprite.play(petAnimKey(def.id, 'bounce'));

      const label = this.add
        .text(x, centerY + cardH / 2 - 13, def.label.replace(' Puffle', ''), {
          ...FONT,
          fontSize: def.group === 'puffle' ? '11px' : '12px',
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
    const top = canvasRect.top - parentRect.top + (this.oy + 500) * scaleY - 17;
    this.nameInput.style.left = `${left}px`;
    this.nameInput.style.top = `${top}px`;
  };

  private selectSpecies(species: PetSpecies) {
    this.selected = species;
    for (const def of PET_SPECIES_LIST) {
      const card = this.cards[def.id];
      if (!card) continue;
      const on = def.id === species;
      card.ring.setStrokeStyle(2, on ? 0x7ed6a8 : 0x3a3352);
      card.ring.setFillStyle(on ? 0x342a52 : 0x2a2440, 0.95);
      const displayH = def.group === 'puffle' ? PUFFLE_DISPLAY_H : COMPANION_DISPLAY_H;
      const base = petDrawScale(this, def.id, displayH);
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
      this.errorText.setText('Give your pet a name!');
      this.nameInput.focus();
      return;
    }
    try {
      name = validatePetName(this.nameInput.value);
    } catch (error) {
      this.errorText.setText(error instanceof Error ? error.message : 'Give your pet a name!');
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
          ? 'That pet name is already taken'
          : 'Could not adopt. Please try again.',
      );
      return;
    }
    this.teardownDom();
    this.scene.start('Town');
  }

  private teardownDom() {
    this.nameInput?.remove();
  }
}

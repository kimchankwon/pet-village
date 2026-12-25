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
import { adoptLayout, type AdoptGroup, type AdoptPlan } from '../systems/adoptLayout';
import { isPortraitDesign, uiScaleFor } from '../game/viewport';
import { safeArea } from '../game/safeArea';
import { layBackdrop } from '../sprites';
import { BODY_FONT, HEAD_FONT, hue, TINT } from '../ui/theme';

const FONT = { fontFamily: BODY_FONT, fontStyle: 'bold', fontSize: '14px', color: TINT.ink };
const GROUP_NAMES: Record<AdoptGroup, string> = { classic: 'Tamagotchi', mascot: 'Friends', puffle: 'Gemlings' };
const SELECTED_SCALE_MULT = 1.12;

/** Reads as a suggestion, not a pre-filled value; the field itself starts empty. */
/** The name field's height in CSS px. */
const NAME_FIELD_H = 40;
/** Smallest comfortable tap target, in CSS px (= iOS pt). */
const MIN_TAP_CSS = 44;

function nameHint(species: PetSpecies): string {
  return `e.g. ${PET_SPECIES[species].defaultName}`;
}

/**
 * First-run screen: pick a pet and name them.
 */
export class AdoptScene extends Phaser.Scene {
  private selected: PetSpecies = 'mametchi';
  private cards: Partial<
    Record<PetSpecies, { ring: Phaser.GameObjects.Rectangle; sprite: Phaser.GameObjects.Sprite; tall: number }>
  > = {};
  private nameInput!: HTMLInputElement;
  private errorText!: Phaser.GameObjects.Text;
  private plan!: AdoptPlan;
  private preview: Phaser.GameObjects.Sprite | null = null;
  private startButton!: Phaser.GameObjects.Text;
  /** CSS px the game is slid up by while the keyboard covers the name field. */
  private lift = 0;

  constructor() {
    super('Adopt');
  }

  create(data?: { species?: PetSpecies; name?: string }) {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    const plan = this.layout();
    this.plan = plan;
    this.preview = null;
    const k = plan.k;
    const px = (size: number) => `${Math.round(size * k)}px`;
    layBackdrop(this, 'hills', { floor: h * 0.82, horizon: h * 0.66 });

    if (plan.title) {
      this.add
        .text(plan.title.x, plan.title.y, 'Pet Village', { fontFamily: HEAD_FONT, fontSize: px(26), color: TINT.white, stroke: TINT.ink, strokeThickness: 5 * k })
        .setOrigin(0.5);
    }
    this.add
      .text(plan.choose.x, plan.choose.y, 'Choose your pet', {
        fontFamily: HEAD_FONT,
        fontSize: px(22),
        color: TINT.deep,
        backgroundColor: `${TINT.paper}f2`,
        padding: { x: 20 * k, y: 6 * k },
      })
      .setOrigin(0.5);
    for (const [group, label] of Object.entries(GROUP_NAMES) as [AdoptGroup, string][]) {
      const at = plan.headings[group];
      if (at) this.add.text(at.x, at.y, label, { ...FONT, fontSize: px(14), color: TINT.deep }).setOrigin(0.5);
    }
    if (plan.preview) {
      const top = plan.choose.y - 20 * k;
      const bottom = plan.form.start + 34 * k;
      this.add
        .rectangle(plan.form.x, (top + bottom) / 2, plan.form.wide, bottom - top, hue(TINT.paper), 0.92)
        .setRounded(26 * k)
        .setStrokeStyle(3 * k, hue(TINT.rose));
      this.add.ellipse(plan.preview.x, plan.preview.y - 4 * k, 150 * k, 30 * k, hue(TINT.mist));
      this.preview = this.add.sprite(plan.preview.x, plan.preview.y, petTextureKey('mametchi', 'idle1')).setOrigin(0.5, 1);
    }
    this.layoutCards(CLASSIC_PETS, 'classic');
    this.layoutCards(MASCOT_PETS, 'mascot');
    this.layoutCards(PUFFLE_PETS, 'puffle');

    const changing = State.data.adopted;
    if (changing) this.addBackButton(plan, px);

    this.selectSpecies(data?.species ?? (changing ? State.data.petSpecies : 'mametchi'));

    this.add
      .text(plan.form.x, plan.form.label, 'Name your pet', { ...FONT, fontSize: px(14), color: TINT.soft })
      .setOrigin(0.5);

    this.nameInput = document.createElement('input');
    this.nameInput.type = 'text';
    this.nameInput.maxLength = 16;
    // Empty on open — only a soft placeholder hint. Pre-filling species defaults
    // made two friends hit the same name and get stuck on adopt.
    this.nameInput.placeholder = nameHint(this.selected);
    this.nameInput.value = data?.name ?? '';
    this.nameInput.autocomplete = 'off';
    this.nameInput.spellcheck = false;
    // iOS would "fix" a pet's name into a dictionary word.
    this.nameInput.setAttribute('autocorrect', 'off');
    this.nameInput.setAttribute('autocapitalize', 'words');
    Object.assign(this.nameInput.style, {
      position: 'absolute',
      width: `${this.fieldWidth()}px`,
      height: `${NAME_FIELD_H}px`,
      border: `3px solid ${TINT.rose}`,
      borderRadius: '20px',
      background: TINT.white,
      color: TINT.ink,
      fontFamily: BODY_FONT,
      fontSize: '18px',
      fontWeight: '700',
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
      const { k } = this.layout();
      if (cam.width === builtFor.w && cam.height === builtFor.h && k === builtFor.k) return;
      this.scene.restart({ species: this.selected, name: this.nameInput.value });
    });

    this.errorText = this.add
      .text(plan.form.x, plan.form.error, '', { ...FONT, fontSize: px(13), color: TINT.alert, align: 'center', wordWrap: { width: plan.form.wide - 24 * k } })
      .setOrigin(0.5);

    const start = this.add
      .text(plan.form.x, plan.form.start, 'Move in', {
        fontFamily: HEAD_FONT,
        fontSize: px(19),
        color: TINT.white,
        backgroundColor: TINT.deep,
        padding: { x: Math.round(20 * k), y: Math.round(10 * k) },
      })
      .setOrigin(0.5);
    // Phones: a full 44pt target, however far the layout had to shrink.
    const cssPerPx = this.scale.displaySize.width / w;
    if (k > 1) start.setPadding(Math.round(20 * k), Math.max(Math.round(10 * k), (MIN_TAP_CSS / cssPerPx - (start.height - 2 * Math.round(10 * k))) / 2));
    start.setInteractive({ useHandCursor: true });

    start.on('pointerdown', () => this.confirm());
    this.startButton = start;

    // iOS slides its keyboard over the page without resizing it, and the app's
    // WebView can't scroll, so the field and Start vanished under it. Slide the
    // game up while the keyboard is open instead.
    const viewport = window.visualViewport;
    this.nameInput.addEventListener('focus', this.liftForKeyboard);
    this.nameInput.addEventListener('blur', this.lowerAfterTap);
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
      if (e.key === 'Escape') this.keepCurrentPet();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.teardownDom());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.teardownDom());
  }

  private addBackButton(plan: AdoptPlan, px: (size: number) => string) {
    const pad = { x: Math.round(14 * plan.k), y: Math.round(7 * plan.k) };
    const back = this.add
      .text(plan.back.x, plan.back.y, '‹ Back', {
        fontFamily: HEAD_FONT,
        fontSize: px(17),
        color: TINT.white,
        backgroundColor: TINT.deep,
        padding: pad,
      })
      .setOrigin(0, 0.5);
    const cssPerPx = this.scale.displaySize.width / this.cameras.main.width;
    const slackX = Math.max(0, MIN_TAP_CSS / cssPerPx - back.width) / 2;
    const slackY = Math.max(0, MIN_TAP_CSS / cssPerPx - back.height) / 2;
    back.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(-slackX, -slackY, back.width + slackX * 2, back.height + slackY * 2),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    back.on('pointerdown', () => this.keepCurrentPet());
    this.input.keyboard?.once('keydown-ESC', () => this.keepCurrentPet());
  }

  private keepCurrentPet() {
    if (this.confirming || !State.data.adopted || !this.scene.isActive()) return;
    this.teardownDom();
    this.scene.start('Town');
  }

  private fieldWidth() {
    const perPx = this.scale.displaySize.width / this.cameras.main.width;
    return Math.min(220, (this.plan.form.wide - 28 * this.plan.k) * perPx);
  }

  private layout(): AdoptPlan {
    const { width, height } = this.cameras.main;
    const scale = uiScaleFor(this.scale.displaySize.width, width);
    const safe = safeArea();
    return adoptLayout(width, height, isPortraitDesign(width, height), scale, isEmbedded(), {
      left: safe.left * scale,
      right: safe.right * scale,
    });
  }

  private layoutCards(defs: typeof CLASSIC_PETS | typeof PUFFLE_PETS | typeof MASCOT_PETS, group: AdoptGroup) {
    const { k, cells, cards } = this.plan;
    const { w, h } = cards[group];
    defs.forEach((def, i) => {
      const { x, y } = cells[group][i]!;
      const ring = this.add
        .rectangle(x, y, w, h, hue(TINT.paper), 0.9)
        .setRounded(18 * k)
        .setInteractive({ useHandCursor: true });
      const sprite = this.add.sprite(x, y - 11 * k, petTextureKey(def.id, 'idle1'));
      sprite.play(petAnimKey(def.id, 'bounce'));
      const label = this.add
        .text(x, y + h / 2 - 14 * k, def.label.replace(' Gemling', ''), { ...FONT, fontSize: `${Math.round(13 * k)}px` })
        .setOrigin(0.5);
      for (let size = parseInt(label.style.fontSize as string, 10); label.width > w - 8 * k && size > 8; ) label.setFontSize(--size);
      ring.on('pointerdown', () => this.selectSpecies(def.id));
      this.cards[def.id] = { ring, sprite, tall: h - 42 * k };
    });
  }

  private positionNameInput = () => {
    const parent = this.game.canvas.parentElement;
    if (!parent) return;
    const canvasRect = this.game.canvas.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();
    const scaleX = canvasRect.width / this.scale.width;
    const scaleY = canvasRect.height / this.scale.height;
    const left = canvasRect.left - parentRect.left + this.plan.form.x * scaleX - this.fieldWidth() / 2;
    const top = canvasRect.top - parentRect.top + this.plan.form.input * scaleY - NAME_FIELD_H / 2;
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

  private lowerAfterTap = () => {
    window.setTimeout(() => {
      if (this.nameInput.isConnected) this.liftForKeyboard();
    }, 0);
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
      card.ring.setStrokeStyle((on ? 5 : 2) * this.plan.k, hue(on ? TINT.deep : TINT.line)).setFillStyle(hue(on ? TINT.honey : TINT.paper), on ? 1 : 0.9);
      const base = petDrawScale(this, def.id, card.tall);
      card.sprite.setScale(on ? base * SELECTED_SCALE_MULT : base);
    }
    if (this.preview && this.plan.preview) {
      this.preview.play(petAnimKey(species, 'bounce')).setScale(petDrawScale(this, species, this.plan.preview.tall));
      this.tweens.add({ targets: this.preview, y: { from: this.plan.preview.y - 26 * this.plan.k, to: this.plan.preview.y }, duration: 320, ease: 'Bounce.easeOut' });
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
    this.startButton.setText('Moving in…');
    try {
      await State.adopt(this.selected, name);
    } catch (err) {
      this.confirming = false;
      this.startButton.setText('Move in');
      const message = err instanceof Error ? err.message : '';
      this.errorText.setText(
        /pet name is already taken/i.test(message)
          ? 'That name is taken. Try another.'
          : 'Couldn’t save your pet. Try again.',
      );
      return;
    }
    this.confirming = false;
    this.teardownDom();
    this.scene.start('Town');
  }

  private teardownDom() {
    this.setLift(0);
    this.nameInput?.remove();
  }
}

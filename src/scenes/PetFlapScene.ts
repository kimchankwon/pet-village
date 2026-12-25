import Phaser from 'phaser';
import { addMiniGameHeader, cardButton, panelScale, uiPx } from '../systems/miniGameHeader';
import { sceneUiScale } from '../systems/hudLayout';
import { layBackdrop, prepareArt } from '../sprites';
import { State } from '../systems/GameState';
import {
  PET_FLAP_DIFFICULTIES,
  PET_FLAP_PHYSICS,
  flap,
  newPetFlap,
  petX,
  stepPetFlap,
  type PetFlapDifficulty,
  type PetFlapState,
} from '../systems/petFlapRules';
import { GAME_MIN_ENERGY, PET_FLAP_ENERGY_COST, tooTiredMessage } from '../systems/gameEnergy';
import { petDrawScale, petTextureKey } from '../systems/pets';
import { Menu, toast } from '../systems/UI';
import { isUiBlocked } from '../systems/nav';
import { markAsUi } from '../systems/cameraZoom';
import { hapticFeedback } from '../embed/nativeBridge';
import { BODY_FONT, hue, TINT } from '../ui/theme';

const FONT = { fontFamily: BODY_FONT, fontStyle: 'bold', fontSize: '14px', color: TINT.ink };
const SESSION_BEST_KEY = 'petFlapSessionBest';
const STEP = 1 / 60;
/** Never simulate more than this per frame, so a stall can't fast-forward into a crash. */
const MAX_FRAME_SECONDS = 0.1;
const PILLAR = 0xdbe8fb;
const PILLAR_LIGHT = 0xf6faff;
const PILLAR_SHADE = 0xb7cbee;
const PILLAR_EDGE = 0x93aadb;

type Mode = 'pick' | 'ready' | 'playing' | 'over';

/**
 * Pet Flap: tap to flap your pet through the gaps between ice pillars.
 * The rules (physics, pillar layout, rewards) live in petFlapRules; this
 * scene only draws them and feeds in taps.
 */
export class PetFlapScene extends Phaser.Scene {
  private mode: Mode = 'pick';
  private difficulty: PetFlapDifficulty = 'easy';
  private menuOpen = false;
  private reopeningPicker = false;
  private ignoreClicksUntil = 0;
  private state!: PetFlapState;
  private carry = 0;
  private arenaTop = 0;
  private arenaW = 800;
  private arenaH = 600;
  private k = 1;

  private pet!: Phaser.GameObjects.Image;
  private pillars!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private modeText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private backBtn!: Phaser.GameObjects.Text;

  constructor() {
    super('PetFlap');
  }

  create() {
    prepareArt(this);
    this.mode = 'pick';
    this.menuOpen = false;
    this.ignoreClicksUntil = 0;
    this.carry = 0;

    const viewW = this.cameras.main.width;
    const viewH = this.cameras.main.height;
    const k = sceneUiScale(this.scale);
    this.k = k;

    const header = addMiniGameHeader(this, {
      title: 'PET FLAP',
      onBack: () => {
        this.ignoreClicksUntil = this.time.now + 150;
        this.requestLeave();
      },
      isBlocked: () => this.menuOpen,
    });
    this.backBtn = header.back;

    // The arena fills the screen under the header, so a tall phone flies in a
    // tall sky. petFlapRules.test.ts proves every arena from 420 to 1200 tall.
    const top = Math.round(header.bottom + 30 * k);
    this.arenaW = viewW;
    this.arenaH = Math.round(Phaser.Math.Clamp(viewH - top - 24 * k, 420, 1200));
    this.arenaTop = Math.max(top, viewH - this.arenaH - Math.round(24 * k));
    const groundTop = this.arenaTop + this.arenaH - PET_FLAP_PHYSICS.groundHeight;
    layBackdrop(this, 'sky', { floor: groundTop, horizon: groundTop - 6 });
    this.pillars = this.add.graphics().setDepth(5);

    this.pet = this.add
      .image(petX({ width: this.arenaW }), this.arenaTop + this.arenaH * 0.42, petTextureKey(State.data.petSpecies, 'idle1'))
      .setScale(petDrawScale(this, State.data.petSpecies))
      .setDepth(10);

    this.scoreText = this.add
      .text(k > 1 ? header.left : 20, k > 1 ? header.bottom + 6 * k : 48, '', { ...FONT, fontSize: uiPx(16, k), color: TINT.ink })
      .setScrollFactor(0)
      .setDepth(30);
    this.modeText = this.add
      .text(k > 1 ? header.right : viewW - 52, k > 1 ? header.back.y + header.back.height / 2 : 16, 'Pick a mode', {
        ...FONT,
        fontSize: uiPx(14, k),
        color: TINT.ink,
      })
      .setOrigin(1, k > 1 ? 0.5 : 0)
      .setScrollFactor(0)
      .setDepth(30);
    this.hintText = this.add
      .text(viewW / 2, this.arenaTop + this.arenaH * 0.62, header.touch ? 'Tap to flap!' : 'Space / ↑ / click to flap!', {
        ...FONT,
        fontSize: uiPx(18, k),
        color: TINT.ink,
        backgroundColor: `${TINT.paper}ee`,
        padding: { x: 10 * k, y: 6 * k },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(30)
      .setVisible(false);
    markAsUi(this, header.title, this.backBtn, this.scoreText, this.modeText, this.hintText);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y < header.bottom + 8 * k) return;
      this.tapFlap();
    });
    const keyboard = this.input.keyboard!;
    keyboard.on('keydown-SPACE', () => this.tapFlap());
    keyboard.on('keydown-UP', () => this.tapFlap());
    keyboard.on('keydown-W', () => this.tapFlap());

    this.time.addEvent({ delay: 60_000, loop: true, callback: () => State.tickDecay() });
    this.openDifficultyMenu();
  }

  private openDifficultyMenu() {
    this.mode = 'pick';
    this.menuOpen = true;
    this.reopeningPicker = false;
    const option = (difficulty: PetFlapDifficulty) => {
      const cfg = PET_FLAP_DIFFICULTIES[difficulty];
      const cost = PET_FLAP_ENERGY_COST[difficulty];
      const tired = !State.hasEnergy(cost);
      return {
        label: `${cfg.label} · ${cfg.pillars} pillars · ${cost} energy${tired ? ' — too tired!' : ''}`,
        disabled: tired,
        onSelect: () => this.beginRun(difficulty),
      };
    };
    const rested = State.hasEnergy(GAME_MIN_ENERGY.PetFlap);
    const name = State.data.petName || 'your pet';
    const menu = new Menu(this, 'Pet Flap', [option('easy'), option('normal'), option('hard')], {
      subtitle: rested
        ? `Flap ${name} through every gap · energy is spent per run`
        : `Too tired for even Easy — ${GAME_MIN_ENERGY.PetFlap} energy needed. Tuck ${name} into bed!`,
    });
    menu.onClose = () => {
      this.menuOpen = false;
      this.ignoreClicksUntil = this.time.now + 250;
      this.time.delayedCall(0, () => {
        if (this.mode === 'pick' && !this.reopeningPicker) this.leave();
      });
    };
  }

  private beginRun(difficulty: PetFlapDifficulty) {
    const cost = PET_FLAP_ENERGY_COST[difficulty];
    if (!State.hasEnergy(cost)) {
      this.menuOpen = false;
      this.reopeningPicker = true;
      this.time.delayedCall(0, () => this.openDifficultyMenu());
      return;
    }
    State.spendEnergy(cost);
    this.difficulty = difficulty;
    this.state = newPetFlap(difficulty, this.arenaW, this.arenaH, (Math.random() * 2 ** 32) >>> 0);
    this.mode = 'ready';
    this.menuOpen = false;
    this.carry = 0;
    this.hintText.setVisible(true);
    this.modeText.setText(PET_FLAP_DIFFICULTIES[difficulty].label);
    this.pet.setTexture(petTextureKey(State.data.petSpecies, 'idle1'));
    this.draw();
    toast(this, this.cameras.main.width / 2, this.arenaTop + 20 * this.k, `-${cost} energy · flap through ${PET_FLAP_DIFFICULTIES[difficulty].pillars} gaps!`, TINT.ink);
  }

  private tapFlap() {
    if (this.menuOpen || isUiBlocked() || this.time.now < this.ignoreClicksUntil) return;
    if (this.mode !== 'ready' && this.mode !== 'playing') return;
    if (this.mode === 'ready') {
      this.mode = 'playing';
      this.hintText.setVisible(false);
    }
    this.state = flap(this.state);
    this.pet.setTexture(petTextureKey(State.data.petSpecies, 'jump'));
    this.time.delayedCall(140, () => {
      if (this.mode === 'playing') this.pet.setTexture(petTextureKey(State.data.petSpecies, 'idle1'));
    });
  }

  private draw() {
    const s = this.state;
    const top = this.arenaTop;
    const g = this.pillars;
    const w = PET_FLAP_PHYSICS.pillarWidth;
    const groundTop = top + s.height - PET_FLAP_PHYSICS.groundHeight;
    g.clear();
    for (const p of s.pillars) {
      const gapTop = top + p.gapTop;
      const gapBottom = gapTop + p.gapHeight;
      for (const [y, tall] of [[-40, gapTop + 40], [gapBottom, groundTop - gapBottom + 14]] as const) {
        g.fillStyle(PILLAR).fillRoundedRect(p.x, y, w, tall, 16);
        g.fillStyle(PILLAR_LIGHT).fillRoundedRect(p.x + 7, y + 8, w * 0.2, tall - 16, 6);
        g.fillStyle(PILLAR_SHADE).fillRoundedRect(p.x + w * 0.76, y + 4, w * 0.24, tall - 8, 10);
        g.lineStyle(3, PILLAR_EDGE).strokeRoundedRect(p.x, y, w, tall, 16);
      }
      g.fillStyle(0xffffff).fillRoundedRect(p.x - 7, gapTop - 15, w + 14, 17, 8);
      g.fillStyle(0xffffff).fillRoundedRect(p.x - 7, gapBottom - 2, w + 14, 20, 9);
      g.lineStyle(2, PILLAR_SHADE);
      g.strokeRoundedRect(p.x - 7, gapTop - 15, w + 14, 17, 8);
      g.strokeRoundedRect(p.x - 7, gapBottom - 2, w + 14, 20, 9);
    }
    this.pet.setPosition(petX(s), top + s.y);
    this.pet.setAngle(s.started ? Phaser.Math.Clamp(s.vy / 14, -25, 60) : 0);
    const target = PET_FLAP_DIFFICULTIES[s.difficulty].pillars;
    const best = Number(this.registry.get(SESSION_BEST_KEY) ?? 0);
    this.scoreText.setText(`Pillars: ${s.passed}/${target} · Best: ${best}`);
  }

  update(_time: number, deltaMs: number) {
    if (this.mode === 'ready') {
      // Hover gently until the first flap.
      this.pet.y = this.arenaTop + this.state.y + Math.sin(this.time.now / 220) * 6;
      return;
    }
    if (this.mode !== 'playing' || this.menuOpen || isUiBlocked()) return;
    this.carry += Math.min(MAX_FRAME_SECONDS, deltaMs / 1000);
    const before = this.state.passed;
    while (this.carry >= STEP && !this.state.over) {
      this.state = stepPetFlap(this.state, STEP);
      this.carry -= STEP;
    }
    if (this.state.passed > before) {
      const best = Number(this.registry.get(SESSION_BEST_KEY) ?? 0);
      if (this.state.passed > best) this.registry.set(SESSION_BEST_KEY, this.state.passed);
    }
    this.draw();
    if (this.state.over) this.finish();
  }

  private finish() {
    this.mode = 'over';
    const s = this.state;
    const reward = State.rewardPetFlap(this.difficulty, s.won, s.passed);
    const target = PET_FLAP_DIFFICULTIES[this.difficulty].pillars;
    if (s.won) {
      this.pet.setTexture(petTextureKey(State.data.petSpecies, 'happy')).setAngle(0);
      hapticFeedback('success');
      this.showEndPanel(
        `${PET_FLAP_DIFFICULTIES[this.difficulty].label} cleared!`,
        `All ${target} pillars!\n+${reward.coins} coins · +${reward.happiness} happiness`,
        TINT.deep,
        'Play again',
      );
    } else {
      this.pet.setTexture(petTextureKey(State.data.petSpecies, 'sad'));
      hapticFeedback('warning');
      this.cameras.main.shake(160, 0.006);
      const banked = reward.coins > 0 ? `\n+${reward.coins} coin${reward.coins === 1 ? '' : 's'} for the effort` : '';
      this.showEndPanel('Bonk!', `${s.passed}/${target} pillars.${banked}`, TINT.alert, 'Try again');
    }
  }

  private showEndPanel(title: string, summary: string, color: string, retryLabel: string) {
    this.backBtn.setVisible(false);
    const cx = this.cameras.main.width / 2;
    const cy = this.cameras.main.height / 2;
    const s = panelScale(this.k, 470, this.cameras.main.width);
    const panel = this.add
      .rectangle(cx, cy, 470 * s, 226 * s, hue(TINT.paper), 0.98)
      .setRounded(26)
      .setStrokeStyle(4, hue(TINT.rose))
      .setScrollFactor(0)
      .setDepth(1600)
      .setInteractive();
    const heading = this.add
      .text(cx, cy - 66 * s, title, { ...FONT, fontSize: uiPx(22, s), color })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    const detail = this.add
      .text(cx, cy - 16 * s, summary, { ...FONT, fontSize: uiPx(16, s), color: TINT.ink, align: 'center' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    const retry = this.add
      .text(cx - 118 * s, cy + 62 * s, retryLabel, { ...FONT, fontSize: uiPx(18, s), color: TINT.leaf, padding: { x: 8 * s, y: 8 * s } })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    cardButton(retry, this.k, 'go');
    retry.on('pointerdown', () => {
      if (!State.hasEnergy(GAME_MIN_ENERGY.PetFlap)) {
        toast(this, cx, cy - 130 * s, tooTiredMessage(State.data.petName, GAME_MIN_ENERGY.PetFlap), TINT.deep);
        return;
      }
      this.scene.restart();
    });
    const leave = this.add
      .text(cx + 128 * s, cy + 62 * s, 'Back outside', { ...FONT, fontSize: uiPx(18, s), color: TINT.deep, padding: { x: 8 * s, y: 8 * s } })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    cardButton(leave, this.k, 'leave');
    leave.on('pointerdown', () => this.leave());
    markAsUi(this, panel, heading, detail, retry, leave);
  }

  private leave() {
    this.scene.start('WestPark', { spawn: 'pet-flap' });
  }

  private requestLeave() {
    if (this.mode !== 'playing' && this.mode !== 'ready') {
      this.leave();
      return;
    }
    this.menuOpen = true;
    const menu = new Menu(
      this,
      'Leave Pet Flap?',
      [
        { label: 'Keep flapping', onSelect: () => {} },
        { label: 'Back outside', onSelect: () => this.leave() },
      ],
      'This run will end',
    );
    menu.onClose = () => {
      this.menuOpen = false;
      this.ignoreClicksUntil = this.time.now + 250;
    };
  }
}

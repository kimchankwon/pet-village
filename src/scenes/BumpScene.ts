import Phaser from 'phaser';
import { addMiniGameHeader, makeTappable, panelPx, panelScale, uiPx } from '../systems/miniGameHeader';
import { generateTextures } from '../sprites/pixelart';
import { State, type BumpDifficulty } from '../systems/GameState';
import { BUMP_ENERGY_COST, GAME_MIN_ENERGY, tooTiredMessage } from '../systems/gameEnergy';
import { Menu, toast } from '../systems/UI';
import { isUiBlocked } from '../systems/nav';
import { bindGameActivity } from '../systems/multiplayerGameActivity';
import { attachCameraZoom, markAsUi, type CameraZoom } from '../systems/cameraZoom';
import { petAnimKey, petDrawScale, petTextureKey } from '../systems/pets';
import { MINITEEN, miniteenDrawScale, miniteenTexPrefix } from '../systems/miniteen';

const FONT = { fontFamily: 'monospace', fontSize: '14px', color: '#ffffff' };

/** Top surface of the platform — both fighters stand here. */
const PLATFORM_Y = 420;
/** Platform half-width; the topple point is just past each end. */
const PLATFORM_HALF = 250;
/** Where the loser lands after falling off. */
const FALL_FLOOR_Y = PLATFORM_Y + 120;
/** Contact-point travel at |tug| = 1 (win/lose). */
const TUG_TRAVEL = 165;
/** Fighters stand this far either side of the contact point. */
const CHAR_GAP = 38;

/** Tug marker travel on the bar (px from centre). */
const BAR_TRAVEL = 160;
/**
 * The tug bar sits below the bunting and above the VS line. The end faces are
 * ~30px tall and centred on this, so it needs clear air on both sides: bunting
 * ends at y=74, the VS line starts at y=116.
 */
const TUG_BAR_Y = 96;
/**
 * Where the bout-start energy toast starts. What matters is the top of its
 * travel, not this y: `toast()` tweens 40px upward over its life, so a start
 * point only ~12px below the VS line still ends up crossing it. Measured swept
 * bounds from here are 180–237, clear of the VS line (116–132) and the
 * Get ready / PUSH cue (137–163).
 */
const ENERGY_TOAST_Y = 228;

/** How hard each tap shoves; sustained mashing adds up to this much again. */
const TAP_IMPULSE_BASE = 0.045;
const TAP_IMPULSE_MASH_BONUS = 0.02;
/** A full-meter tap's total shove — difficulty pressure is derived from it. */
const TAP_IMPULSE_FULL = TAP_IMPULSE_BASE + TAP_IMPULSE_MASH_BONUS;
/** Mash intensity: gain per tap, drain per second (peaks at ~4+ taps/sec). */
const MASH_GAIN = 0.3;
const MASH_DRAIN_PER_S = 0.9;

/** Pressing during the stare-down shoves YOU back this much. */
const FALSE_START_PENALTY = 0.08;

/**
 * Difficulty is a taps-per-second bar: pressure sits one tap/sec under the
 * target rate, so mashing at `taps` wins steadily, one below stalls, and
 * slower loses. Surges swing pressure ±30% around that.
 */
const DIFFICULTY: Record<BumpDifficulty, { label: string; taps: number; pressure: number }> = {
  easy: { label: 'Easy', taps: 4, pressure: TAP_IMPULSE_FULL * 3 },
  medium: { label: 'Medium', taps: 6, pressure: TAP_IMPULSE_FULL * 5 },
  hard: { label: 'Hard', taps: 8, pressure: TAP_IMPULSE_FULL * 7 },
};

/** NPC texture prefixes eligible to be the opponent. */
const NPC_PREFIXES = ['bong', 'cinna', ...MINITEEN.map((d) => miniteenTexPrefix(d.id))];

function npcDisplayName(prefix: string): string {
  if (prefix === 'bong') return 'Bongbongee';
  if (prefix === 'cinna') return 'Cinnamoroll';
  const def = MINITEEN.find((d) => miniteenTexPrefix(d.id) === prefix);
  return def?.name ?? 'A villager';
}

type Mode = 'pick' | 'ready' | 'wait' | 'push' | 'won' | 'lost' | 'done';

/**
 * Bump — sumo push-out. Pick a difficulty, square up against a random
 * villager, hold your nerve through the stare-down, then MASH tap / click /
 * Space to shove. Mashing faster boosts each shove — that is felt in how hard
 * you push rather than shown as a meter — and the bar across the top shows
 * who's winning. Push the marker all the way right to topple the opponent
 * off the platform — get pushed to the left end and your pet falls instead.
 */
export class BumpScene extends Phaser.Scene {
  private mode: Mode = 'pick';
  private difficulty: BumpDifficulty = 'easy';
  private backBtn!: Phaser.GameObjects.Text;
  private cameraZoom!: CameraZoom;
  private menuOpen = false;
  /** A pick we couldn't afford is reopening the picker — not a dismissal. */
  private reopeningPicker = false;
  private ignoreClicksUntil = 0;
  private keySpace!: Phaser.Input.Keyboard.Key;

  private petSprite!: Phaser.GameObjects.Sprite;
  private oppSprite!: Phaser.GameObjects.Sprite;
  private oppPrefix = 'bong';
  private oppName = '';
  private vsText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private diffText!: Phaser.GameObjects.Text;

  /** −1 (pet falls) … +1 (opponent falls). */
  private tug = 0;
  /** 0..1 recent mash intensity; boosts shove strength, drains fast. Not drawn. */
  private mash = 0;
  private surgePhase = 0;
  private nextDustAt = 0;

  private tugMarker!: Phaser.GameObjects.Rectangle;
  private tugFillRight!: Phaser.GameObjects.Rectangle;
  private tugFillLeft!: Phaser.GameObjects.Rectangle;
  private spectators: { sprite: Phaser.GameObjects.Sprite; prefix: string; baseY: number }[] = [];
  /** UI scale (1 on desktop) and touch wording; see addMiniGameHeader. */
  private k = 1;
  private touch = false;
  /** Bout-start energy toast y — TUG_BAR stack moves down under the phone header. */
  private energyToastY = ENERGY_TOAST_Y;

  constructor() {
    super('Bump');
  }

  create() {
    bindGameActivity(this, 'Bump');
    generateTextures(this);
    this.mode = 'pick';
    this.menuOpen = false;
    this.ignoreClicksUntil = 0;
    this.tug = 0;
    this.mash = 0;
    this.surgePhase = Math.random() * Math.PI * 2;

    const cx = this.cameras.main.width / 2;
    const viewW = this.cameras.main.width;
    const viewH = this.cameras.main.height;
    this.cameras.main.setBackgroundColor('#1a2838');

    // Winter arena hall: cool walls, snow floor band, icy platform.
    this.add.rectangle(cx, 90, viewW, 180, 0x3a5068);
    this.add.rectangle(cx, 280, viewW, 220, 0x2e4258);
    this.add.rectangle(cx, viewH - 60, viewW, 140, 0xd8e6f2);
    for (let i = 0; i < 8; i++) {
      this.add.rectangle(50 + i * 100, 70, 40, 8, i % 2 === 0 ? 0xff7fab : 0xffe066);
    }

    // The platform — fall off either end and the bout is over.
    this.add.rectangle(cx, FALL_FLOOR_Y + 12, viewW, 6, 0x0e1a28).setDepth(1);
    this.add.rectangle(cx - PLATFORM_HALF + 30, PLATFORM_Y + 70, 26, 90, 0x5d4037).setDepth(2);
    this.add.rectangle(cx + PLATFORM_HALF - 30, PLATFORM_Y + 70, 26, 90, 0x5d4037).setDepth(2);
    this.add
      .rectangle(cx, PLATFORM_Y + 14, PLATFORM_HALF * 2, 28, 0xb8d4ea)
      .setStrokeStyle(3, 0x5d7a90)
      .setDepth(3);
    this.add.rectangle(cx, PLATFORM_Y + 3, PLATFORM_HALF * 2 - 8, 6, 0xd0e4f4).setDepth(3);
    // Centre ring mark.
    this.add.rectangle(cx, PLATFORM_Y + 14, 8, 28, 0x9fc4df).setDepth(3);

    this.petSprite = this.add
      .sprite(cx - CHAR_GAP, PLATFORM_Y, petTextureKey(State.data.petSpecies, 'idle1'))
      .setOrigin(0.5, 1)
      .setScale(petDrawScale(this, State.data.petSpecies))
      .setDepth(10);
    this.petSprite.play(petAnimKey(State.data.petSpecies, 'bounce'));

    this.spawnOpponent();
    this.spawnSpectators();

    const header = addMiniGameHeader(this, {
      title: 'BUMP!',
      onBack: () => {
        this.ignoreClicksUntil = this.time.now + 150;
        this.requestLeave();
      },
      isBlocked: () => this.menuOpen,
    });
    const { k, touch } = header;
    this.k = k;
    this.touch = touch;

    // Desktop keeps the authored stack (difficulty y=44, bar 96, VS 124, cue
    // 150). Phones scale it and stack it below the bigger header instead.
    this.diffText = this.add
      .text(20 * k, k > 1 ? header.bottom + 6 * k : 44, '', { ...FONT, fontSize: uiPx(14, k), color: '#a8e6cf' })
      .setScrollFactor(0);
    const barY = k > 1 ? this.diffText.y + this.diffText.height + 22 * k : TUG_BAR_Y;
    this.vsText = this.add
      .text(cx, barY + 28 * k, '', { ...FONT, fontSize: uiPx(16, k), color: '#ffb3d1' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(30);
    this.feedbackText = this.add
      .text(cx, barY + 54 * k, '', { ...FONT, fontSize: uiPx(26, k), color: '#ffe066' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(30);
    if (k > 1) this.energyToastY = this.feedbackText.y + 64 * k;
    this.hintText = this.add
      .text(
        cx,
        viewH - 20 * k,
        touch ? 'Wait for “PUSH!” — then tap fast!' : 'Wait for “PUSH!” — then mash tap / click / Space!',
        {
          ...FONT,
          fontSize: uiPx(12, k),
          color: '#1a1a2e',
        },
      )
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.buildTugBar(cx, barY);

    this.keySpace = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.time.addEvent({
      delay: 60_000,
      loop: true,
      callback: () => {
        State.tickDecay();
      },
    });

    const title = header.title;
    this.backBtn = header.back;
    markAsUi(this, title, this.diffText, this.vsText, this.feedbackText, this.hintText, this.backBtn);

    this.cameraZoom = attachCameraZoom(this, {
      kind: 'game',
      isBlocked: () => this.menuOpen || isUiBlocked(),
      onPinchStart: () => {
        this.ignoreClicksUntil = this.time.now + 200;
      },
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.menuOpen || this.time.now < this.ignoreClicksUntil || isUiBlocked()) return;
      if (p.button !== 0) return;
      if (this.cameraZoom.ownsPointer(p) || this.cameraZoom.isPinching()) return;
      this.handlePress();
    });

    this.layoutFighters();
    this.openDifficultyMenu();
  }

  /** Random villager opponent (any with loaded textures). */
  private spawnOpponent() {
    const available = NPC_PREFIXES.filter(
      (prefix) => this.textures.exists(`${prefix}-idle`) && this.textures.exists(`${prefix}-sad`),
    );
    this.oppPrefix = available.length
      ? available[Phaser.Math.Between(0, available.length - 1)]!
      : 'bong';
    this.oppName = npcDisplayName(this.oppPrefix);
    const cx = this.cameras.main.width / 2;
    const oppScale = miniteenDrawScale(this, this.oppPrefix);
    this.oppSprite = this.add
      .sprite(cx + CHAR_GAP, PLATFORM_Y, `${this.oppPrefix}-idle`)
      .setOrigin(0.5, 1)
      .setScale(oppScale)
      .setFlipX(true)
      .setDepth(9);
    const bounce = `${this.oppPrefix}-bounce`;
    if (this.anims.exists(bounce)) this.oppSprite.play(bounce);
  }

  /** Crowd along both ends of the platform — hops on big shoves / outcome. */
  private spawnSpectators() {
    this.spectators = [];
    const cx = this.cameras.main.width / 2;
    const available = NPC_PREFIXES.filter(
      (prefix) =>
        prefix !== this.oppPrefix &&
        this.textures.exists(`${prefix}-idle`) &&
        this.textures.exists(`${prefix}-happy`),
    );
    if (available.length === 0) return;
    Phaser.Utils.Array.Shuffle(available);
    const slots: { x: number; y: number; flip: boolean }[] = [
      { x: cx - PLATFORM_HALF - 52, y: PLATFORM_Y + 8, flip: false },
      { x: cx + PLATFORM_HALF + 52, y: PLATFORM_Y + 8, flip: true },
      { x: cx - PLATFORM_HALF - 98, y: PLATFORM_Y - 18, flip: false },
      { x: cx + PLATFORM_HALF + 98, y: PLATFORM_Y - 16, flip: true },
      { x: cx - PLATFORM_HALF - 28, y: PLATFORM_Y - 36, flip: false },
      { x: cx + PLATFORM_HALF + 28, y: PLATFORM_Y - 34, flip: true },
    ];
    const count = Math.min(slots.length, available.length, Phaser.Math.Between(4, 6));
    for (let i = 0; i < count; i++) {
      const prefix = available[i]!;
      const slot = slots[i]!;
      const scale = miniteenDrawScale(this, prefix);
      const sprite = this.add
        .sprite(slot.x, slot.y, `${prefix}-idle`)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setFlipX(slot.flip)
        .setDepth(4);
      const bounce = `${prefix}-bounce`;
      if (this.anims.exists(bounce)) sprite.play(bounce);
      this.spectators.push({ sprite, prefix, baseY: slot.y });
    }
  }

  private spectatorsCheer(big = false) {
    for (const s of this.spectators) {
      const happy = `${s.prefix}-happy`;
      if (this.textures.exists(happy)) {
        s.sprite.stop();
        s.sprite.setTexture(happy);
      }
      this.tweens.add({
        targets: s.sprite,
        y: s.baseY - Phaser.Math.Between(big ? 14 : 8, big ? 22 : 14),
        duration: Phaser.Math.Between(160, 240),
        yoyo: true,
        repeat: big ? Phaser.Math.Between(2, 3) : 1,
        ease: 'Sine.easeOut',
        onComplete: () => {
          s.sprite.setY(s.baseY);
          const bounce = `${s.prefix}-bounce`;
          if (this.anims.exists(bounce)) s.sprite.play(bounce);
          else if (this.textures.exists(`${s.prefix}-idle`)) s.sprite.setTexture(`${s.prefix}-idle`);
        },
      });
    }
  }

  private spectatorsBoo() {
    for (const s of this.spectators) {
      const sad = `${s.prefix}-sad`;
      if (this.textures.exists(sad)) {
        s.sprite.stop();
        s.sprite.setTexture(sad);
      }
      this.tweens.add({
        targets: s.sprite,
        angle: Phaser.Math.Between(-8, 8),
        duration: 280,
        yoyo: true,
        onComplete: () => {
          s.sprite.setAngle(0);
          const bounce = `${s.prefix}-bounce`;
          if (this.anims.exists(bounce)) s.sprite.play(bounce);
          else if (this.textures.exists(`${s.prefix}-idle`)) s.sprite.setTexture(`${s.prefix}-idle`);
        },
      });
    }
  }

  /** Tug-of-war bar across the top — marker all the way right = opponent topples. */
  private buildTugBar(cx: number, y: number) {
    // Phones grow the bar's height and faces by k; its travel stays the same.
    const k = this.k;
    const track = this.add
      .rectangle(cx, y, BAR_TRAVEL * 2 + 20, 20 * k, 0x1a1a2e, 0.92)
      .setStrokeStyle(2 * k, 0xffb3d1)
      .setScrollFactor(0)
      .setDepth(40);
    this.tugFillRight = this.add
      .rectangle(cx, y, 0, 12 * k, 0x56c596)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(41);
    // Shapes don't recompute origin offsets when width changes — keep
    // origin 0 and slide x left instead (see layoutFighters).
    this.tugFillLeft = this.add
      .rectangle(cx, y, 0, 12 * k, 0xff6b6b)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(41);
    const centre = this.add
      .rectangle(cx, y, 3, 20 * k, 0xc8c8dc)
      .setScrollFactor(0)
      .setDepth(42);
    this.tugMarker = this.add
      .rectangle(cx, y, 10 * k, 28 * k, 0xffe066)
      .setStrokeStyle(2 * k, 0x1a1a2e)
      .setScrollFactor(0)
      .setDepth(43);
    // Faces at each end: their side (left) vs yours (right).
    const oppFace = this.add
      .image(cx - BAR_TRAVEL - 10 - 24 * k, y, `${this.oppPrefix}-idle`)
      .setScrollFactor(0)
      .setDepth(42);
    oppFace.setScale(Math.min(1.4 * k, (30 * k) / Math.max(oppFace.width, oppFace.height)));
    const petFace = this.add
      .image(cx + BAR_TRAVEL + 10 + 24 * k, y, petTextureKey(State.data.petSpecies, 'idle1'))
      .setScrollFactor(0)
      .setDepth(42);
    petFace.setScale(Math.min(1.4 * k, (30 * k) / Math.max(petFace.width, petFace.height)));
    markAsUi(this, track, this.tugFillRight, this.tugFillLeft, centre, this.tugMarker, oppFace, petFace);
  }

  private openDifficultyMenu() {
    this.menuOpen = true;
    this.reopeningPicker = false;
    const option = (d: BumpDifficulty) => {
      const cost = BUMP_ENERGY_COST[d];
      const tired = !State.hasEnergy(cost);
      return {
        label: `${DIFFICULTY[d].label} · ${cost} energy${tired ? ' — too tired!' : ''}`,
        disabled: tired,
        onSelect: () => this.startBout(d),
      };
    };
    const menu = new Menu(
      this,
      'Bump!',
      [option('easy'), option('medium'), option('hard')],
      {
        subtitle: State.hasEnergy(GAME_MIN_ENERGY.Bump)
          ? `Push ${this.oppName} off the platform — harder foes push back harder!`
          : `Too tired for even Easy — ${GAME_MIN_ENERGY.Bump} energy needed. Tuck ${State.data.petName || 'your pet'} into bed!`,
        face: `${this.oppPrefix}-idle`,
      },
    );
    menu.onClose = () => {
      this.menuOpen = false;
      this.ignoreClicksUntil = this.time.now + 250;
      // Menu fires onClose BEFORE onSelect — wait a tick so a pick can land;
      // only leave if the picker really was dismissed without choosing. A pick
      // that turned out unaffordable reopens the picker, so it isn't a dismissal.
      this.time.delayedCall(0, () => {
        if (this.mode === 'pick' && !this.reopeningPicker) {
          this.scene.start('WestPark', { spawn: 'bump' });
        }
      });
    };
  }

  private startBout(d: BumpDifficulty) {
    const cost = BUMP_ENERGY_COST[d];
    if (!State.hasEnergy(cost)) {
      // The row was affordable when the picker was drawn; idle decay ate the
      // difference. Show it again rather than letting onClose walk us outside.
      this.menuOpen = false;
      this.reopeningPicker = true;
      this.time.delayedCall(0, () => this.openDifficultyMenu());
      return;
    }
    this.difficulty = d;
    // Pay the bout's energy up front — walking away doesn't refund it.
    State.spendEnergy(cost);
    this.mode = 'ready';
    this.diffText.setText(`Difficulty: ${DIFFICULTY[d].label} · ${cost} energy`);
    this.vsText.setText(`${State.data.petName || 'Your pet'}  VS  ${this.oppName}`);
    this.flashFeedback('Get ready…', '#c8c8dc', 0);
    // Below the VS line (y=124) and the feedback cue (y=150) so the bout-start
    // toast doesn't sit on the new top-of-screen tug UI.
    toast(this, this.cameras.main.width / 2, this.energyToastY, `-${cost} energy`, '#ffe066');

    this.time.delayedCall(900, () => {
      if (this.mode !== 'ready') return;
      this.mode = 'wait';
      // Drop any press held through the ready beat.
      Phaser.Input.Keyboard.JustDown(this.keySpace);
      this.flashFeedback('Wait for it…', '#c8c8dc', 0);
      this.armPushSignal();
    });
  }

  /** Random stare-down, then the PUSH! signal. */
  private armPushSignal() {
    this.time.delayedCall(Phaser.Math.Between(1100, 2600), () => {
      if (this.mode !== 'wait') return;
      this.mode = 'push';
      this.mash = 0;
      this.feedbackText.setText('PUSH!!').setColor('#ffe066').setAlpha(1).setScale(1.6);
      this.tweens.add({ targets: this.feedbackText, scale: 1, duration: 260, ease: 'Back.easeOut' });
      this.tweens.add({ targets: this.feedbackText, alpha: 0.35, duration: 380, delay: 900, yoyo: true, repeat: -1 });
      this.hintText.setText(this.touch ? 'MASH tap — shove them off!' : 'MASH tap / click / Space — shove them off!');
      this.spectatorsCheer(false);
    });
  }

  /** Tap / click / Space — shove during push; jumping the gun costs ground. */
  private handlePress() {
    if (this.mode === 'push') {
      this.mash = Math.min(1, this.mash + MASH_GAIN);
      this.tug = Math.min(1.05, this.tug + TAP_IMPULSE_BASE + TAP_IMPULSE_MASH_BONUS * this.mash);
      // A little lunge sells the shove.
      const base = petDrawScale(this, State.data.petSpecies);
      this.petSprite.setScale(base * 1.05, base * 0.98);
      this.tweens.add({ targets: this.petSprite, scaleX: base, scaleY: base, duration: 120 });
      return;
    }
    if (this.mode === 'wait') {
      this.tug = Math.max(-0.6, this.tug - FALSE_START_PENALTY);
      this.flashFeedback('Too soon! Hold…', '#ffb3d1');
      const happy = `${this.oppPrefix}-happy`;
      if (this.textures.exists(happy)) {
        this.oppSprite.setTexture(happy);
        this.time.delayedCall(500, () => {
          if (this.mode === 'wait' && this.anims.exists(`${this.oppPrefix}-bounce`)) {
            this.oppSprite.play(`${this.oppPrefix}-bounce`);
          }
        });
      }
    }
  }

  private flashFeedback(msg: string, color: string, fadeDelay = 900) {
    this.tweens.killTweensOf(this.feedbackText);
    this.feedbackText.setText(msg).setColor(color).setAlpha(1).setScale(1);
    if (fadeDelay > 0) {
      this.tweens.add({ targets: this.feedbackText, alpha: 0, duration: 500, delay: fadeDelay });
    }
  }

  /** Place fighters + bar widgets for the current tug value. */
  private layoutFighters() {
    const cx = this.cameras.main.width / 2;
    const contactX = cx + this.tug * TUG_TRAVEL;
    this.petSprite.x = contactX - CHAR_GAP;
    this.oppSprite.x = contactX + CHAR_GAP;

    this.tugMarker.x = cx + this.tug * BAR_TRAVEL;
    this.tugFillRight.width = Math.max(0, this.tug) * BAR_TRAVEL;
    this.tugFillLeft.width = Math.max(0, -this.tug) * BAR_TRAVEL;
    this.tugFillLeft.x = cx - this.tugFillLeft.width;
  }

  /** Dust kicked up at the contact point while both are digging in. */
  private puffDust(contactX: number) {
    if (!this.textures.exists('smoke') || this.time.now < this.nextDustAt) return;
    this.nextDustAt = this.time.now + 220;
    const s = this.add
      .image(contactX + Phaser.Math.Between(-8, 8), PLATFORM_Y - 4, 'smoke')
      .setScale(0.5)
      .setAlpha(0.5)
      .setDepth(12);
    this.tweens.add({
      targets: s,
      y: PLATFORM_Y - Phaser.Math.Between(18, 34),
      x: s.x + Phaser.Math.Between(-14, 14),
      alpha: 0,
      scale: 1,
      duration: 500,
      onComplete: () => s.destroy(),
    });
  }

  private win() {
    this.mode = 'won';
    this.tweens.killTweensOf(this.feedbackText);
    this.feedbackText.setAlpha(0);
    this.backBtn.setVisible(false);
    const reward = State.rewardBumpWin(this.difficulty);

    const cx = this.cameras.main.width / 2;
    // Opponent topples off the right end of the platform.
    this.oppSprite.stop();
    if (this.textures.exists(`${this.oppPrefix}-sad`)) this.oppSprite.setTexture(`${this.oppPrefix}-sad`);
    this.tweens.add({
      targets: this.oppSprite,
      x: cx + PLATFORM_HALF + 46,
      angle: 100,
      duration: 420,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.oppSprite,
          y: FALL_FLOOR_Y + 26,
          alpha: 0.35,
          duration: 380,
          ease: 'Quad.easeIn',
        });
      },
    });

    this.petSprite.setAngle(0).stop();
    this.petSprite.setTexture(petTextureKey(State.data.petSpecies, 'happy'));
    this.tweens.add({
      targets: this.petSprite,
      y: PLATFORM_Y - 26,
      duration: 200,
      yoyo: true,
      repeat: 2,
      ease: 'Quad.easeOut',
    });
    toast(this, cx, 180, `+${reward.coins} coins!`, '#a8e6cf');
    this.spectatorsCheer(true);
    this.time.delayedCall(1100, () => this.showResultPanel(true, reward));
  }

  private lose() {
    this.mode = 'lost';
    this.tweens.killTweensOf(this.feedbackText);
    this.feedbackText.setAlpha(0);
    this.backBtn.setVisible(false);
    State.settleBumpLoss();

    const cx = this.cameras.main.width / 2;
    // Your pet topples off the left end.
    this.petSprite.stop();
    this.petSprite.setTexture(petTextureKey(State.data.petSpecies, 'sad'));
    this.tweens.add({
      targets: this.petSprite,
      x: cx - PLATFORM_HALF - 46,
      angle: -100,
      duration: 420,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.petSprite,
          y: FALL_FLOOR_Y + 26,
          duration: 380,
          ease: 'Quad.easeIn',
        });
      },
    });

    this.oppSprite.setAngle(0);
    const happy = `${this.oppPrefix}-happy`;
    if (this.textures.exists(happy)) {
      this.oppSprite.stop();
      this.oppSprite.setTexture(happy);
    }
    this.tweens.add({
      targets: this.oppSprite,
      y: PLATFORM_Y - 20,
      duration: 200,
      yoyo: true,
      repeat: 2,
      ease: 'Quad.easeOut',
    });
    this.spectatorsBoo();
    this.time.delayedCall(1100, () => this.showResultPanel(false, { coins: 0, happiness: 0 }));
  }

  private showResultPanel(won: boolean, reward: { coins: number; happiness: number }) {
    this.mode = 'done';
    const cx = this.cameras.main.width / 2;
    const cy = this.cameras.main.height / 2;
    // Phones scale the card by s (k capped to the screen width); 1 on desktop.
    const s = panelScale(this.k, 470, this.cameras.main.width);

    const panel = this.add
      .rectangle(cx, cy, 470 * s, 250 * s, 0x2a2440, 0.97)
      .setStrokeStyle(3, 0xffb3d1)
      .setScrollFactor(0)
      .setDepth(1600)
      .setInteractive();
    const title = this.add
      .text(cx, cy - 78 * s, won ? `${this.oppName} toppled!` : `${State.data.petName || 'Your pet'} fell!`, {
        ...FONT,
        fontSize: uiPx(22, s),
        color: won ? '#ffe066' : '#ff6b6b',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);

    const face = this.add
      .image(cx, cy - 36 * s, petTextureKey(State.data.petSpecies, won ? 'happy' : 'sad'))
      .setScrollFactor(0)
      .setDepth(1601);
    face.setScale(Math.min(3 * s, (52 * s) / Math.max(face.width, face.height)));

    const line = won
      ? `${DIFFICULTY[this.difficulty].label} win · +${reward.coins} coins · +${reward.happiness} happy`
      : `So close — try Easy for a gentler shove!`;
    const rewardText = this.add
      .text(cx, cy + 8 * s, line, { ...FONT, fontSize: panelPx(15, s, this.k) })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);

    const again = this.add
      .text(cx - 120 * s, cy + 84 * s, won ? '[ Bump again ]' : '[ Rematch ]', {
        ...FONT,
        fontSize: uiPx(18, s),
        color: '#a8e6cf',
        padding: { x: 10 * s, y: 8 * s },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    makeTappable(again, this.k);
    again.on('pointerdown', () => {
      if (!State.hasEnergy(GAME_MIN_ENERGY.Bump)) {
        toast(this, cx, cy - 130 * s, tooTiredMessage(State.data.petName, GAME_MIN_ENERGY.Bump), '#ffb3d1');
        return;
      }
      this.scene.restart();
    });
    const leave = this.add
      .text(cx + 130 * s, cy + 84 * s, '[ Back outside ]', {
        ...FONT,
        fontSize: uiPx(18, s),
        color: '#ffb3d1',
        padding: { x: 10 * s, y: 8 * s },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    makeTappable(leave, this.k);
    leave.on('pointerdown', () => this.scene.start('WestPark', { spawn: 'bump' }));
    markAsUi(this, panel, title, face, rewardText, again, leave);
  }

  private requestLeave() {
    if (this.mode !== 'wait' && this.mode !== 'push' && this.mode !== 'ready') {
      this.scene.start('WestPark', { spawn: 'bump' });
      return;
    }
    this.menuOpen = true;
    const menu = new Menu(
      this,
      'Leave Bump?',
      [
        { label: 'Keep pushing', onSelect: () => undefined },
        {
          label: 'Back outside',
          onSelect: () => this.scene.start('WestPark', { spawn: 'bump' }),
        },
      ],
      'Walking away forfeits the bout',
    );
    menu.onClose = () => {
      this.menuOpen = false;
      this.ignoreClicksUntil = this.time.now + 250;
    };
  }

  update(_time: number, deltaMs: number) {
    if (isUiBlocked() || this.menuOpen) return;

    if (this.mode === 'won' || this.mode === 'lost' || this.mode === 'done') return;

    if (Phaser.Input.Keyboard.JustDown(this.keySpace)) {
      this.handlePress();
    }

    if (this.mode !== 'push') {
      this.layoutFighters();
      return;
    }

    const dt = deltaMs / 1000;
    this.mash = Math.max(0, this.mash - MASH_DRAIN_PER_S * dt);

    // Opponent pressure with a slow surge cycle — hard mode surges can
    // out-shove a steady mash, so bank ground while the surge is low.
    const surge = 0.7 + 0.6 * (0.5 + 0.5 * Math.sin(this.time.now / 800 + this.surgePhase));
    this.tug -= DIFFICULTY[this.difficulty].pressure * surge * dt;
    this.tug = Phaser.Math.Clamp(this.tug, -1.05, 1.05);

    // Struggle: both lean into the contact point, shaking with effort.
    const wobble = Math.sin(this.time.now / 45) * (2 + this.mash * 4);
    this.petSprite.setAngle(9 + wobble);
    this.oppSprite.setAngle(-(9 + wobble * surge));
    this.layoutFighters();
    const cx = this.cameras.main.width / 2;
    this.puffDust(cx + this.tug * TUG_TRAVEL);

    if (this.tug >= 1) {
      this.win();
    } else if (this.tug <= -1) {
      this.lose();
    }
  }
}

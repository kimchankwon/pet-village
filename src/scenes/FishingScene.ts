import Phaser from 'phaser';
import { addMiniGameHeader, cardButton, panelPx, panelScale, uiPx } from '../systems/miniGameHeader';
import { sceneUiScale } from '../systems/hudLayout';
import { layBackdrop, prepareArt } from '../sprites';
import { ITEMS, State } from '../systems/GameState';
import { FISHING_ENERGY_PER_CAST, tooTiredMessage } from '../systems/gameEnergy';
import { Menu, toast } from '../systems/UI';
import { isUiBlocked } from '../systems/nav';
import { bindGameActivity } from '../systems/multiplayerGameActivity';
import { attachCameraZoom, markAsUi, type CameraZoom } from '../systems/cameraZoom';
import { petAnimKey, petDrawScale, petTextureKey } from '../systems/pets';
import {
  FISHING_BAIT_ID,
  FISH_TIERS,
  fishingBaitCount,
  fishingBiteWindowMs,
  fishingFightStrength,
  hasFishingBait,
  rollFishSize,
  rollFishTier,
  type FishTier,
} from '../systems/fishingRules';
import {
  createKeepItInState,
  createSweepState,
  keepItInTuning,
  pickFishingMinigame,
  stepKeepItIn,
  stepSweep,
  sweepLapLimit,
  sweepTuning,
  tapSweep,
  type FishingMinigameId,
  type KeepItInState,
  type KeepItInTuning,
  type SweepState,
  type SweepTuning,
} from '../systems/fishingMinigames';
import { rippleWater } from '../systems/decor';
import { BODY_FONT, hue, TINT } from '../ui/theme';
import { rareFish } from '../village/finds';

const FONT = { fontFamily: BODY_FONT, fontStyle: 'bold', fontSize: '14px', color: TINT.ink };

/** Rod tip / bobber launch point (near the pet on the dock). */
const CAST_ORIGIN = { x: 228, y: 392 };
/** Drag saturates here — further pull doesn't add reach (aim line turns red). */
const MAX_DRAG = 220;
/** Below this pull length = tap → very short cast. */
const TAP_DRAG = 18;
const MIN_REACH = 48;
const MAX_REACH = 400;
/** Default fling when tapping / pressing Space (short cast into nearby water). */
const TAP_DIR = { x: 0.85, y: -0.35 };

type Mode =
  | 'ready'
  | 'casting'
  | 'waiting'
  | 'bite'
  | 'reeling'
  | 'retracting'
  | 'catch'
  | 'done'
  | 'settling';

/** Catch-bar track geometry for Keep It In. */
const TRACK_W = 46;
const TRACK_H = 264;
/** Dial radius for The Sweep. */
const DIAL_R = 84;

/**
 * Shore fishing minigame — slingshot cast → bite → one of two fights.
 *
 * Hooking a fish rolls either Keep It In (hold to lift a bar, keep the fish
 * inside it) or The Sweep (tap as a needle crosses a shrinking arc). Both scale
 * off the fish's size, and every size is simulated as catchable — see
 * `fishingMinigames.test.ts`. Casting farther is the only way to find big fish.
 *
 * Catch = food item only (no coins). Aim/drag mirrors PaperTossScene.
 */
export class FishingScene extends Phaser.Scene {
  private mode: Mode = 'ready';
  private backBtn!: Phaser.GameObjects.Text;
  private cameraZoom!: CameraZoom;
  private statusText!: Phaser.GameObjects.Text;
  private bestText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private petSprite!: Phaser.GameObjects.Sprite;
  private bobber!: Phaser.GameObjects.Image;
  private rod!: Phaser.GameObjects.Image;
  private biteBang!: Phaser.GameObjects.Text;
  private aimGfx!: Phaser.GameObjects.Graphics;
  private lineGfx!: Phaser.GameObjects.Graphics;
  private keepRoot!: Phaser.GameObjects.Container;
  private keepBar!: Phaser.GameObjects.Rectangle;
  private keepFish!: Phaser.GameObjects.Image;
  private keepFill!: Phaser.GameObjects.Rectangle;
  private keepFlash!: Phaser.GameObjects.Rectangle;
  private sweepRoot!: Phaser.GameObjects.Container;
  private sweepGfx!: Phaser.GameObjects.Graphics;
  private sweepFish!: Phaser.GameObjects.Image;
  private sweepText!: Phaser.GameObjects.Text;
  private sweepWarn!: Phaser.GameObjects.Text;
  private menuOpen = false;
  private ignoreClicksUntil = 0;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private holding = false;
  /** After hooking, ignore held input until the player releases once. */
  private reelArmed = false;
  private castPower = 0.2;
  private castDir = { x: TAP_DIR.x, y: TAP_DIR.y };
  private dragStart: { x: number; y: number } | null = null;
  private biteAt = 0;
  private biteDeadline = 0;
  private biteWindowMs = 900;
  /** Drives the bobber thrash visuals only — the fight itself is size-driven. */
  private fishFight = 0.7;
  /** Which fight this hook-up rolled. */
  private minigame: FishingMinigameId = 'keepitin';
  private keepState: KeepItInState | null = null;
  private keepCfg: KeepItInTuning | null = null;
  private sweepState: SweepState | null = null;
  private sweepCfg: SweepTuning | null = null;
  private minigameHintShown = false;
  private pendingFish: FishTier | null = null;
  private pendingSize = 0;
  private bobberHome = { x: 420, y: 360 };
  private reelPulse = 0;
  /** UI scale (1 on desktop) and touch wording; see addMiniGameHeader. */
  private k = 1;
  private touch = false;

  constructor() {
    super('Fishing');
  }

  create() {
    bindGameActivity(this, 'Fishing');
    prepareArt(this);
    this.mode = 'ready';
    this.menuOpen = false;
    this.ignoreClicksUntil = 0;
    this.holding = false;
    this.reelArmed = false;
    this.minigameHintShown = false;
    this.keepState = null;
    this.sweepState = null;
    this.dragStart = null;
    this.pendingFish = null;
    this.k = sceneUiScale(this.scale);
    this.touch = Boolean(this.sys.game.device.input.touch);

    const cx = this.cameras.main.width / 2;
    const viewW = this.cameras.main.width;
    const viewH = this.cameras.main.height;
    layBackdrop(this, 'sea', { floor: 512, horizon: 176 });
    const dock = this.add.graphics().setDepth(4);
    for (const x of [108, 216, 312]) dock.fillStyle(0xb58f7c).fillRoundedRect(x - 9, 466, 18, 58, 8);
    dock.fillStyle(0xc9a18a).fillRoundedRect(52, 462, 292, 26, 10);
    dock.fillStyle(0xf0cfb4).fillRoundedRect(52, 446, 292, 30, 10);
    dock.lineStyle(2, 0xd9b094);
    for (let x = 92; x < 340; x += 42) dock.lineBetween(x, 448, x, 474);
    rippleWater(this, { x: 380, y: 230, width: Math.max(200, viewW - 420), height: 170 }, 7);

    this.rod = this.add.image(206, 440, 'rod').setScale(1.5).setDepth(12).setOrigin(0.2, 0.9);
    this.petSprite = this.add
      .sprite(168, 436, petTextureKey(State.data.petSpecies, 'idle1'))
      .setScale(petDrawScale(this, State.data.petSpecies) * 1.45)
      .setDepth(11);
    this.petSprite.play(petAnimKey(State.data.petSpecies, 'bounce'));

    this.bobber = this.add.image(CAST_ORIGIN.x, CAST_ORIGIN.y, 'bobber').setScale(1.6).setDepth(15).setVisible(false);
    this.biteBang = this.add
      .text(0, 0, '!', { ...FONT, fontSize: '36px', color: TINT.honey, stroke: TINT.ink, strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(30)
      .setVisible(false);

    this.aimGfx = this.add.graphics().setDepth(25);
    this.lineGfx = this.add.graphics().setDepth(14);

    this.buildKeepItInHud(viewW, viewH);
    this.buildSweepHud(cx, viewH);

    const header = addMiniGameHeader(this, {
      title: 'SHORE FISHING',
      onBack: () => {
        this.ignoreClicksUntil = this.time.now + 150;
        this.requestLeave();
      },
      isBlocked: () => this.menuOpen,
    });
    const title = header.title;
    this.backBtn = header.back;
    const k = this.k;

    // Phones: the header's title fills its row, so status and Best/Bait
    // stack on two rows below it instead of sharing the top edge.
    this.statusText = this.add
      .text(k > 1 ? header.left : 20, k > 1 ? header.bottom + 6 * k : 44, '', { ...FONT, fontSize: uiPx(14, k), color: TINT.ink })
      .setScrollFactor(0);
    this.bestText = this.add
      .text(
        k > 1 ? header.left : viewW - 52,
        k > 1 ? this.statusText.y + 22 * k : 16,
        `Best: ${State.data.biggestCatch || 0}cm · Bait: ${fishingBaitCount(State.data.inventory)}`,
        { ...FONT, fontSize: uiPx(14, k), color: TINT.ink },
      )
      .setOrigin(k > 1 ? 0 : 1, 0)
      .setScrollFactor(0);
    this.hintText = this.add
      .text(cx, viewH - 28 * k, this.touch ? 'Drag to aim, let go to cast. Farther casts, bigger fish.' : 'Drag to aim cast · Tap = short cast · Farther = bigger fish', {
        ...FONT,
        fontSize: uiPx(12, k),
        color: TINT.ink,
        ...(k > 1 ? { align: 'center', wordWrap: { width: viewW - 32 * k } } : {}),
      })
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.keySpace = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.time.addEvent({
      delay: 60_000,
      loop: true,
      callback: () => {
        State.tickDecay();
      },
    });
    this.keepRoot.setScrollFactor(0);
    this.sweepRoot.setScrollFactor(0);
    markAsUi(
      this,
      title,
      this.statusText,
      this.bestText,
      this.hintText,
      this.backBtn,
      this.keepRoot,
      this.sweepRoot,
    );

    this.cameraZoom = attachCameraZoom(this, {
      kind: 'game',
      isBlocked: () => this.menuOpen || isUiBlocked(),
      onPinchStart: () => {
        this.dragStart = null;
        this.holding = false;
        this.aimGfx.clear();
        this.ignoreClicksUntil = this.time.now + 200;
      },
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.menuOpen || this.time.now < this.ignoreClicksUntil || isUiBlocked()) return;
      if (this.cameraZoom.ownsPointer(p) || this.cameraZoom.isPinching()) return;
      if (this.mode === 'ready') {
        this.dragStart = { x: p.x, y: p.y };
      } else if (this.mode === 'waiting') {
        this.retract('Pulled the line back');
      } else if (this.mode === 'bite') {
        this.hook();
      } else if (this.mode === 'reeling' && this.reelArmed) {
        // The Sweep scores the press itself; Keep It In only cares that it's held.
        if (this.minigame === 'sweep') this.sweepTap();
        else this.holding = true;
      }
    });
    const release = (p: Phaser.Input.Pointer) => {
      if (this.menuOpen || isUiBlocked()) return;
      if (this.cameraZoom.isPinching()) {
        this.dragStart = null;
        this.holding = false;
        this.aimGfx.clear();
        return;
      }
      if (this.mode === 'ready' && this.dragStart) {
        const dx = this.dragStart.x - p.x;
        const dy = this.dragStart.y - p.y;
        this.dragStart = null;
        this.aimGfx.clear();
        this.applyCastFromDrag(dx, dy);
        this.cast();
      } else if (this.mode === 'reeling') {
        this.holding = false;
        // First release after hook arms the reel (blocks held-through spam).
        if (!this.reelArmed) this.reelArmed = true;
      }
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);

    this.setReady();
  }

  /** Keep It In: a vertical track with the catch bar, plus the catch meter. */
  private buildKeepItInHud(viewW: number, viewH: number) {
    this.keepRoot = this.add.container(viewW - 96, viewH / 2).setDepth(40).setVisible(false);
    const track = this.add.rectangle(0, 0, TRACK_W, TRACK_H, hue(TINT.mist), 0.96).setRounded(16).setStrokeStyle(4, hue(TINT.paper));
    // Sits behind the bar so a dart reads as the whole lane lighting up.
    this.keepFlash = this.add.rectangle(0, 0, TRACK_W - 8, 26, 0xffe066, 0).setVisible(false);
    this.keepBar = this.add.rectangle(0, 0, TRACK_W - 8, 80, 0x6fcaa4, 0.45).setStrokeStyle(3, 0x4fb58c);
    this.keepFish = this.add.image(0, 0, 'oceanfish-common').setScale(1.3);
    const meterTrack = this.add.rectangle(40, 0, 16, TRACK_H, hue(TINT.mist), 0.96).setRounded(8).setStrokeStyle(3, hue(TINT.paper));
    // Centre origin and an explicit y: setting `.height` alone would leave the
    // display origin stale and spill the fill out of its track.
    this.keepFill = this.add.rectangle(40, TRACK_H / 2, 10, 0, 0x6fcaa4);
    const label = this.add
      .text(0, -TRACK_H / 2 - 20 * this.k, 'KEEP IT IN', { ...FONT, fontSize: uiPx(12, this.k), color: TINT.deep })
      .setOrigin(0.5);
    this.keepRoot.add([track, this.keepFlash, this.keepBar, this.keepFish, meterTrack, this.keepFill, label]);
  }

  /** The Sweep: a dial with a sweeping needle, hit pips and slack pips. */
  private buildSweepHud(cx: number, viewH: number) {
    this.sweepRoot = this.add.container(cx, viewH / 2 - 10).setDepth(40).setVisible(false);
    this.sweepGfx = this.add.graphics();
    this.sweepFish = this.add.image(0, 0, 'oceanfish-common').setScale(1.6);
    this.sweepText = this.add
      .text(0, -DIAL_R - 34 * this.k, 'THE SWEEP', { ...FONT, fontSize: uiPx(12, this.k), color: TINT.deep })
      .setOrigin(0.5);
    // Stands in for the old slack pips: the stake is the same every strike.
    this.sweepWarn = this.add
      .text(0, DIAL_R + 20 * this.k, 'ONE MISS · ONE LAP', {
        ...FONT,
        fontSize: uiPx(11, this.k),
        color: TINT.alert,
      })
      .setOrigin(0.5);
    this.sweepRoot.add([this.sweepGfx, this.sweepFish, this.sweepText, this.sweepWarn]);
  }

  private hideMinigameHud() {
    this.keepRoot.setVisible(false);
    this.sweepRoot.setVisible(false);
  }

  private setReady() {
    this.mode = 'ready';
    this.holding = false;
    this.reelArmed = false;
    this.keepState = null;
    this.sweepState = null;
    this.dragStart = null;
    this.aimGfx.clear();
    this.lineGfx.clear();
    this.bobber.setVisible(false);
    this.biteBang.setVisible(false);
    this.hideMinigameHud();
    this.tweens.killTweensOf(this.rod);
    this.rod.setAngle(-18);
    const bait = fishingBaitCount(State.data.inventory);
    const rested = State.hasEnergy(FISHING_ENERGY_PER_CAST);
    this.statusText.setText(bait > 0 ? (rested ? 'Ready to cast' : 'Too tired to cast') : 'Out of bait');
    this.hintText.setText(
      bait <= 0
        ? 'Back to shore. Daniel sells bait for 3 coins'
        : rested
          ? `Each cast uses 1 bait and ${FISHING_ENERGY_PER_CAST} energy · Drag opposite the cast · Farther = bigger fish`
          : tooTiredMessage(State.data.petName, FISHING_ENERGY_PER_CAST),
    );
    this.bestText.setText(`Best: ${State.data.biggestCatch || 0}cm · Bait: ${bait}`);
  }

  /** Slingshot: pull back, fling the other way. Tiny pull = tap short cast. */
  private applyCastFromDrag(dx: number, dy: number) {
    const len = Math.hypot(dx, dy);
    if (len < TAP_DRAG) {
      this.castDir = { ...TAP_DIR };
      this.castPower = 0.12;
      return;
    }
    const c = this.clampDrag(dx, dy);
    const clen = Math.hypot(c.dx, c.dy);
    this.castDir = { x: c.dx / clen, y: c.dy / clen };
    this.castPower = clen / MAX_DRAG;
  }

  private clampDrag(dx: number, dy: number): { dx: number; dy: number; atMax: boolean } {
    const len = Math.hypot(dx, dy);
    if (len <= MAX_DRAG) return { dx, dy, atMax: false };
    const k = MAX_DRAG / len;
    return { dx: dx * k, dy: dy * k, atMax: true };
  }

  /** Predicted splash point for the current aim (clamped into water). */
  private predictLanding(dirX: number, dirY: number, power: number): { x: number; y: number; reach: number } {
    const reach = MIN_REACH + power * (MAX_REACH - MIN_REACH);
    let x = CAST_ORIGIN.x + dirX * reach;
    let y = CAST_ORIGIN.y + dirY * reach;
    // Prefer water band; nudge dock casts up into the sea.
    y = Phaser.Math.Clamp(y, 200, 370);
    x = Phaser.Math.Clamp(x, 90, 760);
    if (y > 350 && dirY > -0.1) y = 300 + power * 40;
    return { x, y, reach };
  }

  private drawAimPreview(dx: number, dy: number) {
    this.aimGfx.clear();
    const len = Math.hypot(dx, dy);
    let dirX = TAP_DIR.x;
    let dirY = TAP_DIR.y;
    let power = 0.12;
    let atMax = false;
    if (len >= TAP_DRAG) {
      const c = this.clampDrag(dx, dy);
      const clen = Math.hypot(c.dx, c.dy);
      dirX = c.dx / clen;
      dirY = c.dy / clen;
      power = clen / MAX_DRAG;
      atMax = c.atMax;
    }
    const land = this.predictLanding(dirX, dirY, power);
    const color = atMax ? 0xff6b6b : power < 0.25 ? 0xa8e6cf : power < 0.6 ? 0xffe066 : 0xffb3d1;

    // Pull-back guide (where you're dragging from)
    if (len >= TAP_DRAG) {
      const c = this.clampDrag(dx, dy);
      this.aimGfx.lineStyle(2, 0xffffff, 0.7);
      this.aimGfx.lineBetween(CAST_ORIGIN.x, CAST_ORIGIN.y, CAST_ORIGIN.x - c.dx * 0.35, CAST_ORIGIN.y - c.dy * 0.35);
    }

    // Cast prediction line + splash marker
    this.aimGfx.lineStyle(3, color, 0.9);
    this.aimGfx.lineBetween(CAST_ORIGIN.x, CAST_ORIGIN.y, land.x, land.y);
    this.aimGfx.fillStyle(color, 0.55);
    for (let t = 0.2; t < 1; t += 0.2) {
      this.aimGfx.fillCircle(
        Phaser.Math.Linear(CAST_ORIGIN.x, land.x, t),
        Phaser.Math.Linear(CAST_ORIGIN.y, land.y, t),
        3,
      );
    }
    this.aimGfx.lineStyle(2, color, 0.85);
    this.aimGfx.strokeCircle(land.x, land.y, 10 + power * 8);
  }

  private drawLineToBobber() {
    this.lineGfx.clear();
    if (!this.bobber.visible) return;
    const tip = this.rodTip();
    this.lineGfx.lineStyle(1.5, 0xe8f4ff, 0.75);
    this.lineGfx.lineBetween(tip.x, tip.y, this.bobber.x, this.bobber.y);
  }

  private rodTip(): { x: number; y: number } {
    // Approximate tip from rod origin + angle (origin near butt).
    const rad = Phaser.Math.DegToRad(this.rod.angle - 54);
    const len = 72;
    return {
      x: this.rod.x + Math.cos(rad) * len,
      y: this.rod.y + Math.sin(rad) * len,
    };
  }

  private cast() {
    if (this.mode !== 'ready') return;
    if (!State.hasEnergy(FISHING_ENERGY_PER_CAST)) {
      // Checked before the bait is spent, so being tired never costs a bait.
      this.statusText.setText('Too tired to cast');
      const message = tooTiredMessage(State.data.petName, FISHING_ENERGY_PER_CAST);
      this.hintText.setText(message);
      toast(this, this.cameras.main.width / 2, 200, message, TINT.deep);
      return;
    }
    if (!State.removeItem(FISHING_BAIT_ID)) {
      this.statusText.setText('Out of bait');
      this.hintText.setText('Back to shore. Daniel sells bait for 3 coins');
      toast(this, this.cameras.main.width / 2, 200, 'No bait left!', TINT.deep);
      return;
    }
    State.spendEnergy(FISHING_ENERGY_PER_CAST, null);
    this.mode = 'casting';
    const baitLeft = fishingBaitCount(State.data.inventory);
    this.statusText.setText(`Casting… · ${baitLeft} bait left`);
    this.bestText.setText(`Best: ${State.data.biggestCatch || 0}cm · Bait: ${baitLeft}`);
    this.hintText.setText('');
    const land = this.predictLanding(this.castDir.x, this.castDir.y, this.castPower);
    this.bobberHome = { x: land.x, y: land.y };
    this.bobber.setPosition(CAST_ORIGIN.x, CAST_ORIGIN.y).setVisible(true).setAlpha(1).setScale(1.6);

    // Toss wind-up: pet hops, rod snaps forward.
    this.petSprite.stop();
    this.petSprite.setTexture(petTextureKey(State.data.petSpecies, 'jump'));
    this.tweens.killTweensOf(this.rod);
    this.tweens.add({
      targets: this.rod,
      angle: -62,
      duration: 140,
      ease: 'Quad.easeOut',
      yoyo: true,
      hold: 40,
      onYoyo: () => {
        // Tip toward splash as the bobber leaves.
        this.rod.setAngle(-48);
      },
    });
    this.tweens.add({
      targets: this.petSprite,
      y: this.petSprite.y - 14,
      duration: 160,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    const flightMs = 280 + this.castPower * 320;
    this.tweens.add({
      targets: this.bobber,
      x: land.x,
      y: land.y,
      duration: flightMs,
      ease: 'Quad.easeOut',
      onUpdate: () => this.drawLineToBobber(),
      onComplete: () => {
        // Splash settle
        this.tweens.add({
          targets: this.bobber,
          scale: 1.9,
          duration: 80,
          yoyo: true,
          onComplete: () => {
            this.bobber.setScale(1.6);
            if (this.petSprite.active) {
              this.petSprite.play(petAnimKey(State.data.petSpecies, 'bounce'));
            }
            this.beginWait();
          },
        });
        const splash = this.add.image(land.x, land.y, 'ripple').setDepth(13).setAlpha(0.7).setScale(0.8);
        this.tweens.add({
          targets: splash,
          alpha: 0,
          scale: 2.2,
          duration: 450,
          onComplete: () => splash.destroy(),
        });
      },
    });
  }

  private beginWait() {
    this.mode = 'waiting';
    this.statusText.setText('Waiting for a bite…');
    this.hintText.setText(this.touch ? 'Tap to reel in the line · Watch for !' : 'Tap / Space to reel in the line · Watch for !');
    // Distance is the whole story: it picks the tier and biases the size upward
    // inside it. A tap barely ever finds anything rare; a maxed cast usually does.
    this.pendingFish = rollFishTier(this.castPower);
    this.pendingSize = rollFishSize(this.pendingFish, this.castPower);
    this.fishFight = fishingFightStrength(
      this.pendingFish.fight,
      this.pendingSize,
      this.castPower,
    );
    this.biteWindowMs = fishingBiteWindowMs(this.pendingSize, this.fishFight);
    const delay = Phaser.Math.Between(1400, 4200);
    this.biteAt = this.time.now + delay;
    this.rod.setAngle(-28);
    this.tweens.add({
      targets: this.bobber,
      y: this.bobberHome.y + 6,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private startBite() {
    this.mode = 'bite';
    this.tweens.killTweensOf(this.bobber);
    this.bobber.setPosition(this.bobberHome.x, this.bobberHome.y + 14);
    this.biteBang.setPosition(this.bobber.x, this.bobber.y - 36).setVisible(true);
    this.statusText.setText('A bite! Hook it!');
    this.hintText.setText(this.touch ? 'TAP now!' : 'TAP / SPACE now!');
    this.biteDeadline = this.time.now + this.biteWindowMs;
    this.tweens.add({
      targets: this.rod,
      angle: -40,
      duration: 90,
      yoyo: true,
      repeat: 2,
    });
    this.tweens.add({
      targets: this.bobber,
      y: this.bobberHome.y + 22,
      duration: 110,
      yoyo: true,
      repeat: 4,
    });
  }

  /**
   * Hooking always starts a fight now — a bite is never a decoy, so a tap on the
   * `!` is never wasted. Which of the two games you get is a coin flip, and the
   * fish's size sets how hard it is.
   */
  private hook() {
    if (this.mode !== 'bite') return;
    this.biteBang.setVisible(false);
    this.tweens.killTweensOf(this.bobber);
    this.tweens.killTweensOf(this.rod);

    this.mode = 'reeling';
    this.holding = false;
    this.reelPulse = 0;
    const size = this.pendingSize;
    this.minigame = pickFishingMinigame();
    const fishTexture = ITEMS[(this.pendingFish ?? FISH_TIERS[0]!).id]!.texture;

    if (this.minigame === 'keepitin') {
      this.keepCfg = keepItInTuning(size);
      this.keepState = createKeepItInState(this.keepCfg);
      this.sweepState = null;
      this.keepFish.setTexture(fishTexture);
      this.keepRoot.setVisible(true);
      this.sweepRoot.setVisible(false);
    } else {
      this.sweepCfg = sweepTuning(size);
      this.sweepState = createSweepState(this.sweepCfg);
      this.keepState = null;
      this.sweepFish.setTexture(fishTexture);
      this.sweepRoot.setVisible(true);
      this.keepRoot.setVisible(false);
    }

    // Must release once before the fight reads input — otherwise the tap that
    // set the hook would immediately count as the first reel or the first strike.
    this.reelArmed = !(this.keySpace.isDown || this.input.activePointer.isDown);
    this.statusText.setText(this.reelArmed ? this.minigameStatus() : 'Release, then play');
    if (!this.minigameHintShown) {
      this.hintText.setText(
        this.minigame === 'keepitin'
          ? 'Hold to lift the bar. Keep the fish inside it.'
          : 'Tap in the green. Gold counts double. One miss and it is gone.',
      );
      this.minigameHintShown = true;
    } else {
      this.hintText.setText(
        this.minigame === 'keepitin'
          ? 'Hold to lift · Keep it in'
          : 'Tap in the green · Gold counts double · One miss, one lap',
      );
    }
    this.renderMinigame();
    // Snap the rod into a fighting stance.
    this.tweens.add({
      targets: this.rod,
      angle: -50,
      duration: 160,
      ease: 'Back.easeOut',
    });
  }

  private minigameStatus(): string {
    if (this.minigame === 'keepitin') {
      return this.keepState?.inZone ? 'On it, keep it in!' : 'Get the bar under it!';
    }
    const state = this.sweepState;
    if (!state || !this.sweepCfg) return 'Tap in the green';
    return `Strike ${state.hits + 1}/${this.sweepCfg.hitsNeeded}`;
  }

  /** Resolves one Sweep strike and reacts to the outcome. */
  private sweepTap() {
    const state = this.sweepState;
    const cfg = this.sweepCfg;
    // No outcome guard needed: both callers require mode 'reeling', which a
    // resolved fight has already left, and tapSweep no-ops once it's decided.
    if (this.mode !== 'reeling' || !state || !cfg) return;
    const result = tapSweep(state, cfg);
    if (result === 'miss') {
      // No "Missed!" toast any more — the miss *is* the loss, and fishEscaped
      // is about to say so. Two toasts at once just talked over each other.
      this.cameras.main.shake(180, 0.006);
    } else if (result === 'perfect') {
      toast(this, this.cameras.main.width / 2, 150, 'Perfect!', TINT.deep);
    }
    this.renderMinigame();
    if (state.outcome === 'caught') this.landFish();
    else if (state.outcome === 'escaped') this.fishEscaped();
  }

  /** Pull the bobber back to the dock without a catch. */
  private retract(msg: string) {
    if (this.mode !== 'waiting' && this.mode !== 'bite') return;
    this.mode = 'retracting';
    this.holding = false;
    this.biteBang.setVisible(false);
    this.hideMinigameHud();
    this.tweens.killTweensOf(this.bobber);
    this.tweens.killTweensOf(this.rod);
    this.statusText.setText(msg);
    this.hintText.setText('');
    this.petSprite.stop();
    this.petSprite.setTexture(petTextureKey(State.data.petSpecies, 'jump'));

    this.tweens.add({
      targets: this.rod,
      angle: -8,
      duration: 220,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: this.bobber,
      x: CAST_ORIGIN.x,
      y: CAST_ORIGIN.y,
      scale: 1.2,
      duration: 320,
      ease: 'Quad.easeIn',
      onUpdate: () => this.drawLineToBobber(),
      onComplete: () => {
        this.lineGfx.clear();
        this.bobber.setVisible(false).setScale(1.6);
        toast(this, this.cameras.main.width / 2, 200, msg, TINT.soft);
        if (this.petSprite.active) {
          this.petSprite.play(petAnimKey(State.data.petSpecies, 'bounce'));
        }
        this.time.delayedCall(280, () => this.setReady());
      },
    });
  }

  /** Only way to lose a bite outright: never tapping inside the window. */
  private missBite() {
    this.failCast('Too slow, it spat the hook…', TINT.soft, 500);
  }

  private fishEscaped() {
    this.failCast(
      this.minigame === 'keepitin' ? 'It slipped the line…' : 'It shook loose…',
      TINT.soft,
      600,
    );
  }

  /** Brief non-interactive beat after a miss so toasts finish before re-cast. */
  private failCast(msg: string, color: string, delayMs: number) {
    this.mode = 'settling';
    this.holding = false;
    this.reelArmed = false;
    this.hideMinigameHud();
    this.lineGfx.clear();
    this.bobber.setVisible(false);
    this.biteBang.setVisible(false);
    this.tweens.killTweensOf(this.bobber);
    this.tweens.killTweensOf(this.rod);
    this.rod.setAngle(-18);
    toast(this, this.cameras.main.width / 2, 200, msg, color);
    this.statusText.setText(msg);
    this.time.delayedCall(delayMs, () => this.setReady());
  }

  private landFish() {
    const tier = this.pendingFish ?? FISH_TIERS[0]!;
    const size = this.pendingSize || Math.round(Phaser.Math.Between(tier.sizeMin, tier.sizeMax));
    this.pendingSize = size;
    this.mode = 'catch';
    this.holding = false;
    this.reelArmed = false;
    this.hideMinigameHud();
    this.lineGfx.clear();
    this.biteBang.setVisible(false);

    // Haul-in flourish: bobber flies to the dock.
    this.tweens.killTweensOf(this.bobber);
    this.tweens.add({
      targets: this.rod,
      angle: -12,
      duration: 280,
    });
    this.tweens.add({
      targets: this.bobber,
      x: CAST_ORIGIN.x + 40,
      y: CAST_ORIGIN.y - 10,
      duration: 380,
      ease: 'Back.easeIn',
      onUpdate: () => this.drawLineToBobber(),
      onComplete: () => {
        this.lineGfx.clear();
        this.bobber.setVisible(false);
      },
    });

    const landed = rareFish(tier.id) ?? tier.id;
    State.addItem(landed);
    const isBest = State.recordCatch(size);
    const cheer = State.rewardFishingCatch(tier.id);

    this.petSprite.stop();
    this.petSprite.setTexture(petTextureKey(State.data.petSpecies, 'happy'));
    this.time.delayedCall(1100, () => {
      if (this.petSprite.active) this.petSprite.play(petAnimKey(State.data.petSpecies, 'bounce'));
    });

    toast(
      this,
      this.cameras.main.width / 2,
      160,
      `${isBest ? 'New best catch!' : 'Nice catch!'} +${cheer} happy`,
      TINT.leaf,
    );
    this.time.delayedCall(420, () => this.showCatchCard(landed, size, isBest));
  }

  private showCatchCard(itemId: string, size: number, isBest: boolean) {
    this.mode = 'done';
    this.backBtn.setVisible(false);
    const def = ITEMS[itemId]!;
    const cx = this.cameras.main.width / 2;
    const cy = this.cameras.main.height / 2;
    // Phones scale the card by s (k capped to the screen width); 1 on desktop.
    const s = panelScale(this.k, 420, this.cameras.main.width);
    const panel = this.add
      .rectangle(cx, cy, 430 * s, 300 * s, hue(TINT.paper), 0.98)
      .setRounded(26)
      .setStrokeStyle(4, hue(TINT.rose))
      .setScrollFactor(0)
      .setDepth(1600);
    const heading = this.add
      .text(cx, cy - 118 * s, 'You caught a fish!', { ...FONT, fontSize: uiPx(22, s), color: TINT.deep })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    const fishImg = this.add.image(cx, cy - 42 * s, def.texture).setScale(2.8 * s).setScrollFactor(0).setDepth(1601);
    const sizeLine = this.add
      .text(cx, cy + 26 * s, `${def.name}, ${size} cm`, { ...FONT, fontSize: uiPx(16, s) })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    const bestLine = this.add
      .text(
        cx,
        cy + 52 * s,
        isBest ? `Personal best!  Best: ${State.data.biggestCatch}cm` : `Best: ${State.data.biggestCatch}cm`,
        {
          ...FONT,
          fontSize: panelPx(13, s, this.k),
          color: TINT.soft,
        },
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    const tip = this.add
      .text(cx, cy + 76 * s, 'In your bag: feed it, gift it or sell it', {
        ...FONT,
        fontSize: panelPx(12, s, this.k),
        color: TINT.leaf,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);

    const canCastAgain = hasFishingBait(State.data.inventory);
    const restedForNextCast = State.hasEnergy(FISHING_ENERGY_PER_CAST);
    // Out of bait and too tired both read the same way here: greyed, and the
    // label says which one it is rather than making the player guess.
    const againLabel = !canCastAgain
      ? 'Out of bait'
      : restedForNextCast
        ? 'Cast again'
        : 'Too tired';
    const again = this.add
      .text(cx - 110 * s, cy + 122 * s, againLabel, {
        ...FONT,
        fontSize: uiPx(16, s),
        color: canCastAgain && restedForNextCast ? TINT.leaf : TINT.soft,
        padding: { x: 8 * s, y: 6 * s },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    if (canCastAgain) {
      cardButton(again, this.k, 'go');
      again.on('pointerdown', () => {
        if (!restedForNextCast) {
          toast(
            this,
            cx,
            cy - 130 * s,
            tooTiredMessage(State.data.petName, FISHING_ENERGY_PER_CAST),
            TINT.deep,
          );
          return;
        }
        this.scene.restart();
      });
    }
    const leave = this.add
      .text(cx + 120 * s, cy + 122 * s, 'Back to shore', {
        ...FONT,
        fontSize: uiPx(16, s),
        color: TINT.deep,
        padding: { x: 8 * s, y: 6 * s },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    cardButton(leave, this.k, 'leave');

    leave.on('pointerdown', () => this.scene.start('Shore', { spawn: 'fishing' }));
    markAsUi(this, panel, heading, fishImg, sizeLine, bestLine, tip, again, leave);
  }

  private renderMinigame() {
    if (this.minigame === 'keepitin') this.renderKeepItIn();
    else this.renderSweep();
  }

  /** Track runs bottom-up: position 0 is the floor, 1 is the surface. */
  private trackY(position: number): number {
    return TRACK_H / 2 - position * TRACK_H;
  }

  private renderKeepItIn() {
    const state = this.keepState;
    const cfg = this.keepCfg;
    if (!state || !cfg) return;

    this.keepBar.setSize(TRACK_W - 8, cfg.barHeight * TRACK_H);
    this.keepBar.y = this.trackY(state.barPos + cfg.barHeight / 2);
    this.keepBar.fillAlpha = state.inZone ? 0.42 : 0.16;
    this.keepFish.y = this.trackY(state.fishPos);

    // A dart is the fish's tell — flash the lane so it's readable, not random.
    if (state.darted) {
      this.keepFlash.y = this.keepFish.y;
      this.keepFlash.setVisible(true).setAlpha(0.55);
      this.tweens.killTweensOf(this.keepFlash);
      this.tweens.add({
        targets: this.keepFlash,
        alpha: 0,
        duration: 220,
        onComplete: () => this.keepFlash.setVisible(false),
      });
    }

    // Grows upward from the foot of the track.
    const fillPx = state.progress * TRACK_H;
    this.keepFill.setSize(10, fillPx);
    this.keepFill.y = TRACK_H / 2 - fillPx / 2;
    this.keepFill.fillColor =
      state.progress > 0.66 ? 0x6fcaa4 : state.progress > 0.3 ? 0xffc94a : 0xf08a8a;
  }

  private renderSweep() {
    const state = this.sweepState;
    const cfg = this.sweepCfg;
    if (!state || !cfg) return;
    const g = this.sweepGfx;
    g.clear();

    g.fillStyle(hue(TINT.paper), 0.94).fillCircle(0, 0, DIAL_R + 58 * this.k);
    g.lineStyle(4, hue(TINT.rose), 1).strokeCircle(0, 0, DIAL_R + 58 * this.k);
    g.lineStyle(18, hue(TINT.mist), 1);
    g.beginPath();
    g.arc(0, 0, DIAL_R, 0, Math.PI * 2);
    g.strokePath();

    // Target arc, with the perfect core inside it
    const half = state.zoneWidth / 2;
    g.lineStyle(18, 0x7fd3b0, 1);
    g.beginPath();
    g.arc(0, 0, DIAL_R, state.zone - half, state.zone + half);
    g.strokePath();
    const core = half * cfg.perfectFraction;
    g.lineStyle(18, 0xffc94a, 1);
    g.beginPath();
    g.arc(0, 0, DIAL_R, state.zone - core, state.zone + core);
    g.strokePath();

    // Rails
    g.lineStyle(2, hue(TINT.sky), 0.6);
    g.beginPath();
    g.arc(0, 0, DIAL_R + 10, 0, Math.PI * 2);
    g.strokePath();
    g.beginPath();
    g.arc(0, 0, DIAL_R - 10, 0, Math.PI * 2);
    g.strokePath();

    // Needle
    const cos = Math.cos(state.angle);
    const sin = Math.sin(state.angle);
    g.lineStyle(5, hue(TINT.ink), 1);
    g.lineBetween(cos * (DIAL_R - 15), sin * (DIAL_R - 15), cos * (DIAL_R + 14), sin * (DIAL_R + 14));

    // Strikes landed, along the top. There is no slack row any more — one miss
    // ends the fight, so the warning below the dial replaces it. Gold pips are
    // the ones a perfect paid for, so the double is visible as it happens.
    const perfectPips = state.perfects * cfg.perfectStrikes;
    for (let i = 0; i < cfg.hitsNeeded; i++) {
      const x = (i - (cfg.hitsNeeded - 1) / 2) * 16;
      const filled = i < state.hits;
      g.fillStyle(filled ? (i < perfectPips ? 0xffc94a : 0x6fcaa4) : hue(TINT.line), 1);
      g.fillRoundedRect(x - 6, -DIAL_R - 24, 12, 10, 5);
    }

    // How much of this core's one allowed lap is left.
    const lapLeft = Math.max(0, 1 - state.sweptSinceZone / sweepLapLimit(state));
    g.fillStyle(hue(TINT.line), 1);
    g.fillRoundedRect(-DIAL_R * 0.7, DIAL_R + 34, DIAL_R * 1.4, 8, 4);
    g.fillStyle(lapLeft > 0.4 ? 0xf7a8b8 : 0xf08a8a, 1);
    if (lapLeft > 0.06) g.fillRoundedRect(-DIAL_R * 0.7, DIAL_R + 34, DIAL_R * 1.4 * lapLeft, 8, 4);

    this.sweepText.setText(`STRIKE ${Math.min(state.hits + 1, cfg.hitsNeeded)}/${cfg.hitsNeeded}`);
  }

  private requestLeave() {
    if (this.mode === 'done' || this.mode === 'ready') {
      this.scene.start('Shore', { spawn: 'fishing' });
      return;
    }
    this.menuOpen = true;
    this.holding = false;
    this.dragStart = null;
    this.aimGfx.clear();
    const menu = new Menu(
      this,
      'Leave fishing?',
      [
        { label: 'Keep fishing', onSelect: () => undefined },
        {
          label: 'Back to shore',
          onSelect: () => this.scene.start('Shore', { spawn: 'fishing' }),
        },
      ],
      'This cast ends here. Its bait is already used; kept fish stay in your inventory',
    );
    menu.onClose = () => {
      this.menuOpen = false;
      this.ignoreClicksUntil = this.time.now + 250;
    };
  }

  update(_time: number, deltaMs: number) {
    if (isUiBlocked() || this.menuOpen) return;
    const dt = deltaMs / 1000;

    // Aim preview while dragging
    if (this.mode === 'ready' && this.dragStart) {
      const p = this.input.activePointer;
      this.drawAimPreview(this.dragStart.x - p.x, this.dragStart.y - p.y);
    }

    // Read once: JustDown clears the flag, so a second call this frame is false.
    const spaceJustDown = Phaser.Input.Keyboard.JustDown(this.keySpace);
    if (spaceJustDown) {
      if (this.mode === 'ready' && !this.dragStart) {
        this.castDir = { ...TAP_DIR };
        this.castPower = 0.12;
        this.cast();
      } else if (this.mode === 'waiting') {
        this.retract('Pulled the line back');
      } else if (this.mode === 'bite') {
        this.hook();
      }
    }

    if (this.mode === 'reeling') {
      const wantHold = this.keySpace.isDown || this.input.activePointer.isDown;
      if (!this.reelArmed) {
        // Arm once everything is released after the hook.
        if (!wantHold) this.reelArmed = true;
        this.holding = false;
        this.statusText.setText(
          this.minigame === 'keepitin' ? 'Release, then hold to lift' : 'Release, then tap',
        );
      } else {
        this.holding = this.minigame === 'keepitin' && wantHold;
        if (this.minigame === 'sweep' && spaceJustDown) this.sweepTap();
      }
    }

    if (this.mode === 'waiting' && this.time.now >= this.biteAt) {
      this.startBite();
    } else if (this.mode === 'bite' && this.time.now >= this.biteDeadline) {
      this.missBite();
    } else if (this.mode === 'reeling') {
      const fight = this.fishFight;
      let haul = 0;
      let struggling = false;

      if (this.minigame === 'keepitin') {
        const state = this.keepState;
        const cfg = this.keepCfg;
        if (state && cfg) {
          // Only advance once armed, so the hook tap can't bank free progress.
          if (this.reelArmed) stepKeepItIn(state, cfg, dt, this.holding);
          this.renderKeepItIn();
          haul = state.progress;
          struggling = !state.inZone;
          if (this.reelArmed) this.statusText.setText(this.minigameStatus());
          if (state.outcome === 'caught') this.landFish();
          else if (state.outcome === 'escaped') this.fishEscaped();
        }
      } else {
        const state = this.sweepState;
        const cfg = this.sweepCfg;
        if (state && cfg) {
          if (this.reelArmed) stepSweep(state, cfg, dt);
          this.renderSweep();
          haul = state.hits / cfg.hitsNeeded;
          struggling = state.misses > 0;
          if (this.reelArmed) this.statusText.setText(this.minigameStatus());
          // Unlike Keep It In, nothing here decays on its own — without the idle
          // timeout a player who stops tapping would sit in the fight forever.
          if (state.outcome === 'escaped') this.fishEscaped();
        }
      }

      // The fight resolved this frame — the bobber has already been hidden.
      if (this.mode !== 'reeling') return;

      if (this.holding) {
        this.reelPulse += dt * 14;
        this.rod.setAngle(-48 - Math.sin(this.reelPulse) * 7);
      } else {
        this.rod.setAngle(-42 - Math.sin(this.time.now / 400) * 2);
      }

      // Bobber fights toward deeper water while being hauled shoreward.
      const baseX = Phaser.Math.Linear(this.bobberHome.x, CAST_ORIGIN.x + 80, haul * 0.55);
      const baseY = Phaser.Math.Linear(this.bobberHome.y, CAST_ORIGIN.y + 20, haul * 0.35);
      const thrashBoost = struggling ? 1.8 : 1;
      const thrash = (6 + fight * 6) * thrashBoost;
      this.bobber.x = baseX + Math.sin(this.time.now / (struggling ? 55 : 80)) * thrash;
      this.bobber.y = baseY + 8 + Math.cos(this.time.now / (struggling ? 48 : 65)) * (3 + fight * 2) * thrashBoost;
      this.drawLineToBobber();
    } else if (this.mode === 'waiting' || this.mode === 'bite' || this.mode === 'casting') {
      this.drawLineToBobber();
    }
  }
}

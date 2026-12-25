import Phaser from 'phaser';
import { addMiniGameHeader, cardButton, panelPx, panelScale, uiPx } from '../systems/miniGameHeader';
import { layBackdrop, prepareArt } from '../sprites';
import {
  State,
  PAPER_TOSS_COINS_PER_BASKET,
  PAPER_TOSS_HAPPINESS_PER_STAGE,
  PAPER_TOSS_LEVEL_CLEAR_COINS,
  PAPER_TOSS_DIFFICULTY_STAGES,
  type PaperTossDifficulty,
} from '../systems/GameState';
import {
  GAME_MIN_ENERGY,
  PAPER_TOSS_ENERGY_COST,
  paperTossEnergyCost,
  tooTiredMessage,
} from '../systems/gameEnergy';
import { Menu, toast } from '../systems/UI';
import { isUiBlocked } from '../systems/nav';
import { bindGameActivity } from '../systems/multiplayerGameActivity';
import { attachCameraZoom, markAsUi, type CameraZoom } from '../systems/cameraZoom';
import { playBandTop } from '../game/viewport';
import { petAnimKey, petDrawScale, petTextureKey } from '../systems/pets';
import { clampBasketX } from '../systems/paperTossBounds';
import { BODY_FONT, hue, TINT } from '../ui/theme';

const GROUND_Y = 480;
// The ball sits right at the pet thrower's hands.
const BALL_START = { x: 138, y: 436 };
/** Throws available per level (best of 5). */
const THROWS_PER_STAGE = 5;
/** Baskets needed to clear a level early. */
const BASKETS_TO_CLEAR = 3;
/** Fail the level as soon as misses exceed this (more than 2). */
const MAX_MISSES = 2;
// Slower, floatier flight so the wind has time to bend the arc.
const GRAVITY = 1100;
const BALL_R = 12;
const BASKET_MARGIN = 12;
// Drag-to-power: the pull saturates at MAX_DRAG px — dragging further
// doesn't add speed (the aim line turns red at the cap).
const MAX_DRAG = 260;
const POWER = 3.4; // velocity per px of (clamped) drag
const WIND_INFLUENCE = 1.0;

const FONT = { fontFamily: BODY_FONT, fontStyle: 'bold', fontSize: '14px', color: TINT.ink };

type Mode = 'pick' | 'aiming' | 'flying' | 'settling' | 'done';

const DIFFICULTY_LABEL: Record<PaperTossDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

interface ObstacleDef {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Oscillates vertically around y. */
  moveY?: { range: number; speed: number };
}

// Absolute stage configs (1–4). Each difficulty picks two consecutive ones.
const STAGES: { windMax: number; binMin: number; binMax: number; obstacles: number }[] = [
  { windMax: 130, binMin: 430, binMax: 600, obstacles: 0 },
  { windMax: 190, binMin: 430, binMax: 650, obstacles: 1 },
  { windMax: 260, binMin: 450, binMax: 680, obstacles: 2 },
  { windMax: 330, binMin: 460, binMax: 700, obstacles: 3 },
];

// Paper-ball tints the player can pick; persisted in the game registry.
const BALL_TINTS = [0xffffff, 0xffb3d1, 0xa8e6cf, 0xffe066, 0x87ceeb];
const BALL_TINT_KEY = 'paperBallTint';

type RestartData = {
  difficulty?: PaperTossDifficulty;
  /** 0-based index within the difficulty's two levels. */
  levelIndex?: number;
  baskets?: number;
  roundCoins?: number;
  seed?: string;
};

export class PaperTossScene extends Phaser.Scene {
  private ball!: Phaser.GameObjects.Image;
  private bin!: Phaser.GameObjects.Image;
  private binX = 560;
  /** Top of the centred 600px arena (0 unless the canvas is taller). */
  private bandTop = 0;
  private mode: Mode = 'pick';
  private backBtn!: Phaser.GameObjects.Text;
  private cameraZoom!: CameraZoom;
  private vx = 0;
  private vy = 0;
  private wind = 0; // horizontal acceleration px/s^2
  private baskets = 0; // total this run, across levels
  private streak = 0;
  /** Absolute 1-based stage (1–4) driving wind/obstacles. */
  private stage = 1;
  /** 0 or 1 — which of the two difficulty levels is active. */
  private levelIndex = 0;
  private difficulty: PaperTossDifficulty = 'easy';
  private stageThrows = 0;
  private stageBaskets = 0;
  // Every level attempt draws wind/bin/obstacles from a seeded RNG, so
  // failing a level lets you retry the exact same combination.
  private stageSeed = '';
  private rng!: Phaser.Math.RandomDataGenerator;
  private obstacles: { rect: Phaser.GameObjects.Rectangle; def: ObstacleDef; phase: number }[] = [];
  private windStreaks: { rect: Phaser.GameObjects.Rectangle; baseY: number; seed: number }[] = [];
  private swatches: Phaser.GameObjects.Rectangle[] = [];
  /** UI scale (1 on desktop); see addMiniGameHeader. */
  private k = 1;
  private scored = false;
  // Per-flight state for skill bonuses and settle detection.
  private rimTouched = false;
  private banked = false;
  private floorBounces = 0;
  private flightTime = 0;
  private slowTime = 0;
  private trailTimer = 0;
  private roundCoins = 0;
  private menuOpen = false;
  /** A pick we couldn't afford is reopening the picker — not a dismissal. */
  private reopeningPicker = false;
  // A click that closes the leave menu must not also start a drag.
  private ignoreClicksUntil = 0;
  private dragStart: { x: number; y: number } | null = null;
  private aimGfx!: Phaser.GameObjects.Graphics;
  private windText!: Phaser.GameObjects.Text;
  private windArrow!: Phaser.GameObjects.Graphics;
  private statusText!: Phaser.GameObjects.Text;
  private bestText!: Phaser.GameObjects.Text;
  private rulesText!: Phaser.GameObjects.Text;
  private thrower!: Phaser.GameObjects.Sprite;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('PaperToss');
  }

  create(data?: RestartData) {
    bindGameActivity(this, 'PaperToss');
    prepareArt(this);
    this.obstacles = [];
    this.windStreaks = [];
    this.swatches = [];
    this.menuOpen = false;
    this.ignoreClicksUntil = 0;
    this.dragStart = null;
    this.streak = 0;

    const cx = this.cameras.main.width / 2;
    const viewW = this.cameras.main.width;
    const viewH = this.cameras.main.height;
    // Tall phone canvases: scroll the camera so the 600px arena sits
    // mid-screen. Physics and aiming stay in the same world coordinates
    // (the drag is measured as a delta), and the floor stretches down.
    this.bandTop = playBandTop(viewH);
    this.cameras.main.setScroll(0, -this.bandTop);
    layBackdrop(this, 'hall', { floor: GROUND_Y - 34, top: -this.bandTop, horizon: GROUND_Y - 150 });

    // Your pet does the tossing — it holds the paper ball and visibly
    // hurls it on release (the ball is the projectile, never the pet).
    this.thrower = this.add
      .sprite(BALL_START.x - 36, GROUND_Y - 26, petTextureKey(State.data.petSpecies, 'idle1'))
      .setScale(petDrawScale(this, State.data.petSpecies) * 1.35)
      .setDepth(8);
    this.thrower.play(petAnimKey(State.data.petSpecies, 'bounce'));

    this.ball = this.add.image(BALL_START.x, BALL_START.y, 'paperball').setDepth(10);
    this.ball.setTint((this.registry.get(BALL_TINT_KEY) as number | undefined) ?? BALL_TINTS[0]);
    this.bin = this.add.image(this.binX, GROUND_Y - 36, 'bin').setScale(1.9).setDepth(5);

    this.aimGfx = this.add.graphics().setDepth(20);
    this.windArrow = this.add.graphics().setScrollFactor(0).setDepth(20);

    // Leave control — top-left, confirms before leaving mid-round. Hidden
    // while the end panel shows its own [ Back outside ].
    const header = addMiniGameHeader(this, {
      title: 'PAPER TOSS',
      onBack: () => {
        this.ignoreClicksUntil = this.time.now + 150;
        this.requestLeave();
      },
      isBlocked: () => this.menuOpen,
    });
    const title = header.title;
    this.backBtn = header.back;
    const k = header.k;
    this.k = k;

    // Phones: the status line sits below the bigger header and wraps.
    this.statusText = this.add
      .text(k > 1 ? header.left : 20, k > 1 ? header.bottom + 6 * k : 44, '', {
        ...FONT,
        fontSize: uiPx(14, k),
        ...(k > 1 ? { wordWrap: { width: viewW - 40 * k } } : {}),
      })
      .setScrollFactor(0);
    // Wind readout lives at the bottom, over the pale floor — dark stroke so
    // soft strength colours stay legible (same trick as toasts / park labels).
    this.windText = this.add
      .text(this.windX, this.windY, '', {
        ...FONT,
        fontSize: uiPx(18, k),
        color: TINT.ink,
        backgroundColor: `${TINT.paper}ee`,
        padding: { x: 14 * k, y: 4 * k },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(21);

    // Drifting streaks across the play area animate which way (and how
    // hard) the wind is blowing.
    for (let i = 0; i < 12; i++) {
      const baseY = Phaser.Math.Between(130, 460);
      const rect = this.add
        .rectangle(Phaser.Math.Between(0, viewW), baseY, 34, 4, 0xffffff, 1)
        .setRounded(2)
        .setAlpha(0.6)
        .setDepth(3);
      this.windStreaks.push({ rect, baseY, seed: i * 0.9 });
    }
    // Phones put Best on the header row's right end.
    this.bestText = this.add
      .text(
        k > 1 ? header.right : viewW - 52,
        k > 1 ? header.back.y + header.back.height / 2 : 16,
        `Best: ${State.data.bestPaperToss}`,
        { ...FONT, fontSize: uiPx(14, k), color: TINT.soft },
      )
      .setOrigin(1, k > 1 ? 0.5 : 0)
      .setScrollFactor(0);
    this.rulesText = this.add
      .text(cx, viewH - 26 * k, this.rulesLine(), {
        ...FONT,
        fontSize: uiPx(12, k),
        color: TINT.ink,
        ...(k > 1 ? { align: 'center', wordWrap: { width: viewW - 32 * k } } : {}),
      })
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.keyE = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keySpace = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // The pet keeps living while you're at the arcade — same tamagotchi
    // tick as Town/House. Without it, coin saves refresh lastSeen and the
    // arcade time silently escaped the decay clock.
    this.time.addEvent({
      delay: 60_000,
      loop: true,
      callback: () => {
        State.tickDecay();
      },
    });

    this.buildSwatches();
    markAsUi(
      this,
      title,
      this.statusText,
      this.windText,
      this.windArrow,
      this.bestText,
      this.rulesText,
      this.backBtn,
      ...this.swatches,
    );

    this.cameraZoom = attachCameraZoom(this, {
      kind: 'game',
      isBlocked: () => this.menuOpen || isUiBlocked(),
      onPinchStart: () => {
        this.dragStart = null;
        this.aimGfx.clear();
        this.ignoreClicksUntil = this.time.now + 200;
      },
    });

    // Start the drag anywhere on screen — both halves work.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.mode !== 'aiming' || this.menuOpen || this.time.now < this.ignoreClicksUntil) return;
      if (this.cameraZoom.ownsPointer(p) || this.cameraZoom.isPinching()) return;
      this.dragStart = { x: p.x, y: p.y };
    });
    const release = (p: Phaser.Input.Pointer) => {
      if (this.mode !== 'aiming' || !this.dragStart) return;
      if (this.cameraZoom.isPinching()) {
        this.dragStart = null;
        this.aimGfx.clear();
        return;
      }
      const dx = this.dragStart.x - p.x;
      const dy = this.dragStart.y - p.y;
      this.dragStart = null;
      this.aimGfx.clear();
      // Slingshot: pull down-left, ball flies up-right. Require a real pull.
      if (Math.hypot(dx, dy) < 20) return;
      const c = this.clampDrag(dx, dy);
      this.vx = c.dx * POWER;
      this.vy = Math.min(c.dy * POWER, 400); // never hurl it straight down
      // Wind-up: the pet jumps into the throw, then settles back to idle.
      this.thrower.stop();
      this.thrower.setTexture(petTextureKey(State.data.petSpecies, 'jump'));
      this.time.delayedCall(450, () => {
        if (this.thrower.texture.key === petTextureKey(State.data.petSpecies, 'jump')) {
          this.thrower.play(petAnimKey(State.data.petSpecies, 'bounce'));
        }
      });
      this.mode = 'flying';
      this.scored = false;
      this.rimTouched = false;
      this.banked = false;
      this.floorBounces = 0;
      this.flightTime = 0;
      this.slowTime = 0;
      this.trailTimer = 0;
    };
    this.input.on('pointerup', release);
    // Letting go outside the game canvas still counts as the throw.
    this.input.on('pointerupoutside', release);

    if (data?.difficulty) {
      this.beginRun(data.difficulty, data);
    } else {
      this.mode = 'pick';
      this.ball.setVisible(false);
      this.statusText.setText('Pick a difficulty');
      this.openDifficultyMenu();
    }
  }

  /** The bottom rules line — its coin rate follows the difficulty being played. */
  private rulesLine() {
    return `Sink ${BASKETS_TO_CLEAR} before ${MAX_MISSES + 1} misses · ${THROWS_PER_STAGE} throws max · ${PAPER_TOSS_COINS_PER_BASKET[this.difficulty]} per basket · Swish +1 · Bank +1 · Streak +1`;
  }

  private openDifficultyMenu() {
    this.menuOpen = true;
    this.reopeningPicker = false;
    const option = (d: PaperTossDifficulty) => {
      const [a, b] = PAPER_TOSS_DIFFICULTY_STAGES[d];
      const cost = PAPER_TOSS_ENERGY_COST[d];
      const tired = !State.hasEnergy(cost);
      return {
        label: `${DIFFICULTY_LABEL[d]} · levels ${a}–${b} · ${cost} energy${tired ? ' — too tired!' : ''}`,
        disabled: tired,
        onSelect: () => this.beginRun(d),
      };
    };
    const menu = new Menu(
      this,
      'Paper Toss!',
      [option('easy'), option('medium'), option('hard')],
      {
        subtitle: State.hasEnergy(GAME_MIN_ENERGY.PaperToss)
          ? `Best of ${THROWS_PER_STAGE} per level · clear 2 levels · fail after ${MAX_MISSES + 1} misses`
          : `Too tired for even Easy — ${GAME_MIN_ENERGY.PaperToss} energy needed. Tuck ${State.data.petName || 'your pet'} into bed!`,
      },
    );
    menu.onClose = () => {
      this.menuOpen = false;
      this.ignoreClicksUntil = this.time.now + 250;
      // A pick that turned out unaffordable reopens the picker, so it is not a
      // dismissal — without this it would race the reopen and walk us outside.
      this.time.delayedCall(0, () => {
        if (this.mode === 'pick' && !this.reopeningPicker) this.leaveToPark();
      });
    };
  }

  private beginRun(difficulty: PaperTossDifficulty, data?: RestartData) {
    const levelIndex = data?.levelIndex ?? 0;
    const cost = paperTossEnergyCost(difficulty, levelIndex);
    if (!State.hasEnergy(cost)) {
      // Too tired for the pick (a stale menu row, or a retry after a nap-less
      // run): back to the picker, where the row is greyed out with the reason.
      this.mode = 'pick';
      this.menuOpen = false;
      this.reopeningPicker = true;
      this.ball.setVisible(false);
      this.statusText.setText('Pick a difficulty');
      this.time.delayedCall(0, () => this.openDifficultyMenu());
      return;
    }
    // Everything this run will play is paid for here — the throws themselves are
    // free, so a run is never cut short half-paid.
    State.spendEnergy(cost);
    this.difficulty = difficulty;
    this.levelIndex = levelIndex;
    this.stage = PAPER_TOSS_DIFFICULTY_STAGES[difficulty][this.levelIndex]!;
    this.baskets = data?.baskets ?? 0;
    this.roundCoins = data?.roundCoins ?? 0;
    this.stageThrows = 0;
    this.stageBaskets = 0;
    this.streak = 0;
    this.startStage(data?.seed);
    this.rulesText.setText(this.rulesLine());
    this.ball.setVisible(true);
    this.mode = 'aiming';
    this.newThrow(true);
    toast(
      this,
      this.cameras.main.width / 2,
      150,
      levelIndex >= 1 ? `-${cost} energy for the level` : `-${cost} energy for the run`,
      TINT.deep,
    );
  }

  // Small colour swatches: tint the paper ball; choice persists via registry.
  private buildSwatches() {
    const k = this.k;
    // Phones: the row goes below room for a two-line status (it wraps there),
    // and each swatch is spaced and padded to a 40 CSS px tap target.
    const rowY = k > 1 ? this.statusText.y + 58 * k : 80;
    const step = k > 1 ? 44 * k : 36;
    const size = 28 * k;
    const slop = Math.max(0, (40 * k - size) / 2);
    const label = this.add
      .text(this.statusText.x, rowY - 8 * k, 'Ball:', { ...FONT, fontSize: uiPx(13, k), color: TINT.soft })
      .setScrollFactor(0);
    if (k > 1) label.setOrigin(0, 0.5).setY(rowY);
    markAsUi(this, label);
    const current = (this.registry.get(BALL_TINT_KEY) as number | undefined) ?? BALL_TINTS[0];
    BALL_TINTS.forEach((tint, i) => {
      const s = this.add
        .rectangle(this.statusText.x + 62 * k + i * step, rowY, size, size, tint)
        .setRounded(size / 2)
        .setScrollFactor(0)
        .setDepth(30);
      if (k > 1) {
        s.setInteractive({
          hitArea: new Phaser.Geom.Rectangle(-slop, -slop, size + slop * 2, size + slop * 2),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          useHandCursor: true,
        });
      } else {
        s.setInteractive({ useHandCursor: true });
      }
      s.setStrokeStyle(2 * k, tint === current ? hue(TINT.deep) : hue(TINT.line));
      s.on('pointerdown', () => {
        this.registry.set(BALL_TINT_KEY, tint);
        this.ball.setTint(tint);
        this.swatches.forEach((sw, j) => sw.setStrokeStyle(2 * k, BALL_TINTS[j] === tint ? hue(TINT.deep) : hue(TINT.line)));
      });
      this.swatches.push(s);
    });
  }

  // One physics substep: integrate, then resolve plank / rim / mouth /
  // floor / bounds. Returns the throw's outcome, if it ended.
  private stepFlight(sdt: number): 'none' | 'basket' | 'miss' {
    this.vx += this.wind * WIND_INFLUENCE * sdt;
    this.vy += GRAVITY * sdt;
    this.ball.x += this.vx * sdt;
    this.ball.y += this.vy * sdt;
    this.ball.angle += this.vx * sdt * 0.5;

    // Bounce off obstacle planks (AABB, resolve the shallower axis).
    // A plank bounce marks the throw as a bank shot.
    for (const o of this.obstacles) {
      const hw = o.rect.width / 2 + BALL_R;
      const hh = o.rect.height / 2 + BALL_R;
      const dx = this.ball.x - o.rect.x;
      const dy = this.ball.y - o.rect.y;
      if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
        const px = hw - Math.abs(dx);
        const py = hh - Math.abs(dy);
        if (px < py) {
          this.ball.x += dx > 0 ? px : -px;
          this.vx = -this.vx * 0.55;
        } else {
          this.ball.y += dy > 0 ? py : -py;
          this.vy = -this.vy * 0.5;
          this.vx *= 0.85;
        }
        this.banked = true;
      }
    }

    // Rim physics: two rim knobs at the mouth edges deflect the ball, so
    // near-misses clip out (or rattle in) instead of ghosting through.
    const mouthY = this.bin.y - 36;
    for (const rx of [this.bin.x - 34, this.bin.x + 34]) {
      const dx = this.ball.x - rx;
      const dy = this.ball.y - mouthY;
      const d = Math.hypot(dx, dy);
      if (d < BALL_R + 6 && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        const dot = this.vx * nx + this.vy * ny;
        if (dot < 0) {
          this.vx = (this.vx - 2 * dot * nx) * 0.55;
          this.vy = (this.vy - 2 * dot * ny) * 0.55;
          const push = BALL_R + 6 - d;
          this.ball.x += nx * push;
          this.ball.y += ny * push;
          this.rimTouched = true;
          this.tweens.add({
            targets: this.bin,
            angle: { from: this.ball.x < this.bin.x ? -3 : 3, to: 0 },
            duration: 150,
          });
        }
      }
    }

    // Bin mouth: score when the ball drops through the opening between the rims.
    if (
      !this.scored &&
      this.vy > 0 &&
      Math.abs(this.ball.x - this.bin.x) < 23 &&
      Math.abs(this.ball.y - mouthY) < 14
    ) {
      return 'basket';
    }

    // Floor: a light paper ball hops up to twice before the throw dies —
    // a lucky hop through the mouth still counts.
    if (this.ball.y > GROUND_Y - 8 && this.vy > 0) {
      if (this.floorBounces < 2 && this.vy > 150) {
        this.floorBounces++;
        this.ball.y = GROUND_Y - 8;
        this.vy = -this.vy * 0.45;
        this.vx *= 0.7;
      } else {
        return 'miss';
      }
    }
    if (this.ball.x > 820 || this.ball.x < -20) return 'miss';
    return 'none';
  }

  // The drag vector saturates at MAX_DRAG px — that's full power.
  private clampDrag(dx: number, dy: number): { dx: number; dy: number; atMax: boolean } {
    const len = Math.hypot(dx, dy);
    if (len <= MAX_DRAG) return { dx, dy, atMax: false };
    const k = MAX_DRAG / len;
    return { dx: dx * k, dy: dy * k, atMax: true };
  }

  // Obstacle planks the ball bounces off. Count scales with the level and
  // positions re-randomise every throw; level 4's first plank oscillates.
  // A vertical entry corridor above the bin's mouth is ALWAYS kept clear
  // (≥25% of the obstacle band) so every layout is sinkable; a plank that
  // can't find a legal spot is dropped rather than allowed to block it.
  private buildObstacles() {
    this.obstacles.forEach((o) => o.rect.destroy());
    this.obstacles = [];
    const count = STAGES[this.stage - 1]!.obstacles;
    // Corridor half-width: 58px each side of the mouth (~116px ≈ 26% of the
    // ~450px band planks can cover). Level 4's bin creeps ±40px, so widen
    // the protected strip to cover everywhere the mouth can be.
    const corridorHalf = 72 + (this.stage === STAGES.length ? 40 : 0);
    const placed: { x: number; y: number }[] = [];
    for (let i = 0; i < count; i++) {
      const w = this.rng.between(70, 110);
      let x = 0;
      let y = 0;
      let ok = false;
      for (let tries = 0; tries < 30 && !ok; tries++) {
        x = this.rng.between(300, 640);
        y = this.rng.between(170, 400);
        // Keep planks spaced out AND out of the bin's entry corridor
        // (plank extent + ball radius must clear the protected strip).
        ok =
          Math.abs(x - this.binX) > corridorHalf + w / 2 + BALL_R &&
          !placed.some((p) => Math.abs(p.x - x) < 130 && Math.abs(p.y - y) < 70);
      }
      if (!ok) continue; // no legal spot — fewer planks beats a blocked bin
      placed.push({ x, y });
      const def: ObstacleDef = {
        x,
        y,
        w,
        h: 16,
        // First plank that actually lands is the level-4 mover.
        moveY:
          this.stage === STAGES.length && this.obstacles.length === 0
            ? { range: 90, speed: 1.7 }
            : undefined,
      };
      const rect = this.add
        .rectangle(def.x, def.y, def.w, def.h, 0xe8bfa0)
        .setRounded(Math.min(def.w, def.h) * 0.4)
        .setStrokeStyle(3, 0xb98a72)
        .setDepth(4);
      this.obstacles.push({ rect, def, phase: i * 1.3 });
    }
  }

  /** Walk out to the park, flushing the happiness batched over this stage. */
  private leaveToPark() {
    // Throws cheer the pet without persisting, so an unfinished stage still has
    // happiness owed. Bank it before the scene goes, or a closed tab loses it.
    State.save();
    this.scene.start('EastPark', { spawn: 'arcade' });
  }

  // Round over → leave straight away; mid-round → confirm first, since
  // leaving forfeits the round's remaining throws.
  private requestLeave() {
    if (this.mode === 'done' || this.mode === 'pick') {
      this.leaveToPark();
      return;
    }
    this.menuOpen = true;
    const menu = new Menu(
      this,
      'Leave Paper Toss?',
      [
        { label: 'Keep playing', onSelect: () => {} },
        { label: 'Back outside', onSelect: () => this.leaveToPark() },
      ],
      'The round ends here — coins earned are yours',
    );
    menu.onClose = () => {
      this.menuOpen = false;
      this.ignoreClicksUntil = this.time.now + 250;
    };
  }

  // (Re)start the current stage's RNG. Same seed → same sequence of wind,
  // bin positions and obstacle layouts, throw for throw.
  private startStage(seed?: string) {
    this.stageSeed = seed ?? Math.random().toString(36).slice(2, 10);
    this.rng = new Phaser.Math.RandomDataGenerator([this.stageSeed]);
  }

  private newThrow(_first = false) {
    this.mode = 'aiming';
    // Reset scale/alpha too — the basket tween shrinks and fades the ball.
    this.ball.setPosition(BALL_START.x, BALL_START.y).setVisible(true).setAlpha(1).setScale(1);

    // Fresh wind and a wandering bin every throw; both scale with the stage
    // and come from the stage's seeded RNG so retries replay the combo.
    const cfg = STAGES[this.stage - 1]!;
    this.wind = this.rng.between(-cfg.windMax, cfg.windMax);
    const configuredX = this.rng.between(cfg.binMin, cfg.binMax);
    this.binX = clampBasketX(cfg.binMin, configuredX, this.cameras.main.width, this.bin.displayWidth, BASKET_MARGIN);
    this.bin.x = this.binX;

    // Obstacles re-randomise every throw — placed AFTER the bin so they can
    // guarantee a clear entry corridor above its mouth.
    this.buildObstacles();

    this.drawWind();
    this.updateStatus();
  }

  private get windX() {
    const { width, height } = this.cameras.main;
    return width * (width > height ? 0.68 : 0.5);
  }

  private get windY() {
    const { width, height } = this.cameras.main;
    return width > height ? 12 * this.k : this.bandTop + 492;
  }

  private drawWind() {
    const windMax = STAGES[this.stage - 1]!.windMax;
    const strength = Math.abs(this.wind);
    const dir = this.wind >= 0 ? 1 : -1;
    const label = `Wind ${dir > 0 ? '→' : '←'} ${(strength / 100).toFixed(1)}`;
    // Strength tint stays readable on the snow floor thanks to the stroke.
    this.windText
      .setText(label)
      .setColor(strength > 180 ? TINT.alert : strength > 90 ? TINT.deep : TINT.leaf);
    this.windArrow.clear();
    // Phones scale the arrow with the (scaled) readout above it.
    const k = this.k;
    const len = ((strength / windMax) * 70 + 10) * k;
    const y = this.windY + 42 * k;
    const cx = this.windX;
    // Dark outline under a bright cyan shaft so the arrow pops on pale snow.
    this.windArrow.lineStyle(7 * k, hue(TINT.paper), 1);
    this.windArrow.lineBetween(cx - (dir * len) / 2, y, cx + (dir * len) / 2, y);
    this.windArrow.lineStyle(4 * k, 0x5b8fd8, 1);
    this.windArrow.lineBetween(cx - (dir * len) / 2, y, cx + (dir * len) / 2, y);
    const tipX = cx + (dir * len) / 2;
    this.windArrow.fillStyle(hue(TINT.paper), 1);
    this.windArrow.fillTriangle(tipX + dir * 12 * k, y, tipX - dir * 2 * k, y - 8 * k, tipX - dir * 2 * k, y + 8 * k);
    this.windArrow.fillStyle(0x5b8fd8, 1);
    this.windArrow.fillTriangle(tipX + dir * 10 * k, y, tipX, y - 6 * k, tipX, y + 6 * k);
  }

  private updateStatus() {
    const misses = this.stageThrows - this.stageBaskets;
    // Phones wrap this line, so separate the parts with dots there.
    const gap = this.k > 1 ? ' · ' : '   ';
    this.statusText.setText(
      `${DIFFICULTY_LABEL[this.difficulty]} · Level ${this.levelIndex + 1}/2${gap}Baskets: ${this.stageBaskets}/${BASKETS_TO_CLEAR}${gap}Misses: ${misses}/${MAX_MISSES + 1}${gap}Throws left: ${THROWS_PER_STAGE - this.stageThrows}`,
    );
  }

  private basket() {
    this.scored = true;
    this.baskets++;
    this.stageBaskets++;
    this.streak++;
    // The pet celebrates the bucket.
    this.thrower.stop();
    this.thrower.setTexture(petTextureKey(State.data.petSpecies, 'happy'));
    this.time.delayedCall(900, () => {
      this.thrower.play(petAnimKey(State.data.petSpecies, 'bounce'));
    });
    // Skill bonuses toned down with the lower base payout.
    const streakBonus = this.streak >= 3 ? 1 : 0;
    const swish = !this.rimTouched && !this.banked && this.floorBounces === 0;
    const earned =
      PAPER_TOSS_COINS_PER_BASKET[this.difficulty] +
      streakBonus +
      (swish ? 1 : 0) +
      (this.banked ? 1 : 0);
    const tags = [
      swish ? 'SWISH!' : '',
      this.banked ? 'BANK!' : '',
      streakBonus ? 'streak!' : '',
    ].filter(Boolean);
    State.addCoins(earned);
    this.roundCoins += earned;
    toast(this, this.bin.x, this.bin.y - 60, tags.length ? `+${earned} ${tags.join(' ')}` : `+${earned}`, TINT.deep);
    this.tweens.add({ targets: this.ball, y: this.bin.y, alpha: 0, scale: 0.6, duration: 200 });
    this.tweens.add({ targets: this.bin, angle: { from: -4, to: 0 }, duration: 250 });
    this.endThrow();
  }

  private miss() {
    this.streak = 0;
    toast(this, this.ball.x, this.ball.y - 20, 'miss', TINT.soft);
    // Whimper like Skip Rope — pet looks sad for a beat, then resumes bounce.
    this.thrower.stop();
    this.thrower.setTexture(petTextureKey(State.data.petSpecies, 'sad'));
    this.time.delayedCall(700, () => {
      if (this.thrower.active && this.mode !== 'done') {
        this.thrower.play(petAnimKey(State.data.petSpecies, 'bounce'));
      }
    });
    this.endThrow();
  }

  private endThrow() {
    this.mode = 'settling';
    this.stageThrows++;
    // The run's energy was paid at the start; a throw just cheers the pet, and
    // harder stages cheer more. Persist once at level clear/fail (not every throw).
    State.cheerFromPlay(PAPER_TOSS_HAPPINESS_PER_STAGE * this.stage, { persist: false });
    this.updateStatus();
    this.time.delayedCall(700, () => {
      const misses = this.stageThrows - this.stageBaskets;
      if (this.stageBaskets >= BASKETS_TO_CLEAR) this.stageCleared();
      else if (misses > MAX_MISSES || this.stageThrows >= THROWS_PER_STAGE) this.stageFailed();
      else this.newThrow();
    });
  }

  // Sink BASKETS_TO_CLEAR to advance; clearing both levels of the difficulty wins.
  private stageCleared() {
    // Flush the batched throw happiness, then pay the clear bonus.
    State.save();
    const clearCoins = PAPER_TOSS_LEVEL_CLEAR_COINS[this.difficulty];
    State.addCoins(clearCoins);
    this.roundCoins += clearCoins;
    toast(this, this.cameras.main.width / 2, 150, `+${clearCoins} level clear`, TINT.leaf);
    if (this.levelIndex >= 1) {
      this.gameWon();
      return;
    }
    this.levelIndex = 1;
    this.stage = PAPER_TOSS_DIFFICULTY_STAGES[this.difficulty][1]!;
    this.stageThrows = 0;
    this.stageBaskets = 0;
    this.startStage(); // new level, new combination
    toast(
      this,
      this.cameras.main.width / 2,
      180,
      `Level cleared! Level 2/2 — ${DIFFICULTY_LABEL[this.difficulty]}`,
      TINT.deep,
    );
    this.newThrow();
  }

  private updateBest() {
    if (this.baskets > State.data.bestPaperToss) {
      State.data.bestPaperToss = this.baskets;
      State.save();
    }
    this.bestText.setText(`Best: ${State.data.bestPaperToss}`);
  }

  // Shared end-of-run panel; primary button restarts (same stage on a fail,
  // stage 1 after a win).
  private endPanel(title: string, titleColor: string, primaryLabel: string, restartData: RestartData) {
    this.mode = 'done';
    // Single back control: the panel has its own [ Back outside ].
    this.backBtn.setVisible(false);
    this.updateBest();
    const cx = this.cameras.main.width / 2;
    const cy = this.cameras.main.height / 2;
    // Phones scale the card by s (k capped to the screen width); 1 on desktop.
    const s = panelScale(this.k, 460, this.cameras.main.width);
    // Depth above toasts (1500) so lingering "+SWISH!" text can't overlap
    // the buttons; interactive so clicks don't leak to the scene.
    const panel = this.add
      .rectangle(cx, cy, 460 * s, 236 * s, hue(TINT.paper), 0.98)
      .setRounded(26)
      .setStrokeStyle(4, hue(TINT.rose))
      .setScrollFactor(0)
      .setDepth(1600)
      .setInteractive();
    const heading = this.add
      .text(cx, cy - 68 * s, title, { ...FONT, fontSize: uiPx(22, s), color: titleColor })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    const summary = this.add
      .text(cx, cy - 22 * s, `${this.baskets} basket${this.baskets === 1 ? '' : 's'} this run · +${this.roundCoins} coins`, {
        ...FONT,
        fontSize: uiPx(16, s),
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    const best = this.add
      .text(cx, cy + 6 * s, `Best: ${State.data.bestPaperToss}`, { ...FONT, fontSize: panelPx(14, s, this.k), color: TINT.soft })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    const again = this.add
      .text(cx - 120 * s, cy + 68 * s, primaryLabel, {
        ...FONT,
        fontSize: uiPx(18, s),
        color: TINT.leaf,
        padding: { x: 10 * s, y: 8 * s },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    cardButton(again, this.k, 'go');
    const retryCost = restartData.difficulty
      ? paperTossEnergyCost(restartData.difficulty, restartData.levelIndex)
      : GAME_MIN_ENERGY.PaperToss;
    again.on('pointerdown', () => {
      if (!State.hasEnergy(retryCost)) {
        toast(this, cx, cy - 130 * s, tooTiredMessage(State.data.petName, retryCost), TINT.deep);
        return;
      }
      this.scene.restart(restartData);
    });
    const leave = this.add
      .text(cx + 135 * s, cy + 68 * s, 'Back outside', {
        ...FONT,
        fontSize: uiPx(18, s),
        color: TINT.deep,
        padding: { x: 10 * s, y: 8 * s },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1601);
    cardButton(leave, this.k, 'leave');

    leave.on('pointerdown', () => this.leaveToPark());
    markAsUi(this, panel, heading, summary, best, again, leave);
  }

  // Out of throws / too many misses — no participation coins on fail.
  private stageFailed() {
    State.save(); // persist the happiness batched over the attempt
    // The seed rides along so Try again replays the identical combination.
    this.endPanel(`Level ${this.levelIndex + 1} failed!`, TINT.alert, 'Try again', {
      difficulty: this.difficulty,
      levelIndex: this.levelIndex,
      // Drop baskets from this failed level so retries don't inflate best/run totals.
      baskets: this.baskets - this.stageBaskets,
      roundCoins: this.roundCoins,
      seed: this.stageSeed,
    });
  }

  private gameWon() {
    State.save();
    this.endPanel(`You cleared ${DIFFICULTY_LABEL[this.difficulty]}!`, TINT.deep, 'Play again', {});
  }

  update(time: number, deltaMs: number) {
    const dt = deltaMs / 1000;

    // Oscillating obstacles (level 4 variant)
    for (const o of this.obstacles) {
      if (o.def.moveY) {
        o.rect.y = o.def.y + Math.sin(time / 1000 * o.def.moveY.speed + o.phase) * (o.def.moveY.range / 2);
      }
    }

    // Wind streaks drift with the wind: direction, speed and length all
    // read the current wind so the blow is visible at a glance.
    for (const s of this.windStreaks) {
      s.rect.x += this.wind * WIND_INFLUENCE * dt;
      s.rect.displayWidth = 16 + Math.abs(this.wind) / 7;
      s.rect.y = s.baseY + Math.sin(time / 400 + s.seed) * 4;
      s.rect.setAlpha(this.mode === 'done' ? 0 : 0.1 + Math.min(0.22, Math.abs(this.wind) / 1800));
      if (s.rect.x > 830) s.rect.x -= 860;
      else if (s.rect.x < -30) s.rect.x += 860;
    }

    // Aim line while dragging — clamped at max power (line turns red).
    if (this.mode === 'aiming' && this.dragStart && this.input.activePointer.isDown) {
      const p = this.input.activePointer;
      const c = this.clampDrag(this.dragStart.x - p.x, this.dragStart.y - p.y);
      this.aimGfx.clear();
      this.aimGfx.lineStyle(3, c.atMax ? hue(TINT.alert) : hue(TINT.deep), 0.9);
      this.aimGfx.lineBetween(this.ball.x, this.ball.y, this.ball.x + c.dx, this.ball.y + c.dy);
      // Preview dots along the initial trajectory (without wind — part of the challenge)
      const pvx = c.dx * POWER;
      const pvy = Math.min(c.dy * POWER, 400);
      this.aimGfx.fillStyle(hue(TINT.deep), 0.45);
      for (let t = 0.08; t <= 0.4; t += 0.08) {
        const x = this.ball.x + pvx * t;
        const y = this.ball.y + pvy * t + 0.5 * GRAVITY * t * t;
        this.aimGfx.fillCircle(x, y, 3);
      }
    }

    // Level 4: the bin creeps side to side while you line up and throw.
    if (this.stage === STAGES.length && (this.mode === 'aiming' || this.mode === 'flying')) {
      this.bin.x = this.binX + Math.sin(time / 900) * 40;
    }

    if (this.mode === 'flying') {
      // Fading trail so the arc (and the wind bending it) is readable.
      this.trailTimer -= dt;
      if (this.trailTimer <= 0) {
        this.trailTimer = 0.04;
        const ghost = this.add
          .image(this.ball.x, this.ball.y, 'paperball')
          .setScale(0.7)
          .setAlpha(0.3)
          .setTint(this.ball.tintTopLeft)
          .setDepth(9);
        this.tweens.add({ targets: ghost, alpha: 0, scale: 0.3, duration: 250, onComplete: () => ghost.destroy() });
      }

      // Substep the physics so a fast ball can't tunnel through the rim,
      // the 24px mouth window, or a plank between two frames.
      const maxV = Math.max(Math.abs(this.vx), Math.abs(this.vy));
      const steps = Phaser.Math.Clamp(Math.ceil((maxV * dt) / 6), 1, 24);
      const sdt = dt / steps;
      for (let i = 0; i < steps; i++) {
        const outcome = this.stepFlight(sdt);
        if (outcome === 'basket') {
          this.basket();
          return;
        }
        if (outcome === 'miss') {
          this.miss();
          return;
        }
      }

      // Settle failsafes: a ball resting on a plank or dribbling on the
      // floor must still end the throw.
      this.flightTime += dt;
      if (Math.hypot(this.vx, this.vy) < 40) this.slowTime += dt;
      else this.slowTime = 0;
      if (this.flightTime > 7 || this.slowTime > 0.5) {
        this.miss();
        return;
      }
    }

    if (
      this.mode === 'done' &&
      (Phaser.Input.Keyboard.JustDown(this.keyE) || Phaser.Input.Keyboard.JustDown(this.keySpace))
    ) {
      this.leaveToPark();
    }
  }
}

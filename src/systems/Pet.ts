import Phaser from 'phaser';
import type { BedSpot } from './housePetActions';
import { State } from './GameState';
import { toast } from './UI';
import { NAMETAG_DEPTH, characterDepth } from './depth';
import { petAnimKey, petDrawScale, petTextureKey, type PetPose } from './pets';
import { petLine } from './petDialog';
import {
  ACCESSORIES,
  ACCESSORY_LAYOUT,
  accessoryDrawPose,
  accessoryWorldScale,
  type AccessoryId,
} from './accessories';
import { clampToMovementBounds, type MovementBounds } from './movementBounds';
import { multiplayerBridge } from './multiplayerBridge';
import { BODY_FONT, TINT } from '../ui/theme';

const UNDER_COVERS = 0.2;

/**
 * Companion that stays a short distance *behind* the player along their
 * recent travel direction — never glued to their side (which caused the
 * pet to flip in front/behind when the player stood still and flipped).
 */
export class Pet {
  sprite: Phaser.GameObjects.Sprite;
  private readonly nameLabel: Phaser.GameObjects.Text;
  private scene: Phaser.Scene;
  private followX: number;
  private followY: number;
  /** Unit vector pointing from player toward the pet's preferred slot (behind). */
  private trailX = 0;
  private trailY = 1;
  private facingLeft = false;
  private readonly ARRIVE = 4;
  private readonly FOLLOW_DIST = 46;
  private emotionUntil = 0;
  private accessorySprites: Phaser.GameObjects.Image[] = [];
  private accessoryIds: AccessoryId[] = [];
  /** When true, update() skips follow — used for bed tuck / scripted walks. */
  private holdFollow = false;
  /** Overrides the y-sorted depth while set (e.g. sleeping on top of a bed). */
  private depthPin: number | null = null;
  private labelPin: number | null = null;
  private breath: Phaser.Tweens.Tween | null = null;
  private readonly movementBounds: MovementBounds;

  /** Force the pet (and its accessories) to a fixed depth until unpinned. */
  pinDepth(depth: number) {
    this.depthPin = depth;
    this.sprite.setDepth(depth);
    this.syncAccessories();
  }

  /** Return to normal y-sorted depth. */
  unpinDepth() {
    this.depthPin = null;
  }

  private ownDepth() {
    return this.depthPin ?? characterDepth(this.sprite);
  }

  constructor(scene: Phaser.Scene, x: number, y: number, movementBounds?: MovementBounds) {
    this.scene = scene;
    this.sprite = scene.add
      .sprite(x, y, this.tex('idle1'))
      .setScale(petDrawScale(scene, this.species()));
    this.nameLabel = scene.add
      .text(x, y, State.data.petName || 'Pet', {
        fontFamily: BODY_FONT, fontStyle: 'bold',
        fontSize: '11px',
        color: TINT.white,
        stroke: TINT.ink,
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0);
    const world = movementBounds ?? scene.physics.world.bounds;
    this.movementBounds = { x: world.x, y: world.y, width: world.width, height: world.height };
    const start = this.confinedPoint(x, y);
    this.followX = start.x;
    this.followY = start.y;
    this.sprite.setPosition(start.x, start.y);
    this.sprite.setDepth(this.ownDepth());
    this.sprite.play(this.anim('bounce'));
    this.refreshAccessories();
    this.updateMood();
  }

  private species() {
    return State.data.petSpecies;
  }

  private tex(pose: PetPose) {
    return petTextureKey(this.species(), pose);
  }

  private anim(kind: 'bounce' | 'walk') {
    return petAnimKey(this.species(), kind);
  }

  private confinedPoint(x: number, y: number) {
    return clampToMovementBounds(
      { x, y },
      this.movementBounds,
      this.sprite.displayWidth / 2 + 2,
      this.sprite.displayHeight / 2 + 2,
    );
  }

  /** Rebuild equipped accessory overlays (call after equip changes). */
  refreshAccessories() {
    for (const img of this.accessorySprites) img.destroy();
    this.accessorySprites = [];
    this.accessoryIds = [];
    for (const id of State.equippedAccessoryIds()) {
      const def = ACCESSORIES[id];
      if (!def) continue;
      if (!this.scene.textures.exists(def.texture)) continue;
      const layout = ACCESSORY_LAYOUT[id];
      // 32×32 overlay canvas → pet display height (not pet texture scale).
      const scale = accessoryWorldScale(this.sprite.displayHeight, layout?.scale ?? 1);
      const img = this.scene.add
        .image(this.sprite.x, this.sprite.y, def.texture)
        .setScale(scale)
        .setFlipX(this.facingLeft);
      this.accessorySprites.push(img);
      this.accessoryIds.push(id);
    }
    this.syncAccessories();
  }

  /**
   * Vertical offset so clothes track walk-frame art (walk2 sits 1 native px
   * lower). Idle is a single still frame — no bounce offset.
   */
  private accessoryBobPx(): number {
    const key = this.sprite.anims.currentAnim?.key ?? '';
    if (!key.endsWith('-walk')) return 0;
    if (!this.sprite.anims.isPlaying) return 0;
    const frameIndex = this.sprite.anims.currentFrame?.index ?? 0;
    // Frame 1 (walk2) is the “down” art; match one native pixel in world space.
    return frameIndex % 2 === 1 ? this.sprite.scaleY : 0;
  }

  private syncAccessories() {
    const depth = this.ownDepth() + 1;
    const accessoryBob = this.accessoryBobPx();
    for (let i = 0; i < this.accessorySprites.length; i++) {
      const img = this.accessorySprites[i]!;
      const id = this.accessoryIds[i]!;
      const pose = accessoryDrawPose(
        id,
        this.sprite.displayHeight,
        this.species(),
        this.facingLeft,
      );
      img.setPosition(
        this.sprite.x + pose.offsetX,
        this.sprite.y + pose.offsetY + accessoryBob,
      );
      img.setScale(pose.scale);
      img.setFlipX(this.facingLeft);
      img.setDepth(depth);
      img.setVisible(this.sprite.visible);
      img.setAlpha(this.sprite.alpha);
    }
    this.nameLabel
      .setText(State.data.petName || 'Pet')
      .setPosition(this.sprite.x, this.labelPin ?? this.sprite.y + this.sprite.displayHeight / 2 + 1)
      .setDepth(NAMETAG_DEPTH + this.sprite.y / 10000)
      .setVisible(this.sprite.visible)
      .setAlpha(this.sprite.alpha);
  }

  /**
   * @param playerX player world x
   * @param playerY player world y
   * @param playerVx player velocity x (px/s)
   * @param playerVy player velocity y (px/s)
   */
  update(playerX: number, playerY: number, playerVx: number, playerVy: number) {
    if (this.holdFollow) {
      this.sprite.setDepth(this.ownDepth());
      this.syncAccessories();
      return;
    }
    const dt = Math.min(this.scene.game.loop.delta / 1000, 0.05);
    const prevX = this.sprite.x;
    const speed = Math.hypot(playerVx, playerVy);
    const moving = speed > 12;

    if (moving) {
      // Behind = opposite of travel direction. Ease so sharp turns don't yank.
      const behindX = -playerVx / speed;
      const behindY = -playerVy / speed;
      const turn = 1 - Math.exp(-5 * dt);
      this.trailX += (behindX - this.trailX) * turn;
      this.trailY += (behindY - this.trailY) * turn;
      const tlen = Math.hypot(this.trailX, this.trailY) || 1;
      this.trailX /= tlen;
      this.trailY /= tlen;
    }

    const desiredSlot = this.confinedPoint(
      playerX + this.trailX * this.FOLLOW_DIST,
      playerY + this.trailY * this.FOLLOW_DIST + 4,
    );
    const slotX = desiredSlot.x;
    const slotY = desiredSlot.y;

    const slotRate = moving ? 8 : 3.5;
    const slotT = 1 - Math.exp(-slotRate * dt);
    this.followX += (slotX - this.followX) * slotT;
    this.followY += (slotY - this.followY) * slotT;

    const dx = this.followX - this.sprite.x;
    const dy = this.followY - this.sprite.y;
    const dist = Math.hypot(dx, dy);

    let petMoving = false;
    if (dist > this.ARRIVE) {
      const base = moving ? 170 : 95;
      const boost = Phaser.Math.Clamp((dist - 50) * 2.2, 0, 160);
      const step = Math.min((base + boost) * dt, dist);
      this.sprite.x += (dx / dist) * step;
      this.sprite.y += (dy / dist) * step;
      petMoving = step > 0.35;
    } else {
      this.sprite.x = this.followX;
      this.sprite.y = this.followY;
    }
    const safe = this.confinedPoint(this.sprite.x, this.sprite.y);
    this.sprite.setPosition(safe.x, safe.y);

    this.sprite.setDepth(this.ownDepth());

    if (this.scene.time.now < this.emotionUntil) {
      this.syncAccessories();
      return;
    }

    const movedX = this.sprite.x - prevX;
    if (movedX < -1.0) this.facingLeft = true;
    else if (movedX > 1.0) this.facingLeft = false;
    this.sprite.setFlipX(this.facingLeft);

    // Walk while the player is moving (pet rides the follow slot) or while
    // catching up — otherwise it stays on bounce even when trotting along.
    if (petMoving || moving) {
      this.sprite.play(this.anim('walk'), true);
    } else {
      this.applyExpression();
    }
    this.syncAccessories();
  }

  /**
   * Idle face for the current needs: sad when hungry/unhappy, dozing when
   * out of energy, standing still otherwise (no idle bounce).
   */
  private applyExpression() {
    const expr = State.petExpression();
    if (expr === 'hungry' || expr === 'sad') {
      if (this.sprite.anims.isPlaying) this.sprite.stop();
      if (this.sprite.texture.key !== this.tex('sad')) this.sprite.setTexture(this.tex('sad'));
    } else if (expr === 'tired') {
      if (this.sprite.anims.isPlaying) this.sprite.stop();
      if (this.sprite.texture.key !== this.tex('sleep')) this.sprite.setTexture(this.tex('sleep'));
    } else {
      // Single-frame idle animation (standing still).
      this.sprite.play(this.anim('bounce'), true);
    }
  }

  updateMood() {
    if (this.scene.time.now < this.emotionUntil) return;
    this.applyExpression();
    this.syncAccessories();
  }

  /** The pet says something fitting its needs/personality. */
  speak() {
    const line = petLine();
    toast(this.scene, this.sprite.x, this.sprite.y - 30, line, TINT.ink);
    const expr = State.petExpression();
    if (expr === 'happy') {
      this.showEmotion('happy', 1000);
      this.emitHearts();
    } else if (expr === 'ok') {
      this.showEmotion('happy', 900);
    } else if (expr === 'hungry' || expr === 'sad') {
      // Keep the needy face locally and show it to nearby villagers.
      this.showEmotion('sad', 1200);
    } else if (expr === 'tired') {
      this.showEmotion('sleep', 1200);
    }
  }

  showEmotion(pose: Extract<PetPose, 'happy' | 'sleep' | 'jump' | 'sad'>, ms: number) {
    this.emotionUntil = this.scene.time.now + ms;
    this.sprite.stop();
    this.sprite.setTexture(this.tex(pose));
    this.syncAccessories();
    // Peers see the same face flash when you click / feed / tuck your pet.
    multiplayerBridge.petEmote(pose);
    this.scene.time.delayedCall(ms, () => {
      // Only clear if nothing newer replaced this flash.
      if (this.scene.time.now >= this.emotionUntil - 16) {
        multiplayerBridge.petEmote('');
      }
    });
  }

  /** Pause player-follow so the scene can script a walk / sleep. */
  pauseFollow() {
    this.holdFollow = true;
    this.emotionUntil = 0;
  }

  /** Resume following; snaps the follow slot to the current sprite. */
  resumeFollow() {
    this.holdFollow = false;
    this.followX = this.sprite.x;
    this.followY = this.sprite.y;
    this.emotionUntil = 0;
  }

  /** Walk to a world point while follow is paused. Plays walk, then idle/bounce. */
  walkTo(x: number, y: number, onArrive: () => void) {
    this.pauseFollow();
    const target = this.confinedPoint(x, y);
    x = target.x;
    y = target.y;
    const dist = Math.hypot(x - this.sprite.x, y - this.sprite.y);
    const duration = Phaser.Math.Clamp(dist * 6, 280, 1200);
    this.facingLeft = x < this.sprite.x;
    this.sprite.setFlipX(this.facingLeft);
    this.sprite.play(this.anim('walk'), true);
    this.scene.tweens.add({
      targets: this.sprite,
      x,
      y,
      duration,
      ease: 'Linear',
      onUpdate: () => {
        this.sprite.setDepth(this.ownDepth());
        this.syncAccessories();
      },
      onComplete: () => {
        this.sprite.stop();
        this.followX = x;
        this.followY = y;
        onArrive();
        this.syncAccessories();
      },
    });
  }

  hopTo(x: number, y: number, onLand: () => void) {
    const from = { x: this.sprite.x, y: this.sprite.y };
    const step = { t: 0 };
    this.sprite.stop();
    this.sprite.setTexture(this.tex('jump'));
    this.scene.tweens.add({
      targets: step,
      t: 1,
      duration: 340,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        this.sprite.setPosition(
          Phaser.Math.Linear(from.x, x, step.t),
          Phaser.Math.Linear(from.y, y, step.t) - Math.sin(step.t * Math.PI) * 22,
        );
        this.syncAccessories();
      },
      onComplete: () => {
        this.sprite.setPosition(x, y);
        onLand();
        this.syncAccessories();
      },
    });
  }

  napIn(spot: BedSpot, onAsleep: () => void) {
    this.pinDepth(spot.petDepth);
    this.hopTo(spot.x, spot.coverY + this.sprite.displayHeight * (UNDER_COVERS - 0.5), () => {
      this.labelPin = spot.labelY;
      this.showEmotion('sleep', 3200);
      const { scaleY } = this.sprite;
      this.breath = this.scene.tweens.add({
        targets: this.sprite,
        scaleY: scaleY * 1.04,
        duration: 700,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        onStop: () => this.sprite.setScale(this.sprite.scaleX, scaleY),
      });
      onAsleep();
    });
  }

  wakeTo(x: number, y: number, onAwake: () => void) {
    this.breath?.stop();
    this.breath = null;
    this.labelPin = null;
    const floor = this.confinedPoint(x, y);
    this.hopTo(floor.x, floor.y, () => {
      this.unpinDepth();
      onAwake();
    });
  }

  emitHearts() {
    for (let i = 0; i < 3; i++) {
      const h = this.scene.add
        .image(this.sprite.x + Phaser.Math.Between(-14, 14), this.sprite.y - 10, 'heart')
        .setDepth(1500);
      this.scene.tweens.add({
        targets: h,
        y: h.y - 40 - i * 8,
        alpha: 0,
        duration: 900 + i * 200,
        onComplete: () => h.destroy(),
      });
    }
  }

  celebrate(msg: string) {
    toast(this.scene, this.sprite.x, this.sprite.y - 24, msg, TINT.deep);
    this.showEmotion('happy', 1400);
    this.emitHearts();
  }
}

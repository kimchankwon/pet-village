import Phaser from 'phaser';
import { markAsUi } from './cameraZoom';
import { JOYSTICK_RADIUS, joystickCaptures, joystickCenter, sceneUiScale } from './hudLayout';

/**
 * Fixed on-screen joystick for touch play. Captures its own pointer, so a
 * second finger can still tap/interact elsewhere. Scenes read `vec` each
 * frame; it's zeroed when released.
 *
 * Placed by hudLayout (landscape: bottom-left; portrait: beside the HUD) and
 * sized by the UI scale so it stays thumb-sized on phones.
 */
export class Joystick {
  vec = { x: 0, y: 0 };
  private cx: number;
  private cy: number;
  /** Current radius in camera px (JOYSTICK_RADIUS × UI scale). */
  private radius: number;
  private base: Phaser.GameObjects.Arc | null = null;
  private thumb: Phaser.GameObjects.Arc | null = null;
  private pointerId: number | null = null;
  // Touch-only: on mouse-driven desktops the joystick would just be a
  // dead zone (and in the house it overlaps valid floor cells).
  private enabled: boolean;

  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const cam = scene.cameras.main;
    const k = sceneUiScale(scene.scale);
    this.radius = JOYSTICK_RADIUS * k;
    this.enabled = scene.sys.game.device.input.touch;
    const anchor = joystickCenter(cam.width, cam.height, k);
    this.cx = anchor.cx;
    this.cy = anchor.cy;
    if (!this.enabled) return;

    this.base = scene.add
      .circle(this.cx, this.cy, this.radius, 0x1a1a2e, 0.35)
      .setScrollFactor(0)
      .setDepth(1400)
      .setStrokeStyle(2 * k, 0xffffff, 0.25);
    this.thumb = scene.add
      .circle(this.cx, this.cy, 26 * k, 0xffffff, 0.4)
      .setScrollFactor(0)
      .setDepth(1401);
    markAsUi(scene, this.base, this.thumb);

    const relayout = () => {
      const c = scene.cameras.main;
      const scale = sceneUiScale(scene.scale);
      const next = joystickCenter(c.width, c.height, scale);
      this.radius = JOYSTICK_RADIUS * scale;
      this.base?.setRadius(this.radius).setStrokeStyle(2 * scale, 0xffffff, 0.25);
      this.thumb?.setRadius(26 * scale);
      this.cx = next.cx;
      this.cy = next.cy;
      this.base?.setPosition(this.cx, this.cy);
      if (this.pointerId === null) this.thumb?.setPosition(this.cx, this.cy);
    };
    scene.scale.on('resize', relayout);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.scale.off('resize', relayout);
    });

    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.pointerId !== null) return;
      // Claim touches only — mouse clicks (even on touch laptops) pass
      // through to normal click-to-walk / interact handling.
      if (!p.wasTouch) return;
      if (this.captures(p)) {
        this.pointerId = p.id;
        this.track(p);
      }
    });
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id === this.pointerId) this.track(p);
    });
    const end = (p: Phaser.Input.Pointer) => {
      if (p.id !== this.pointerId) return;
      this.pointerId = null;
      this.vec = { x: 0, y: 0 };
      this.thumb?.setPosition(this.cx, this.cy);
    };
    scene.input.on('pointerup', end);
    scene.input.on('pointerupoutside', end);
  }

  /** True while a pointer is captured by the joystick. */
  get active(): boolean {
    return this.pointerId !== null;
  }

  /** Whether this pointer belongs to (or lands on) the joystick. */
  owns(p: Phaser.Input.Pointer): boolean {
    if (p.id === this.pointerId) return true;
    if (!this.enabled || !p.wasTouch) return false;
    return this.captures(p);
  }

  private captures(p: Phaser.Input.Pointer): boolean {
    const cam = this.scene.cameras.main;
    return joystickCaptures(p.x, p.y, cam.width, cam.height, sceneUiScale(this.scene.scale));
  }

  private track(p: Phaser.Input.Pointer) {
    let dx = p.x - this.cx;
    let dy = p.y - this.cy;
    const d = Math.hypot(dx, dy);
    if (d > this.radius) {
      dx = (dx / d) * this.radius;
      dy = (dy / d) * this.radius;
    }
    this.thumb?.setPosition(this.cx + dx, this.cy + dy);
    this.vec = { x: dx / this.radius, y: dy / this.radius };
  }
}

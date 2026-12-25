import Phaser from 'phaser';
import { markAsUi } from './cameraZoom';
import { sceneView, type View } from './hudLayout';
import { Menu } from './UI';
import { playSound } from './audio';
import { hue, TINT } from '../ui/theme';

const DEPTH = 2100;

export class Overlay {
  readonly view: View;
  readonly root: Phaser.GameObjects.Container;
  onClose?: () => void;
  private readonly key?: Phaser.Input.Keyboard.Key;
  private closed = false;

  constructor(readonly scene: Phaser.Scene, dim = 0.45, private readonly dismissible = true) {
    this.view = sceneView(scene);
    const { w, h } = this.view;
    const shade = scene.add.rectangle(0, 0, w, h, hue(TINT.ink), dim).setOrigin(0).setInteractive();
    shade.on('pointerdown', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event?: Phaser.Types.Input.EventData) => {
      event?.stopPropagation();
      if (this.dismissible) this.close();
    });
    this.root = scene.add.container(0, 0, [shade]).setScrollFactor(0).setDepth(DEPTH);
    markAsUi(scene, this.root);
    Menu.track(this);
    this.key = scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC, false);
    this.key?.on('down', this.close, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.close());
  }

  add<T extends Phaser.GameObjects.GameObject>(thing: T): T {
    this.root.add(thing);
    return thing;
  }

  settle() {
    markAsUi(this.scene, this.root);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    playSound('close');
    this.key?.off('down', this.close, this);
    this.key?.reset();
    this.root.destroy();
    Menu.untrack(this);
    this.onClose?.();
  }
}

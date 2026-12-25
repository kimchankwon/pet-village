import type Phaser from 'phaser';
import { sliceArt } from './artwork';
import { makePenguin } from './penguin';

export * from './artwork';
export * from './backdrop';
export * from './ground';
export * from './penguin';

export function prepareArt(scene: Phaser.Scene) {
  sliceArt(scene);
  makePenguin(scene);
}

import Phaser from 'phaser';
import { prepareArt, preloadArt, preloadPenguin } from '../sprites';
import { State } from '../systems/GameState';
import { MINITEEN, miniteenTexPrefix } from '../systems/miniteen';
import { KIRBY_WALK_POSES, PET_SPECIES_LIST, petAnimKey, petTextureKey } from '../systems/pets';
import { BODY_FONT, gameFonts, HEAD_FONT, hue, TINT } from '../ui/theme';

const FONT_PATIENCE_MS = 2500;

class LoadingScreen {
  private readonly root: Phaser.GameObjects.Container;
  private readonly fill: Phaser.GameObjects.Rectangle;
  private readonly wide: number;

  constructor(scene: Phaser.Scene) {
    const { width, height } = scene.scale;
    this.wide = Math.min(320, width * 0.5);
    const title = scene.add.text(0, -46, 'Pet Village', { fontFamily: HEAD_FONT, fontSize: '44px', color: TINT.deep }).setOrigin(0.5);
    const note = scene.add.text(0, 2, 'Opening the village gates…', { fontFamily: BODY_FONT, fontSize: '17px', color: TINT.soft }).setOrigin(0.5);
    const track = scene.add.rectangle(0, 42, this.wide, 16, hue(TINT.rose)).setRounded(8);
    this.fill = scene.add.rectangle(-this.wide / 2, 42, 16, 16, hue(TINT.deep)).setOrigin(0, 0.5).setRounded(8);
    this.root = scene.add.container(width / 2, height / 2, [title, note, track, this.fill]);
  }

  progress(share: number) {
    this.fill.setSize(Math.max(16, this.wide * Phaser.Math.Clamp(share, 0, 1)), 16).setRounded(8);
  }

  destroy() {
    this.root.destroy(true);
  }
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    this.cameras.main.setBackgroundColor(TINT.paper);
    const screen = new LoadingScreen(this);
    this.load.on('progress', (share: number) => screen.progress(share));
    this.load.setPath(import.meta.env.BASE_URL);
    preloadArt(this);
    preloadPenguin(this);
  }

  create() {
    prepareArt(this);
    for (const { id } of PET_SPECIES_LIST) {
      this.anims.create({ key: petAnimKey(id, 'bounce'), frames: [{ key: petTextureKey(id, 'idle1') }], frameRate: 1, repeat: -1 });
      const steps = id === 'kirby' ? KIRBY_WALK_POSES : (['walk1', 'walk2'] as const);
      this.anims.create({
        key: petAnimKey(id, 'walk'),
        frames: steps.map((pose) => ({ key: petTextureKey(id, pose) })),
        frameRate: id === 'kirby' ? 12 : 6,
        repeat: -1,
      });
    }
    for (const prefix of ['cinna', 'bong', ...MINITEEN.map(({ id }) => miniteenTexPrefix(id))]) {
      this.anims.create({ key: `${prefix}-bounce`, frames: [{ key: `${prefix}-idle` }], frameRate: 1, repeat: -1 });
      this.anims.create({ key: `${prefix}-walk`, frames: [{ key: `${prefix}-walk1` }, { key: `${prefix}-walk2` }], frameRate: 7, repeat: -1 });
    }
    void Promise.race([gameFonts(), new Promise((resolve) => setTimeout(resolve, FONT_PATIENCE_MS))]).then(() =>
      this.scene.start(State.data.adopted && !this.registry.get('choosePet') ? 'Town' : 'Adopt'),
    );
  }
}

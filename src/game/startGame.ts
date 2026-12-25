import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { AdoptScene } from '../scenes/AdoptScene';
import { TownScene } from '../scenes/TownScene';
import { HouseScene } from '../scenes/HouseScene';
import { ShopScene } from '../scenes/ShopScene';
import { ClothesShopScene } from '../scenes/ClothesShopScene';
import { PaperTossScene } from '../scenes/PaperTossScene';
import { GetScene } from '../scenes/GetScene';
import { ShoreScene } from '../scenes/ShoreScene';
import { FishingScene } from '../scenes/FishingScene';
import { SkipRopeScene } from '../scenes/SkipRopeScene';
import { EastParkScene, WestParkScene } from '../scenes/ParkScene';
import { BumpScene } from '../scenes/BumpScene';
import { SledRunScene } from '../scenes/SledRunScene';
import { ExpeditionScene } from '../scenes/ExpeditionScene';
import { PetFlapScene } from '../scenes/PetFlapScene';
import { CafeBoardScene } from '../scenes/CafeBoardScene';
import { ShowScene } from '../scenes/ShowScene';
import { startAudio } from '../systems/audio';
import { State } from '../systems/GameState';
import { isTextEntryOpen, registerKeyboardCapture, syncKeyboardCapture } from '../systems/textEntry';
import { BASE_HEIGHT, BASE_WIDTH, designSizeForHost } from './viewport';
import { installFastCameraClear } from './fastCameraClear';
import { crispFactor, installCrispCanvas, installCrispText } from './crispCanvas';
import { TINT } from '../ui/theme';

function applyHostAspect(game: Phaser.Game, parent: HTMLElement, sharpen: (factor: number) => void) {
  const { width, height } = designSizeForHost(parent.clientWidth, parent.clientHeight);
  if (game.scale.width !== width || game.scale.height !== height) {
    game.scale.resize(width, height);
  }
  game.scale.displaySize.setAspectRatio(width / height);
  game.scale.refresh();
  sharpen(crispFactor(game.scale.displaySize.width, width, height, window.devicePixelRatio || 1));
}

export interface StartGameOptions {
  restoreTownPosition?: boolean;
  choosePet?: boolean;
}

export function startGame(parent: HTMLElement, options: StartGameOptions = {}): Phaser.Game {
  // Size matches the host aspect (expanded from 800×600). FIT then scales
  // uniformly to fill the host — no letterbox, no stretched pixels.
  installCrispText();
  startAudio();
  const initial = designSizeForHost(parent.clientWidth || BASE_WIDTH, parent.clientHeight || BASE_HEIGHT);
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: initial.width,
      height: initial.height,
    },
    render: { antialias: true, antialiasGL: false, mipmapFilter: 'LINEAR_MIPMAP_LINEAR', powerPreference: 'high-performance' },
    backgroundColor: TINT.blush,
    callbacks: {
      preBoot: (bootingGame) => {
        bootingGame.registry.set('restoreTownPosition', options.restoreTownPosition ?? true);
        bootingGame.registry.set('choosePet', options.choosePet ?? false);
      },
    },
    // Phaser's loader only tops up its download queue from scene UPDATE
    // ticks, which stop entirely while the tab is hidden/occluded (rAF is
    // suspended) — boot would stall after the first 32 files until the tab
    // is foregrounded. Issuing every file up front keeps the browser's own
    // network queue draining in the background.
    loader: { maxParallelDownloads: 400 },
    // Phaser provisions one pointer by default; joystick + two-finger
    // pinch + a spare tap need more than that.
    input: { activePointers: 4 },
    physics: {
      default: 'arcade',
      arcade: { debug: false },
    },
    scene: [
      BootScene,
      AdoptScene,
      TownScene,
      HouseScene,
      ShopScene,
      ClothesShopScene,
      PaperTossScene,
      GetScene,
      ShoreScene,
      FishingScene,
      SkipRopeScene,
      WestParkScene,
      EastParkScene,
      BumpScene,
      SledRunScene,
      ExpeditionScene,
      PetFlapScene,
      CafeBoardScene,
      ShowScene,
    ],
  });

  if (import.meta.env.DEV) {
    (window as Window & { __petVillageGame?: Phaser.Game }).__petVillageGame = game;
  }

  // Shell modals with a text field borrow the keyboard back from Phaser's
  // global key capture; the manager only exists once the game has booted.
  game.events.once(Phaser.Core.Events.READY, () => {
    registerKeyboardCapture(game.input.keyboard ?? null);
    // READY lands before the first frame is drawn.
    installFastCameraClear(game);
  });

  // Releasing the capture once is not enough: Phaser recomputes preventDefault
  // in addCapture/removeCapture, which every scene's addKey/createCursorKeys
  // calls — so a scene starting behind an open name field re-arms it mid-word.
  // Re-assert each frame, but only while a field is actually open.
  const keepKeyboardReleased = () => {
    if (isTextEntryOpen()) syncKeyboardCapture();
  };
  game.events.on(Phaser.Core.Events.PRE_STEP, keepKeyboardReleased);

  let sharpen: (factor: number) => void = () => undefined;
  const onResize = () => applyHostAspect(game, parent, sharpen);
  window.addEventListener('resize', onResize);
  game.events.once(Phaser.Core.Events.READY, () => {
    sharpen = installCrispCanvas(game);
    onResize();
  });
  queueMicrotask(onResize);

  // save() persists locally and arms the cloud debounce; flush fires it now.
  const persistNow = () => {
    State.save();
    State.flushCloud();
  };
  // beforeunload alone is unreliable (mobile backgrounding / tab kill never
  // fire it, and network sends during unload often die). visibilitychange →
  // hidden fires early — while the page can still deliver the cloud write —
  // and pagehide covers iOS Safari.
  const onHide = () => {
    if (document.visibilityState === 'hidden') {
      persistNow();
    } else {
      // Coming back: Phaser's clocks were suspended and the hide-flush
      // advanced lastSeen — apply the decay the hidden interval earned.
      State.reconcileElapsedDecay();
    }
  };
  window.addEventListener('beforeunload', persistNow);
  window.addEventListener('pagehide', persistNow);
  document.addEventListener('visibilitychange', onHide);
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    game.events.off(Phaser.Core.Events.PRE_STEP, keepKeyboardReleased);
    registerKeyboardCapture(null);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('beforeunload', persistNow);
    window.removeEventListener('pagehide', persistNow);
    document.removeEventListener('visibilitychange', onHide);
  });

  (window as unknown as { __game: Phaser.Game }).__game = game;
  return game;
}

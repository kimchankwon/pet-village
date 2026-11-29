import Phaser from 'phaser';
import { worldSceneSpawn } from '@pet-village/multiplayer-protocol';
import { configurePlayerPenguin, generateTextures, penguinDepthTarget } from '../sprites/pixelart';
import { State } from '../systems/GameState';
import { GAME_MIN_ENERGY, tooTiredMessage, type MiniGameKey } from '../systems/gameEnergy';
import { bottomButtons, HUD, Menu, Prompt, toast } from '../systems/UI';
import { Pet } from '../systems/Pet';
import { ClickMove } from '../systems/ClickMove';
import { characterDepth, propDepth } from '../systems/depth';
import { isInteractSuppressed, isPointerUiBlocked, isUiBlocked, requestLeave } from '../systems/nav';
import { Joystick } from '../systems/Joystick';
import { attachCameraZoom, type CameraZoom } from '../systems/cameraZoom';
import { clothesPetMenuOption } from '../systems/petClothesMenu';
import { feedPetMenuOption } from '../systems/petFeedMenu';
import { openInventoryMenu as showInventoryMenu } from '../systems/inventoryMenu';
import { openQuestMenu as showQuestMenu } from '../systems/questMenu';
import {
  LAMP_DISPLAY_H,
  placeGroundTile,
  PROP_DISPLAY_H,
  scalePropToHeight,
  SIGN_DISPLAY_H,
  TILE,
  TREE_DISPLAY_H,
} from '../systems/townMap';
import {
  BOOTH_DISPLAY_H,
  PARK_MAP_H,
  PARK_MAP_W,
  PARK_PATH_TY,
  PARK_WORLD_H,
  PARK_WORLD_W,
} from '../systems/parkMap';
import { updateInteractionHighlight } from '../systems/interactionHighlight';
import { MiniteenNpc } from '../systems/miniteen';
import {
  npcDefsForScene,
  rememberSceneNpcs,
  takeSceneNpcSnaps,
  type NpcSceneLocation,
} from '../systems/npcScenePresence';
import { addWorldBezel } from '../systems/worldBezel';
import { applyPenguinMotion, movementFacing, penguinTextureKey, type MovementFacing } from '../systems/movementFacing';
import { WorldMultiplayer } from '../systems/worldMultiplayer';

interface Interactable {
  x: number;
  y: number;
  radius: number;
  label: string;
  action: () => void;
  targets?: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[];
}

/** A playable attraction standing in the park. */
interface ParkBooth {
  /** Texture key for the booth/building art. */
  texture: string;
  /** Name shown on the floating sign. */
  label: string;
  /** Interact prompt. */
  prompt: string;
  /** Mini-game scene started on interact — typed, so its energy cost is known. */
  sceneKey: MiniGameKey;
  /** `spawn` id this park receives when that game exits back here. */
  spawnId: string;
  tx: number;
  ty: number;
  /** Target on-screen height for the Imagine booth sprite. */
  displayH: number;
  radius: number;
  /** Collider [w, h, yOffset]. */
  solid: [number, number, number?];
}

type Spot = {
  tex: string;
  tx: number;
  ty: number;
  displayH?: number;
  solid?: [number, number, number?];
};

interface ParkConfig {
  /** Phaser scene key. */
  key: string;
  /** Shown in the arrival toast. */
  displayName: string;
  /** Which park edge walks back to town. */
  exitEdge: 'east' | 'west';
  /** Town `spawn` id used on return. */
  townSpawn: 'west' | 'east';
  npcLocation: Extract<NpcSceneLocation, 'west-green' | 'east-green'>;
  booths: ParkBooth[];
  decor: Spot[];
}

/**
 * A small game park flanking town — Club Penguin-style hub like the shore,
 * but hosting the mini-game booths that used to crowd the town square.
 * Walk off the connecting path edge to return to town.
 */
export class ParkScene extends Phaser.Scene {
  private cfg: ParkConfig;
  private player!: Phaser.Physics.Arcade.Sprite;
  private pet!: Pet;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyI!: Phaser.Input.Keyboard.Key;
  private keyP!: Phaser.Input.Keyboard.Key;
  private keyQ!: Phaser.Input.Keyboard.Key;
  private keyEsc!: Phaser.Input.Keyboard.Key;
  private hud!: HUD;
  private prompt!: Prompt;
  private interactables: Interactable[] = [];
  private menuOpen = false;
  private facing: MovementFacing = 'down';
  private clickMove!: ClickMove;
  private joystick!: Joystick;
  private cameraZoom!: CameraZoom;
  private pointerHeld = false;
  private glowed: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[] = [];
  private ignoreClicksUntil = 0;
  private decoSolids: { x: number; y: number; w: number; h: number }[] = [];
  private boothImgs: { img: Phaser.GameObjects.Image; booth: ParkBooth }[] = [];
  private villagers: MiniteenNpc[] = [];
  private worldMultiplayer!: WorldMultiplayer;

  constructor(cfg: ParkConfig) {
    super(cfg.key);
    this.cfg = cfg;
  }

  create(data: { spawn?: string }) {
    generateTextures(this);
    this.interactables = [];
    this.menuOpen = false;
    this.ignoreClicksUntil = 0;
    this.boothImgs = [];
    this.villagers = [];

    this.physics.world.setBounds(0, 0, PARK_WORLD_W, PARK_WORLD_H);
    this.cameras.main.setBounds(0, 0, PARK_WORLD_W, PARK_WORLD_H);

    this.buildMap();
    const worldBounds = { x: 0, y: 0, width: PARK_WORLD_W, height: PARK_WORLD_H };
    addWorldBezel(this, worldBounds);

    // From town → just inside the connecting edge; from a game → by its booth.
    const fromBooth = this.cfg.booths.find((b) => b.spawnId === data?.spawn);
    const spawn = worldSceneSpawn(this.cfg.npcLocation, fromBooth?.spawnId);
    const sx = spawn.x;
    const sy = spawn.y;

    this.player = this.physics.add.sprite(sx, sy, 'penguin-down', 0);
    this.player.setCollideWorldBounds(true);
    configurePlayerPenguin(this.player);
    this.facing = 'down';

    this.pet = new Pet(this, sx - 30, sy + 10, worldBounds);
    this.pet.sprite.setInteractive({ useHandCursor: true });
    this.pet.sprite.on('pointerdown', () => {
      this.ignoreClicksUntil = this.time.now + 200;
      if (!this.menuOpen && !isUiBlocked()) this.pet.speak();
    });

    const savedNpcs = takeSceneNpcSnaps(this.cfg.npcLocation);
    this.villagers = npcDefsForScene(this.cfg.npcLocation).map((def, index) => {
      const waypoints = this.parkNpcWaypoints(index);
      const npc = new MiniteenNpc(this, def, index, waypoints);
      const saved = savedNpcs.find((snap) => snap.id === def.id);
      if (saved) npc.sprite.setPosition(saved.x, saved.y);
      return npc;
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      rememberSceneNpcs(this.cfg.npcLocation, this.villagers);
    });

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.buildColliders();

    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.wasd = kb.addKeys('W,A,S,D') as Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
    this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyI = kb.addKey(Phaser.Input.Keyboard.KeyCodes.I);
    this.keyP = kb.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.keyQ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.hud = new HUD(this);
    this.prompt = new Prompt(this);
    this.clickMove = new ClickMove(this);
    this.joystick = new Joystick(this);
    this.pointerHeld = false;
    this.worldMultiplayer = new WorldMultiplayer(this, {
      sceneId: this.cfg.npcLocation,
      localPlayer: this.player,
      pet: this.pet,
      depthFor: characterDepth,
      cancelLocalMovement: () => {
        this.pointerHeld = false;
        this.clickMove.clear();
        this.player.setVelocity(0, 0);
      },
      // Clicking a distant penguin walks you over there first.
      moveLocalTo: (x, y, quiet) => this.clickMove.setTarget(x, y, quiet),
      isLocalMoving: () => this.clickMove.target !== null,
    });

    bottomButtons(
      this,
      [
        { name: 'Inventory', short: 'Inv', key: 'I', onTap: () => { if (!this.menuOpen) this.openInventory(); } },
        { name: 'Pet', key: 'P', onTap: () => { if (!this.menuOpen) this.openPetMenu(); } },
        { name: 'Quest', key: 'Q', onTap: () => { if (!this.menuOpen) this.openQuests(); } },
        { name: 'Chat', key: 'T', onTap: () => { if (!this.menuOpen) this.worldMultiplayer.openChat(); } },
        { name: 'Moves', key: 'N', onTap: () => { if (!this.menuOpen) this.worldMultiplayer.openMovesMenu(); } },
      ],
      () => {
        this.ignoreClicksUntil = this.time.now + 150;
      },
    );

    this.cameraZoom = attachCameraZoom(this, {
      kind: 'hub',
      isBlocked: () => this.menuOpen || isUiBlocked(),
      joystick: this.joystick,
      onPinchStart: () => {
        this.pointerHeld = false;
        this.clickMove.clear();
      },
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.menuOpen || this.time.now < this.ignoreClicksUntil || pointer.button !== 0) return;
      // Typing a message: a click must not walk off, open a menu or change scene.
      if (isPointerUiBlocked() || isUiBlocked() || isInteractSuppressed()) return;
      if (this.joystick.owns(pointer) || this.cameraZoom.ownsPointer(pointer)) return;
      if (this.cameraZoom.isPinching()) return;
      // Clicking a booth enters its game when near; otherwise walk to it.
      for (const { img, booth } of this.boothImgs) {
        if (!img.getBounds().contains(pointer.worldX, pointer.worldY)) continue;
        const d = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          booth.tx * TILE,
          booth.ty * TILE,
        );
        if (d < booth.radius + 40) {
          this.clickMove.clear();
          this.enterGame(booth.sceneKey);
        } else {
          this.clickMove.setTarget(booth.tx * TILE, (booth.ty + 1.4) * TILE);
        }
        return;
      }
      const near = this.nearestInteractable();
      if (near) {
        const clickDist = Phaser.Math.Distance.Between(pointer.worldX, pointer.worldY, near.x, near.y);
        if (clickDist < near.radius + 20) {
          this.clickMove.clear();
          near.action();
          return;
        }
      }
      this.clickMove.setTarget(pointer.worldX, pointer.worldY);
      this.pointerHeld = true;
    });
    const endHold = () => {
      this.pointerHeld = false;
    };
    this.input.on('pointerup', endHold);
    this.input.on('pointerupoutside', endHold);

    this.time.addEvent({
      delay: 60_000,
      loop: true,
      callback: () => {
        State.tickDecay();
        this.hud.refresh();
        this.pet.updateMood();
      },
    });
    this.time.addEvent({ delay: 500, loop: true, callback: () => this.hud.refresh() });

    if (!fromBooth) {
      toast(this, sx, sy - 50, this.cfg.displayName + '!', '#a8e6cf');
    }
  }

  private buildMap() {
    for (let ty = 0; ty < PARK_MAP_H; ty++) {
      for (let tx = 0; tx < PARK_MAP_W; tx++) {
        placeGroundTile(this, tx, ty, 'tile-grass', -100);
      }
    }

    // Ice path across the park to the town edge + a small plaza pad.
    for (const ty of PARK_PATH_TY) {
      for (let tx = 0; tx < PARK_MAP_W; tx++) {
        placeGroundTile(this, tx, ty, 'tile-path', -99);
      }
    }
    for (let ty = 5; ty <= 6; ty++) {
      for (let tx = 3; tx < PARK_MAP_W - 3; tx++) {
        placeGroundTile(this, tx, ty, 'tile-plaza', -99);
      }
    }
    // Short stubs from the path up to each booth front.
    for (const booth of this.cfg.booths) {
      const tx = Math.round(booth.tx - 0.5);
      for (let ty = Math.round(booth.ty + 1.2); ty < PARK_PATH_TY[0]; ty++) {
        placeGroundTile(this, tx, ty, 'tile-path', -99);
        placeGroundTile(this, tx + 1, ty, 'tile-path', -99);
      }
    }

    for (const booth of this.cfg.booths) {
      const img = this.add.image(booth.tx * TILE, booth.ty * TILE, booth.texture);
      scalePropToHeight(img, booth.displayH);
      img.setDepth(propDepth(img, booth.ty * TILE + 20));
      this.boothImgs.push({ img, booth });
      this.add
        .text(booth.tx * TILE, booth.ty * TILE - img.displayHeight / 2 - 14, booth.label, {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#ffffff',
          stroke: '#1a1a2e',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(900);
      this.interactables.push({
        x: booth.tx * TILE,
        y: booth.ty * TILE + 24,
        radius: booth.radius,
        label: booth.prompt,
        action: () => this.enterGame(booth.sceneKey),
        targets: [img],
      });
    }

    // Signpost at the town-side edge so the way home is obvious.
    const signTx = this.cfg.exitEdge === 'east' ? PARK_MAP_W - 1.4 : 1.4;
    const sign = this.add.image(signTx * TILE, 6.2 * TILE, 'signpost');
    scalePropToHeight(sign, SIGN_DISPLAY_H);
    sign.setDepth(propDepth(sign, 6.2 * TILE + 12));
    this.add
      .text(signTx * TILE, 6.2 * TILE - sign.displayHeight / 2 - 10, this.cfg.exitEdge === 'east' ? 'Town →' : '← Town', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffe066',
        stroke: '#1a1a2e',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(900);
    this.decoSolids = [{ x: signTx * TILE, y: 6.2 * TILE + 12, w: 28, h: 18 }];

    this.scatterDecor();
  }

  private parkNpcWaypoints(index: number) {
    const shift = index * 0.6;
    return [
      { x: (4 + shift) * TILE, y: 10.2 * TILE },
      { x: (9 + shift) * TILE, y: 11.8 * TILE },
      { x: (14 - shift) * TILE, y: 9.6 * TILE },
      { x: (19 - shift) * TILE, y: 12.2 * TILE },
    ];
  }

  private scatterDecor() {
    for (const spot of this.cfg.decor) {
      const img = this.add.image(spot.tx * TILE, spot.ty * TILE, spot.tex);
      const displayH =
        spot.displayH ??
        (spot.tex === 'tree' ? TREE_DISPLAY_H : spot.tex === 'streetlamp' ? LAMP_DISPLAY_H : PROP_DISPLAY_H);
      scalePropToHeight(img, displayH);
      const footY = spot.solid ? spot.ty * TILE + (spot.solid[2] ?? 0) : spot.ty * TILE;
      img.setDepth(propDepth(img, footY));
      if (spot.solid) {
        const [sw, sh, oy = 0] = spot.solid;
        this.decoSolids.push({ x: spot.tx * TILE, y: spot.ty * TILE + oy, w: sw, h: sh });
      }
    }
  }

  private buildColliders() {
    const solids: Phaser.GameObjects.Rectangle[] = [];
    const addSolid = (x: number, y: number, w: number, h: number) => {
      const r = this.add.rectangle(x, y, w, h, 0x000000, 0);
      this.physics.add.existing(r, true);
      solids.push(r);
    };
    for (const booth of this.cfg.booths) {
      const [sw, sh, oy = 0] = booth.solid;
      addSolid(booth.tx * TILE, booth.ty * TILE + oy, sw, sh);
    }
    for (const s of this.decoSolids) addSolid(s.x, s.y, s.w, s.h);
    this.physics.add.collider(this.player, solids);
  }

  /** Start a mini-game — unless the pet is too tired for even its cheapest run. */
  private enterGame(sceneKey: MiniGameKey) {
    const cost = GAME_MIN_ENERGY[sceneKey];
    if (!State.hasEnergy(cost)) {
      toast(
        this,
        this.player.x,
        this.player.y - 56,
        tooTiredMessage(State.data.petName, cost),
        '#ffb3d1',
      );
      return;
    }
    this.scene.start(sceneKey);
  }

  private closeMenu() {
    this.menuOpen = false;
    this.ignoreClicksUntil = this.time.now + 250;
  }

  private openPetMenu() {
    this.menuOpen = true;
    const options = [
      {
        label: `Chat with ${State.data.petName}`,
        icon: this.pet.sprite.texture.key,
        onSelect: () => {
          this.pet.speak();
          this.closeMenu();
        },
      },
      feedPetMenuOption(this, this.pet, {
        closeMenu: () => this.closeMenu(),
        keepMenuOpen: () => {
          this.menuOpen = true;
        },
        emptyHint: 'no food — visit shop!',
        onFed: () => this.hud.refresh(),
        openParent: () => this.openPetMenu(),
      }),
      clothesPetMenuOption(this, this.pet, {
        closeMenu: () => this.closeMenu(),
        keepMenuOpen: () => {
          this.menuOpen = true;
        },
        openParent: () => this.openPetMenu(),
      }),
    ];
    const p = State.data.pet;
    const menu = new Menu(
      this,
      State.data.petName,
      options,
      `Food ${Math.round(p.hunger)} · Happy ${Math.round(p.happiness)} · Energy ${Math.round(p.energy)}`,
    );
    menu.onClose = () => this.closeMenu();
  }

  private openInventory() {
    if (this.menuOpen) return;
    this.menuOpen = true;
    showInventoryMenu(this, {
      closeMenu: () => this.closeMenu(),
      keepMenuOpen: () => {
        this.menuOpen = true;
      },
      pet: this.pet,
      onFed: () => this.hud.refresh(),
    });
  }

  private openQuests() {
    if (this.menuOpen) return;
    this.menuOpen = true;
    showQuestMenu(this, {
      closeMenu: () => this.closeMenu(),
      keepMenuOpen: () => {
        this.menuOpen = true;
      },
    });
  }

  private nearestInteractable(): Interactable | null {
    let best: Interactable | null = null;
    let bestDist = Infinity;
    for (const it of this.interactables) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, it.x, it.y);
      if (d < it.radius && d < bestDist) {
        best = it;
        bestDist = d;
      }
    }
    for (const npc of this.villagers) {
      if (!npc.canInteract()) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.sprite.x, npc.sprite.y);
      if (d < 55 && d < bestDist) {
        best = {
          x: npc.sprite.x,
          y: npc.sprite.y,
          radius: 55,
          label: `E / Space / click — Talk to ${npc.name}`,
          action: () => {
            this.menuOpen = true;
            npc.talk({
              onClose: () => {
                this.hud.refresh();
                this.closeMenu();
              },
              keepMenuOpen: () => {
                this.menuOpen = true;
              },
            });
          },
          targets: [npc.sprite],
        };
        bestDist = d;
      }
    }
    const remote = this.worldMultiplayer.getRemoteInteractable();
    if (remote) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, remote.x, remote.y);
      if (d < bestDist) best = remote;
    }
    return best;
  }

  private setHighlight(targets?: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[]) {
    this.glowed = updateInteractionHighlight(this.glowed, targets);
  }

  update() {
    if (!this.player) return;

    this.worldMultiplayer.applyCorrection();
    for (const npc of this.villagers) npc.update();

    const speed = 220;
    const uiOpen = this.menuOpen || isUiBlocked();
    let vx = 0;
    let vy = 0;
    if (!uiOpen) {
      if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -speed;
      else if (this.cursors.right.isDown || this.wasd.D.isDown) vx = speed;
      if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -speed;
      else if (this.cursors.down.isDown || this.wasd.S.isDown) vy = speed;
    }

    const j = this.joystick.vec;
    if (vx !== 0 || vy !== 0) {
      this.clickMove.clear();
    } else if (!uiOpen && (Math.abs(j.x) > 0.18 || Math.abs(j.y) > 0.18)) {
      this.clickMove.clear();
      vx = j.x * speed;
      vy = j.y * speed;
    } else if (!uiOpen) {
      const ap = this.input.activePointer;
      if (this.pointerHeld && ap.isDown && !this.joystick.active) {
        ap.updateWorldPoint(this.cameras.main);
        this.clickMove.setTarget(ap.worldX, ap.worldY, true);
      }
      const step = this.clickMove.step(this.player.x, this.player.y, speed);
      vx = step.vx;
      vy = step.vy;
    } else {
      this.clickMove.clear();
    }

    this.player.setVelocity(vx, vy);
    if (vx !== 0 && vy !== 0) this.player.body!.velocity.normalize().scale(speed);

    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      this.facing = movementFacing(vx, vy, this.facing);
    }
    applyPenguinMotion(this.player, this.facing, vx, moving);
    // Sort by the feet, not the sprite box: the dance sheet is a different size.
    this.player.setDepth(characterDepth(penguinDepthTarget(this.player)));
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    this.pet.update(this.player.x, this.player.y, body.velocity.x, body.velocity.y);
    this.worldMultiplayer.update(this.facing, moving, this.game.loop.delta);

    // Walk off the connecting-path edge → back to town.
    const onPathBand =
      this.player.y > (PARK_PATH_TY[0] - 0.4) * TILE &&
      this.player.y < (PARK_PATH_TY[1] + 1.4) * TILE;
    if (!uiOpen && onPathBand) {
      if (this.cfg.exitEdge === 'east' && this.player.x > PARK_WORLD_W - 36) {
        this.scene.start('Town', { spawn: this.cfg.townSpawn });
        return;
      }
      if (this.cfg.exitEdge === 'west' && this.player.x < 36) {
        this.scene.start('Town', { spawn: this.cfg.townSpawn });
        return;
      }
    }

    if (!uiOpen) {
      const best = this.nearestInteractable();
      this.setHighlight(best?.targets);
      if (best) {
        this.prompt.show(best.label, best.action);
        if (
          !isInteractSuppressed() &&
          (Phaser.Input.Keyboard.JustDown(this.keyE) ||
            Phaser.Input.Keyboard.JustDown(this.keySpace))
        ) {
          best.action();
        }
      } else {
        this.prompt.hide();
      }
    } else {
      this.prompt.hide();
      this.setHighlight(undefined);
    }

    // I owns player inventory; P owns pet care; Q owns the quest log.
    if (Phaser.Input.Keyboard.JustDown(this.keyI)) {
      if (this.menuOpen) Menu.closeTop();
      else if (!isUiBlocked()) this.openInventory();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keyP)) {
      if (this.menuOpen) Menu.closeTop();
      else if (!isUiBlocked()) this.openPetMenu();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keyQ)) {
      if (this.menuOpen) Menu.closeTop();
      else if (!isUiBlocked()) this.openQuests();
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyEsc) && !this.menuOpen && !isUiBlocked()) {
      requestLeave();
    }
  }
}

/** West Green — left of town: Skip Rope, the Bump arena, Sled Run and Pet Flap. */
export class WestParkScene extends ParkScene {
  constructor() {
    super({
      key: 'WestPark',
      displayName: 'The West Green',
      exitEdge: 'east',
      townSpawn: 'west',
      npcLocation: 'west-green',
      booths: [
        {
          texture: 'skiprope-booth',
          label: 'Skip Rope',
          prompt: 'E / Space / click — Play Skip Rope',
          sceneKey: 'SkipRope',
          spawnId: 'skiprope',
          tx: 5,
          ty: 3.4,
          displayH: BOOTH_DISPLAY_H,
          radius: 110,
          solid: [160, 100, 24],
        },
        {
          texture: 'bump-arena',
          label: 'Bump!',
          prompt: 'E / Space / click — Play Bump',
          sceneKey: 'Bump',
          spawnId: 'bump',
          tx: 12,
          ty: 3.4,
          displayH: BOOTH_DISPLAY_H,
          radius: 110,
          solid: [170, 100, 24],
        },
        {
          // Lower row, across the path from Bump. It returns you to Bump's
          // spawn: a new named spawn would need a server-side protocol change.
          texture: 'flap-booth',
          label: 'Pet Flap',
          prompt: 'E / Space / click — Play Pet Flap',
          sceneKey: 'PetFlap',
          spawnId: 'bump',
          tx: 12,
          ty: 12.2,
          displayH: 130,
          radius: 100,
          solid: [120, 70, 26],
        },
        {
          texture: 'sled-hill',
          label: 'Sled Run',
          prompt: 'E / Space / click — Play Sled Run',
          sceneKey: 'SledRun',
          spawnId: 'sled-run',
          tx: 19,
          ty: 3.4,
          displayH: BOOTH_DISPLAY_H,
          radius: 110,
          solid: [170, 100, 24],
        },
      ],
      decor: [
        { tex: 'tree', tx: 1.6, ty: 1.8, displayH: TREE_DISPLAY_H, solid: [48, 36, 22] },
        { tex: 'tree', tx: 22.2, ty: 13.2, displayH: TREE_DISPLAY_H, solid: [48, 36, 22] },
        { tex: 'tree', tx: 1.8, ty: 13, displayH: TREE_DISPLAY_H * 0.95, solid: [46, 34, 20] },
        { tex: 'bush', tx: 8.5, ty: 1.7, displayH: PROP_DISPLAY_H * 0.85, solid: [40, 24, 8] },
        { tex: 'bush', tx: 15.5, ty: 1.7, displayH: PROP_DISPLAY_H * 0.85, solid: [40, 24, 8] },
        { tex: 'wildflower', tx: 3.2, ty: 5.4, displayH: 48 },
        { tex: 'wildflower', tx: 9.2, ty: 13.6, displayH: 48 },
        { tex: 'bench', tx: 7.5, ty: 10.6, displayH: PROP_DISPLAY_H, solid: [90, 32, 8] },
        { tex: 'bench', tx: 16.5, ty: 10.6, displayH: PROP_DISPLAY_H, solid: [90, 32, 8] },
        { tex: 'streetlamp', tx: 10.5, ty: 6.2, displayH: LAMP_DISPLAY_H, solid: [22, 20, 28] },
        { tex: 'mushroom', tx: 4.2, ty: 14.2, displayH: 52 },
        { tex: 'stump', tx: 20.5, ty: 14, displayH: 70, solid: [36, 22, 4] },
        { tex: 'rock', tx: 21.5, ty: 5.8, displayH: PROP_DISPLAY_H * 0.85, solid: [40, 28, 6] },
      ],
    });
  }
}

/** East Green — right of town: Paper Toss, Get, and Expedition duels. */
export class EastParkScene extends ParkScene {
  constructor() {
    super({
      key: 'EastPark',
      displayName: 'The East Green',
      exitEdge: 'west',
      townSpawn: 'east',
      npcLocation: 'east-green',
      booths: [
        {
          texture: 'arcade',
          label: 'Paper Toss',
          prompt: 'E / Space / click — Play Paper Toss',
          sceneKey: 'PaperToss',
          spawnId: 'arcade',
          tx: 7,
          ty: 3.4,
          displayH: BOOTH_DISPLAY_H,
          radius: 110,
          solid: [150, 100, 24],
        },
        {
          texture: 'get-arcade',
          label: 'Get',
          prompt: 'E / Space / click — Play Get',
          sceneKey: 'Get',
          spawnId: 'get',
          tx: 16,
          ty: 3.4,
          displayH: BOOTH_DISPLAY_H,
          radius: 110,
          solid: [150, 100, 24],
        },
        {
          texture: 'expedition-booth',
          label: 'Expedition',
          prompt: 'E / Space / click — Start an Expedition',
          sceneKey: 'Expedition',
          spawnId: 'expedition',
          tx: 21,
          ty: 3.4,
          displayH: BOOTH_DISPLAY_H,
          radius: 110,
          solid: [150, 100, 24],
        },
      ],
      decor: [
        // Tree nudged right to clear the Expedition booth silhouette.
        { tex: 'tree', tx: 23.0, ty: 1.6, displayH: TREE_DISPLAY_H, solid: [48, 36, 22] },
        { tex: 'tree', tx: 2.2, ty: 13.2, displayH: TREE_DISPLAY_H, solid: [48, 36, 22] },
        { tex: 'tree', tx: 22, ty: 13, displayH: TREE_DISPLAY_H * 0.95, solid: [46, 34, 20] },
        { tex: 'bush', tx: 4.5, ty: 1.7, displayH: PROP_DISPLAY_H * 0.85, solid: [40, 24, 8] },
        { tex: 'bush', tx: 11.5, ty: 1.6, displayH: PROP_DISPLAY_H * 0.85, solid: [40, 24, 8] },
        { tex: 'bush', tx: 18.5, ty: 1.7, displayH: PROP_DISPLAY_H * 0.85, solid: [40, 24, 8] },
        { tex: 'wildflower', tx: 3.5, ty: 5.4, displayH: 48 },
        { tex: 'wildflower', tx: 12.5, ty: 5.3, displayH: 48 },
        { tex: 'wildflower', tx: 10.5, ty: 11.6, displayH: 48 },
        { tex: 'bench', tx: 7.5, ty: 10.6, displayH: PROP_DISPLAY_H, solid: [90, 32, 8] },
        { tex: 'bench', tx: 15.5, ty: 10.6, displayH: PROP_DISPLAY_H, solid: [90, 32, 8] },
        { tex: 'streetlamp', tx: 11.5, ty: 6.2, displayH: LAMP_DISPLAY_H, solid: [22, 20, 28] },
        // Barrel moved left so the third booth has path-side clearance.
        { tex: 'barrel', tx: 3.5, ty: 5.8, displayH: PROP_DISPLAY_H * 0.85, solid: [40, 34, 6] },
        { tex: 'rock', tx: 19.5, ty: 14, displayH: PROP_DISPLAY_H * 0.85, solid: [40, 28, 6] },
      ],
    });
  }
}

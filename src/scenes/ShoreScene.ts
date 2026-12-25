import Phaser from 'phaser';
import { worldSceneSpawn } from '@pet-village/multiplayer-protocol';
import { configurePlayerPenguin, layGround, prepareArt, penguinDepthTarget } from '../sprites';
import { State } from '../systems/GameState';
import { FISHING_ENERGY_PER_CAST, tooTiredMessage } from '../systems/gameEnergy';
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
import { openJournal } from '../systems/journal';
import { attachAmbience } from '../systems/ambience';
import { scatterFinds, type Pickable } from '../systems/forage';
import {
  DOCK_DISPLAY_H,
  SHORE_DOCK,
  SHORE_MAP_H,
  SHORE_MAP_W,
  SHORE_OCEAN_ROW,
  SHORE_WORLD_H,
  SHORE_WORLD_W,
} from '../systems/shoreMap';
import {
  scalePropToHeight,
  TILE,
} from '../systems/townMap';
import { MiniteenNpc } from '../systems/miniteen';
import { placeLabel, placeSpot, placeWaySign, rippleWater, type Spot } from '../systems/decor';
import { updateInteractionHighlight } from '../systems/interactionHighlight';
import { applyPenguinMotion, movementFacing, penguinTextureKey, type MovementFacing } from '../systems/movementFacing';
import { npcDefsForScene, rememberSceneNpcs, takeSceneNpcSnaps } from '../systems/npcScenePresence';
import { addWorldBezel } from '../systems/worldBezel';
import { fishingBaitCount, hasFishingBait } from '../systems/fishingRules';
import { WorldMultiplayer } from '../systems/worldMultiplayer';
import { TINT } from '../ui/theme';

interface Interactable {
  x: number;
  y: number;
  radius: number;
  label: string;
  action: () => void;
  targets?: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[];
}

/**
 * Outdoor coastal overworld — larger/scrollable, ocean along the south edge.
 * Reached from Town's south path; fishing spot on the dock starts FishingScene.
 */
export class ShoreScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private pet!: Pet;
  private npcs: MiniteenNpc[] = [];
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
  private lamps: { x: number; y: number }[] = [];
  private dockImg!: Phaser.GameObjects.Image;
  private worldMultiplayer!: WorldMultiplayer;

  constructor() {
    super('Shore');
  }

  create(data: { spawn?: 'town' | 'fishing' }) {
    prepareArt(this);
    this.interactables = [];
    this.menuOpen = false;
    this.ignoreClicksUntil = 0;
    this.npcs = [];

    this.physics.world.setBounds(0, 0, SHORE_WORLD_W, SHORE_WORLD_H);
    this.cameras.main.setBounds(0, 0, SHORE_WORLD_W, SHORE_WORLD_H);

    this.buildMap();
    const worldBounds = { x: 0, y: 0, width: SHORE_WORLD_W, height: SHORE_WORLD_H };
    addWorldBezel(this, worldBounds);

    // From town → top path; from fishing → near the dock.
    const spawn = worldSceneSpawn('shore', data?.spawn);
    const sx = spawn.x;
    const sy = spawn.y;

    this.player = this.physics.add.sprite(sx, sy, 'penguin-down', 0);
    this.player.setCollideWorldBounds(true);
    configurePlayerPenguin(this.player);

    this.pet = new Pet(this, sx - 30, sy + 10, worldBounds);
    this.pet.sprite.setInteractive({ useHandCursor: true });
    this.pet.sprite.on('pointerdown', () => {
      this.ignoreClicksUntil = this.time.now + 200;
      if (!this.menuOpen && !isUiBlocked()) this.pet.speak();
    });

    const shoreWaypoints = [
      [
        { x: 4 * TILE, y: 4.5 * TILE },
        { x: 6 * TILE, y: 6 * TILE },
        { x: 3.5 * TILE, y: 5.5 * TILE },
      ],
      [
        { x: 13 * TILE, y: 4.2 * TILE },
        { x: 15 * TILE, y: 5.8 * TILE },
        { x: 14 * TILE, y: 6.2 * TILE },
      ],
    ];
    const savedNpcs = takeSceneNpcSnaps('shore');
    this.npcs = npcDefsForScene('shore').map((def, index) => {
      const npc = new MiniteenNpc(this, def, index, shoreWaypoints[index] ?? shoreWaypoints[0]);
      const saved = savedNpcs.find((snap) => snap.id === def.id);
      if (saved) npc.sprite.setPosition(saved.x, saved.y);
      return npc;
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      rememberSceneNpcs('shore', this.npcs);
    });

    this.cameras.main.startFollow(this.player, false, 0.12, 0.12);
    this.buildColliders();
    scatterFinds(this, 'shore', this.interactables as Pickable[], this.decoSolids, () => this.hud.refresh());
    attachAmbience(this, 'shore', this.lamps);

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
      sceneId: 'shore',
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
        { name: 'Bag', icon: 'bag', key: 'I', onTap: () => { if (!this.menuOpen) this.openInventory(); } },
        { name: 'Pet', icon: 'paw', key: 'P', onTap: () => { if (!this.menuOpen) this.openPetMenu(); } },
        { name: 'Journal', icon: 'book', key: 'Q', onTap: () => { if (!this.menuOpen) this.openQuests(); } },
        { name: 'Chat', icon: 'chat', key: 'T', onTap: () => { if (!this.menuOpen) this.worldMultiplayer.openChat(); } },
        { name: 'Moves', icon: 'dance', key: 'N', onTap: () => { if (!this.menuOpen) this.worldMultiplayer.openMovesMenu(); } },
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
      if (this.dockImg.getBounds().contains(pointer.worldX, pointer.worldY)) {
        const d = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          SHORE_DOCK.tx * TILE,
          SHORE_DOCK.ty * TILE,
        );
        if (d < 140) {
          this.clickMove.clear();
          this.goFishing();
        } else {
          this.clickMove.setTarget(SHORE_DOCK.tx * TILE, (SHORE_DOCK.ty - 0.8) * TILE);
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

    // Gentle ocean shimmer — swap between two water tiles.

    if (data?.spawn !== 'fishing') {
      toast(this, sx, sy - 50, 'The shore!', TINT.leaf);
    }
  }

  private buildMap() {
    layGround(this, 'shore', SHORE_MAP_W, SHORE_MAP_H, [
      { kind: 'sand', has: (_tx, ty) => ty >= SHORE_OCEAN_ROW - 2 },
      { kind: 'sea', has: (_tx, ty) => ty >= SHORE_OCEAN_ROW },
      { kind: 'path', has: (tx, ty) => tx >= 11 && tx <= 13 && ty <= SHORE_OCEAN_ROW - 2 },
    ]);
    rippleWater(this, { x: 40, y: (SHORE_OCEAN_ROW + 0.6) * TILE, width: SHORE_WORLD_W - 100, height: 4 * TILE }, 12);

    this.dockImg = this.add.image(SHORE_DOCK.tx * TILE, SHORE_DOCK.ty * TILE, 'dock');
    scalePropToHeight(this.dockImg, DOCK_DISPLAY_H);
    this.dockImg.setDepth(propDepth(this.dockImg, SHORE_DOCK.ty * TILE + 10));
    placeLabel(this, this.dockImg.x, this.dockImg.y - this.dockImg.displayHeight / 2 - 12, 'Fishing dock');

    this.interactables.push({
      x: SHORE_DOCK.tx * TILE,
      y: SHORE_DOCK.ty * TILE,
      radius: 120,
      label: `E / Space / click: Go fishing · ${fishingBaitCount(State.data.inventory)} bait`,
      action: () => this.goFishing(),
      targets: [this.dockImg],
    });

    // North edge auto-returns to town (no interactable — walk off the path).
    this.decoSolids = [];
    placeWaySign(this, 14.4, 1.8, '↑ Town', this.decoSolids);
    this.scatterDecor();
  }

  private scatterDecor() {
    const spots: Spot[] = [
      { tex: 'tree', tx: 2, ty: 2.4, solid: [46, 34, 38] },
      { tex: 'pine', tx: 22, ty: 2.6, solid: [46, 34, 38] },
      { tex: 'palm', tx: 3.2, ty: 8.6, displayH: 120, solid: [30, 24, 48] },
      { tex: 'palm', tx: 20.8, ty: 8.7, displayH: 120, solid: [30, 24, 48], flip: true },
      { tex: 'bush', tx: 6.5, ty: 4.2, displayH: 44, solid: [40, 22, 10] },
      { tex: 'bush', tx: 17.5, ty: 4.3, displayH: 44, solid: [40, 22, 10] },
      { tex: 'wildflower', tx: 4.2, ty: 5.4, displayH: 40 },
      { tex: 'wildflower', tx: 19.5, ty: 5.6, displayH: 40 },
      { tex: 'rock', tx: 1.5, ty: 9.6, displayH: 42, solid: [40, 26, 8] },
      { tex: 'rock', tx: 22.6, ty: 9.6, displayH: 42, solid: [40, 26, 8] },
      { tex: 'bench', tx: 8.5, ty: 7.4, solid: [90, 28, 10] },
      { tex: 'bench', tx: 15.5, ty: 7.4, solid: [90, 28, 10] },
      { tex: 'streetlamp', tx: 9.8, ty: 6.2, solid: [22, 18, 32] },
      { tex: 'streetlamp', tx: 14.2, ty: 6.2, solid: [22, 18, 32] },
      { tex: 'barrel', tx: 9.4, ty: 9.3, displayH: 44, solid: [36, 28, 8] },
      { tex: 'crate', tx: 14.6, ty: 9.3, displayH: 44, solid: [40, 28, 8] },
      { tex: 'parasol', tx: 6.4, ty: 9.7, displayH: 78, solid: [24, 18, 32] },
      { tex: 'sandcastle', tx: 17.4, ty: 10, displayH: 46, solid: [44, 20, 12] },
      { tex: 'shell', tx: 4.8, ty: 10.4, displayH: 22 },
      { tex: 'starfish', tx: 19.2, ty: 10.5, displayH: 22 },
      { tex: 'conch', tx: 8, ty: 10.5, displayH: 22 },
      { tex: 'rowboat', tx: 18.8, ty: 12.9, displayH: 54 },
      { tex: 'lighthouse', tx: 3.4, ty: 12.4, displayH: 150 },
      { tex: 'campfire', tx: 5.2, ty: 7.2, displayH: 44, solid: [40, 20, 10] },
    ];
    this.lamps = [];
    for (const spot of spots) {
      const image = placeSpot(this, spot, this.decoSolids);
      if (['streetlamp', 'lighthouse', 'campfire'].includes(spot.tex)) this.lamps.push({ x: image.x, y: image.y - image.displayHeight * (spot.tex === 'campfire' ? 0 : 0.34) });
    }
  }

  private buildColliders() {
    const solids: Phaser.GameObjects.Rectangle[] = [];
    const addSolid = (x: number, y: number, w: number, h: number) => {
      const r = this.add.rectangle(x, y, w, h, 0x000000, 0);
      this.physics.add.existing(r, true);
      solids.push(r);
    };
    // Block walking into the ocean — a wall along the shoreline.
    addSolid(SHORE_WORLD_W / 2, SHORE_OCEAN_ROW * TILE + 8, SHORE_WORLD_W, 24);
    // Dock is walkable up to the edge but solid enough to feel planted.
    addSolid(SHORE_DOCK.tx * TILE, SHORE_DOCK.ty * TILE + 10, 160, 40);
    for (const s of this.decoSolids) addSolid(s.x, s.y, s.w, s.h);
    this.physics.add.collider(this.player, solids);
  }

  /** Start fishing — unless the pet is too tired to play. */
  private goFishing() {
    if (!hasFishingBait(State.data.inventory)) {
      toast(
        this,
        this.player.x,
        this.player.y - 56,
        'You need bait. Daniel sells it for 3 coins!',
        TINT.deep,
      );
      return;
    }
    if (!State.hasEnergy(FISHING_ENERGY_PER_CAST)) {
      toast(
        this,
        this.player.x,
        this.player.y - 56,
        tooTiredMessage(State.data.petName, FISHING_ENERGY_PER_CAST),
        TINT.deep,
      );
      return;
    }
    this.scene.start('Fishing');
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
        emptyHint: 'no food, try fishing!',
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
    openJournal(this, {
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
    for (const npc of this.npcs) {
      if (!npc.canInteract()) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.sprite.x, npc.sprite.y);
      if (d < 55 && d < bestDist) {
        best = {
          x: npc.sprite.x,
          y: npc.sprite.y,
          radius: 55,
          label: `E / Space / click: Talk to ${npc.name}`,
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

    for (const npc of this.npcs) npc.update();

    // Auto-return near the north path edge.
    if (!uiOpen && this.player.y < 36 && Math.abs(this.player.x - 12 * TILE) < 90) {
      this.scene.start('Town', { spawn: 'shore' });
      return;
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

    // I owns player inventory; P owns pet care; Q owns the journal.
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

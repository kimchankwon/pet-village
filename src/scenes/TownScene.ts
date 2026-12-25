import Phaser from 'phaser';
import {
  BONGBONGEE_TOWN,
  TOWN_ROSTER_SHIFT_MS,
  townRosterAt,
  worldSceneSpawn,
} from '@pet-village/multiplayer-protocol';
import { configurePlayerPenguin, layGround, prepareArt, penguinDepthTarget } from '../sprites';
import { State, WELCOME_KEY } from '../systems/GameState';
import { bottomButtons, HUD, Menu, Prompt, toast } from '../systems/UI';
import { Pet } from '../systems/Pet';
import { ClickMove } from '../systems/ClickMove';
import { characterDepth, propDepth } from '../systems/depth';
import { isInteractSuppressed, isPointerUiBlocked, isUiBlocked, requestLeave } from '../systems/nav';
import { Joystick } from '../systems/Joystick';
import { attachCameraZoom, type CameraZoom } from '../systems/cameraZoom';
import { BongbongeeNpc } from '../systems/BongbongeeNpc';
import { MiniteenRoster } from '../systems/MiniteenRoster';
import type { WandererNpc } from '../systems/WandererNpc';
import { clothesPetMenuOption } from '../systems/petClothesMenu';
import { feedPetMenuOption } from '../systems/petFeedMenu';
import { openInventoryMenu as showInventoryMenu } from '../systems/inventoryMenu';
import { openJournal, openNews, openPlans } from '../systems/journal';
import { attachAmbience } from '../systems/ambience';
import { scatterFinds, type Pickable } from '../systems/forage';
import { showFor } from '../village/show';
import {
  BUILDING_DISPLAY_H,
  FOUNTAIN_DISPLAY_H,
  scalePropToHeight,
  TILE,
  TOWN_MAP_H,
  TOWN_MAP_W,
  TOWN_WORLD_H,
  TOWN_WORLD_W,
  TREE_DISPLAY_H,
} from '../systems/townMap';
import { placeLabel, placeSpot, placeWaySign, type Spot } from '../systems/decor';
import { initialTownPosition } from '../systems/townPosition';
import { updateInteractionHighlight } from '../systems/interactionHighlight';
import { addWorldBezel } from '../systems/worldBezel';
import { applyPenguinMotion, movementFacing, penguinTextureKey, type MovementFacing } from '../systems/movementFacing';
import { multiplayerBridge, type RemoteNpc } from '../systems/multiplayerBridge';
import { partitionTownNpcSnapshot } from '../systems/networkNpcMotion';
import { WorldMultiplayer } from '../systems/worldMultiplayer';
import { TINT } from '../ui/theme';

/** Expanded ice town — Club Penguin square + Dream Land winter whimsy. */
const MAP_W = TOWN_MAP_W;
const MAP_H = TOWN_MAP_H;
const WORLD_W = TOWN_WORLD_W;
const WORLD_H = TOWN_WORLD_H;

/** Must stand this close to a building door to enter (scaled with big buildings). */
const BUILDING_RADIUS = 120;
const BUILDING_CLICK_NEAR = 160;

/** Building anchors (tile coords) — north of the ice plaza with room for large sprites. */
const HOUSE_POS = { tx: 16, ty: 4.6 };
const SHOP_POS = { tx: 26, ty: 5.0 };
const CAFE_POS = { tx: 6, ty: 5.0 };
const FOUNTAIN_POS = { tx: 16, ty: 11.5 };
const STAGE_POS = { tx: 24.4, ty: 18.4 };
const STAGE_DISPLAY_H = 150;
const BOARD_POS = { tx: 12.9, ty: 8.3 };

/** East/west game-park exits — ice path rows leading off both map edges. */
const PARK_GATE_TY = [10, 11] as const;

interface Interactable {
  x: number;
  y: number;
  radius: number;
  label: string;
  action: () => void;
  /** Sprites that get an outline glow while this is the active interactable. */
  targets?: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[];
}

export class TownScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private pet!: Pet;
  private npcs: WandererNpc[] = [];
  private bongbongee!: BongbongeeNpc;
  private miniteens!: MiniteenRoster;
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
  // Hold-to-move: while the walk pointer stays down, keep steering at it.
  private pointerHeld = false;
  private houseImg!: Phaser.GameObjects.Image;
  private shopImg!: Phaser.GameObjects.Image;
  private cafeImg!: Phaser.GameObjects.Image;
  private glowed: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[] = [];
  // Menu option clicks must not also trigger walk/interact underneath.
  private ignoreClicksUntil = 0;
  /** Solid hitboxes for outdoor décor (filled in scatterTownDecor). */
  private decoSolids: { x: number; y: number; w: number; h: number }[] = [];
  private lamps: { x: number; y: number }[] = [];
  private worldMultiplayer!: WorldMultiplayer;
  private unsubscribeNpcs?: () => void;
  private wasMoving = false;
  /** True while Town is driving villagers with local AI (no multiplayer roster). */
  private localTownNpcs = false;
  /** Clock shift index for {@link useLocalTownNpcs} roster rotation. */
  private localRosterShift = -1;

  constructor() {
    super('Town');
  }

  create(data: { spawn?: 'house' | 'shop' | 'cafe' | 'shore' | 'east' | 'west' }) {
    prepareArt(this);
    this.interactables = [];
    this.menuOpen = false;
    this.wasMoving = false;
    this.ignoreClicksUntil = 0;

    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);

    this.buildMap();
    const worldBounds = { x: 0, y: 0, width: WORLD_W, height: WORLD_H };
    addWorldBezel(this, worldBounds);

    // Restore the last durable Town pose only when the game host explicitly
    // marks this as a full application launch. Explicit entrances and
    // change-pet remounts must use their server-approved spawn.
    const restoreSavedPosition = this.registry.get('restoreTownPosition') === true;
    this.registry.set('restoreTownPosition', false);
    const restored = initialTownPosition(
      State.data.townPosition,
      data?.spawn !== undefined,
      restoreSavedPosition,
    );
    const approvedSpawn = worldSceneSpawn('town', data?.spawn);
    let sx = approvedSpawn.x;
    let sy = approvedSpawn.y;
    if (restored) {
      sx = restored.x;
      sy = restored.y;
    }

    const initialFacing = restored?.facing ?? 'down';
    const initialTexture = penguinTextureKey(initialFacing);
    this.player = this.physics.add.sprite(sx, sy, initialTexture, 0);
    this.player.setCollideWorldBounds(true);
    configurePlayerPenguin(this.player);
    this.facing = initialFacing;

    this.pet = new Pet(this, sx - 30, sy + 10, worldBounds);
    this.worldMultiplayer = new WorldMultiplayer(this, {
      sceneId: 'town',
      localPlayer: this.player,
      pet: this.pet,
      depthFor: characterDepth,
      cancelLocalMovement: () => {
        this.pointerHeld = false;
        this.clickMove?.clear();
        this.player.setVelocity(0, 0);
      },
      // Clicking a distant penguin walks you over there first.
      moveLocalTo: (x, y, quiet) => this.clickMove.setTarget(x, y, quiet),
      isLocalMoving: () => this.clickMove.target !== null,
    });
    // Tap/click your pet to hear what's on its mind.
    this.pet.sprite.setInteractive({ useHandCursor: true });
    this.pet.sprite.on('pointerdown', () => {
      this.ignoreClicksUntil = this.time.now + 200;
      if (!this.menuOpen && !isUiBlocked()) this.pet.speak();
    });

    // Multiplayer names the plaza points; sprites walk them locally.
    // Offline, subscribeNpcs falls back to the same clock-matched roster.
    // Same plaza route the multiplayer server uses (shared protocol constant).
    this.bongbongee = new BongbongeeNpc(
      this,
      BONGBONGEE_TOWN.waypoints.map(({ x, y }) => ({ x, y })),
    );
    this.bongbongee.setServerControlled();
    this.bongbongee.setServerPresent(false);
    this.npcs = [this.bongbongee];
    this.miniteens = new MiniteenRoster(this);
    this.unsubscribeNpcs = multiplayerBridge.subscribeNpcs((rows) => this.syncNpcs(rows));

    this.cameras.main.startFollow(this.player, false, 0.12, 0.12);

    this.buildColliders();
    scatterFinds(this, 'town', this.interactables as Pickable[], this.decoSolids, () => this.hud.refresh());
    attachAmbience(this, 'town', this.lamps);

    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.wasd = kb.addKeys('W,A,S,D') as Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
    this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyI = kb.addKey(Phaser.Input.Keyboard.KeyCodes.I);
    this.keyP = kb.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.keyQ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      State.rememberTownPosition({ x: this.player.x, y: this.player.y, facing: this.facing });
      State.persistTownPosition(true);
      this.unsubscribeNpcs?.();
      this.unsubscribeNpcs = undefined;
    });

    this.hud = new HUD(this);
    this.prompt = new Prompt(this);
    this.clickMove = new ClickMove(this);
    this.joystick = new Joystick(this);
    this.pointerHeld = false;

    // Always-reachable player inventory and pet care. (The game menu lives on the shell's
    // single top-bar Menu button — no duplicate button here.)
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

    // Club Penguin-style: click ground to walk; click a nearby interactable to use it.
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.menuOpen || this.time.now < this.ignoreClicksUntil || pointer.button !== 0) return;
      // Typing a message: a click must not walk off, open a menu or change scene.
      if (isPointerUiBlocked() || isUiBlocked() || isInteractSuppressed()) return;
      if (this.joystick.owns(pointer) || this.cameraZoom.ownsPointer(pointer)) return;
      if (this.cameraZoom.isPinching()) return;
      // Clicking anywhere on the house enters it when near; otherwise walk
      // to the door instead of into the walls.
      if (this.houseImg.getBounds().contains(pointer.worldX, pointer.worldY)) {
        const d = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          HOUSE_POS.tx * TILE,
          (HOUSE_POS.ty + 0.55) * TILE,
        );
        if (d < BUILDING_CLICK_NEAR) {
          this.clickMove.clear();
          this.scene.start('House');
        } else {
          this.clickMove.setTarget(HOUSE_POS.tx * TILE, (HOUSE_POS.ty + 2.8) * TILE);
        }
        return;
      }
      if (this.shopImg.getBounds().contains(pointer.worldX, pointer.worldY)) {
        const d = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          SHOP_POS.tx * TILE,
          (SHOP_POS.ty + 0.55) * TILE,
        );
        if (d < BUILDING_CLICK_NEAR) {
          this.clickMove.clear();
          this.scene.start('Shop');
        } else {
          this.clickMove.setTarget(SHOP_POS.tx * TILE, (SHOP_POS.ty + 2.8) * TILE);
        }
        return;
      }
      if (this.cafeImg.getBounds().contains(pointer.worldX, pointer.worldY)) {
        const d = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          CAFE_POS.tx * TILE,
          (CAFE_POS.ty + 0.55) * TILE,
        );
        if (d < BUILDING_CLICK_NEAR) {
          this.clickMove.clear();
          this.scene.start('ClothesShop');
        } else {
          this.clickMove.setTarget(CAFE_POS.tx * TILE, (CAFE_POS.ty + 2.8) * TILE);
        }
        return;
      }
      const near = this.nearestInteractable();
      if (near) {
        const clickDist = Phaser.Math.Distance.Between(pointer.worldX, pointer.worldY, near.x, near.y);
        // Click on/near the thing (or right on the player while in range) → interact.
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

    // Live tamagotchi tick: 1 minute of play = 1 minute of decay.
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

    if (!localStorage.getItem(WELCOME_KEY)) {
      localStorage.setItem(WELCOME_KEY, '1');
      toast(this, sx, sy - 70, `Welcome, ${State.data.petName}!`, TINT.deep);
    } else if (State.village.news !== State.village.day) {
      this.time.delayedCall(700, () => {
        if (!this.menuOpen && !isUiBlocked()) openNews(this, this.menuCallbacks());
      });
    }
  }

  private buildMap() {
    const between = (value: number, low: number, high: number) => value >= low && value <= high;
    const plaza = (tx: number, ty: number) => between(tx, 8, 24) && between(ty, 8, 15);
    const buildingPath = (tx: number, ty: number) =>
      between(ty, 6, 7) && [CAFE_POS.tx, HOUSE_POS.tx, SHOP_POS.tx].some((door) => between(tx, door - 1, door + 1));
    layGround(this, 'town', MAP_W, MAP_H, [
      { kind: 'snow', has: (_tx, ty) => ty <= 1 },
      {
        kind: 'path',
        has: (tx, ty) =>
          !plaza(tx, ty) && (between(ty, PARK_GATE_TY[0], PARK_GATE_TY[1]) || (between(tx, 15, 17) && ty >= 15) || buildingPath(tx, ty)),
      },
      { kind: 'paving', has: plaza },
    ]);

    // Player's house — north of the ice plaza (large Imagine sprite).
    const house = this.add.image(HOUSE_POS.tx * TILE, HOUSE_POS.ty * TILE, 'house');
    scalePropToHeight(house, BUILDING_DISPLAY_H);
    house.setDepth(propDepth(house, (HOUSE_POS.ty + 0.55) * TILE));
    this.houseImg = house;
    placeLabel(this, house.x, house.y - house.displayHeight / 2 - 12, 'My House');
    this.interactables.push({
      x: HOUSE_POS.tx * TILE,
      y: (HOUSE_POS.ty + 0.55) * TILE,
      radius: BUILDING_RADIUS,
      label: 'E / Space / click: Enter house',
      action: () => this.scene.start('House'),
      targets: [house],
    });

    // Daniel's shop — NE of the plaza (chimney puffs soft smoke).
    const shop = this.add.image(SHOP_POS.tx * TILE, SHOP_POS.ty * TILE, 'shop');
    scalePropToHeight(shop, BUILDING_DISPLAY_H);
    shop.setDepth(propDepth(shop, (SHOP_POS.ty + 0.55) * TILE));
    this.shopImg = shop;
    this.startShopChimneySmoke(shop);
    placeLabel(this, shop.x, shop.y - shop.displayHeight / 2 - 12, "Daniel's Shop");
    this.interactables.push({
      x: SHOP_POS.tx * TILE,
      y: (SHOP_POS.ty + 0.55) * TILE,
      radius: BUILDING_RADIUS,
      label: "E / Space / click: Enter Daniel's Shop",
      action: () => this.scene.start('Shop'),
      targets: [shop],
    });

    // Cafe Cinnamon — NW of the plaza.
    const cafe = this.add.image(CAFE_POS.tx * TILE, CAFE_POS.ty * TILE, 'cafe');
    scalePropToHeight(cafe, BUILDING_DISPLAY_H);
    cafe.setDepth(propDepth(cafe, (CAFE_POS.ty + 0.55) * TILE));
    this.cafeImg = cafe;
    placeLabel(this, cafe.x, cafe.y - cafe.displayHeight / 2 - 12, 'Cafe Cinnamon');
    this.interactables.push({
      x: CAFE_POS.tx * TILE,
      y: (CAFE_POS.ty + 0.55) * TILE,
      radius: BUILDING_RADIUS,
      label: 'E / Space / click: Enter Cafe Cinnamon',
      action: () => this.scene.start('ClothesShop'),
      targets: [cafe],
    });

    // Gate signs — parks east/west, shore south.
    this.decoSolids = [];
    for (const [tx, ty, words] of [
      [1.6, 9.2, '← West Green'],
      [30.4, 9.2, 'East Green →'],
      [18.4, 18.2, 'The Shore ↓'],
    ] as const) placeWaySign(this, tx, ty, words, this.decoSolids);
    this.scatterTownDecor();
  }

  private scatterTownDecor() {
    const tree = (tex: 'tree' | 'pine', tx: number, ty: number, size = 1): Spot => ({
      tex,
      tx,
      ty,
      displayH: TREE_DISPLAY_H * (tex === 'pine' ? 1.12 : 1) * size,
      solid: [46 * size, 34 * size, 38 * size],
    });
    const spots: Spot[] = [
      tree('tree', 1.8, 2.4),
      tree('pine', 30.4, 2.4),
      tree('pine', 2, 19.2),
      tree('tree', 30, 18.4),
      tree('pine', 10.4, 1.9, 0.95),
      tree('tree', 11.6, 2.3, 0.85),
      tree('pine', 21.6, 1.9, 0.95),
      tree('tree', 20.4, 2.4, 0.85),
      tree('pine', 0.9, 6.4, 0.9),
      tree('pine', 31, 6.6, 0.9),
      tree('tree', 13.2, 20.2, 0.85),
      { tex: 'bush', tx: 10.5, ty: 6.8, displayH: 44, solid: [40, 22, 10] },
      { tex: 'bush', tx: 21.5, ty: 6.7, displayH: 44, solid: [40, 22, 10] },
      { tex: 'bush', tx: 3.4, ty: 16.6, displayH: 44, solid: [40, 22, 10] },
      { tex: 'bush', tx: 28.8, ty: 15.6, displayH: 44, solid: [40, 22, 10] },
      { tex: 'topiary', tx: 14.1, ty: 6.9, displayH: 58, solid: [28, 20, 18] },
      { tex: 'topiary', tx: 4.1, ty: 6.9, displayH: 58, solid: [28, 20, 18] },
      { tex: 'topiary', tx: 28.2, ty: 6.9, displayH: 58, solid: [28, 20, 18] },
      { tex: 'wildflower', tx: 4.4, ty: 13.2, displayH: 40 },
      { tex: 'wildflower', tx: 27.8, ty: 12.8, displayH: 40 },
      { tex: 'wildflower', tx: 3.2, ty: 18, displayH: 38 },
      { tex: 'wildflower', tx: 12.4, ty: 17, displayH: 38 },
      { tex: 'wildflower', tx: 20.2, ty: 16.9, displayH: 38 },
      { tex: 'mushroom', tx: 9.6, ty: 20.4, displayH: 34 },
      { tex: 'mushroom', tx: 28.2, ty: 20.3, displayH: 34 },
      { tex: 'snowdrift', tx: 7.6, ty: 2.1, displayH: 40 },
      { tex: 'snowdrift', tx: 24.6, ty: 2.1, displayH: 40 },
      { tex: 'snowdrift', tx: 13.6, ty: 1.6, displayH: 34 },
      { tex: 'bench', tx: 11.2, ty: 9.6, solid: [90, 28, 10] },
      { tex: 'bench', tx: 20.8, ty: 9.5, solid: [90, 28, 10] },
      { tex: 'bench', tx: 11.2, ty: 14.4, solid: [90, 28, 10] },
      { tex: 'bench', tx: 20.8, ty: 14.3, solid: [90, 28, 10] },
      { tex: 'streetlamp', tx: 8.4, ty: 8.4, solid: [22, 18, 32] },
      { tex: 'streetlamp', tx: 23.6, ty: 8.4, solid: [22, 18, 32] },
      { tex: 'streetlamp', tx: 8.4, ty: 14.8, solid: [22, 18, 32] },
      { tex: 'streetlamp', tx: 23.6, ty: 14.8, solid: [22, 18, 32] },
      { tex: 'barrel', tx: 9.2, ty: 7.2, displayH: 44, solid: [36, 28, 8] },
      { tex: 'crate', tx: 22.8, ty: 7.2, displayH: 44, solid: [40, 28, 8] },
      { tex: 'mailbox', tx: 18.4, ty: 7.1, displayH: 47, solid: [28, 22, 12] },
      { tex: 'rock', tx: 2.6, ty: 13.6, displayH: 42, solid: [40, 26, 8] },
      { tex: 'rock', tx: 29.4, ty: 13.4, displayH: 42, solid: [40, 26, 8] },
      { tex: 'stump', tx: 4.6, ty: 20.4, displayH: 40, solid: [36, 20, 6] },
      { tex: 'fence', tx: 5.4, ty: 15.9, displayH: 38, solid: [70, 14, 12] },
      { tex: 'fence', tx: 26.6, ty: 15.9, displayH: 38, solid: [70, 14, 12] },
      { tex: 'picnic', tx: 6.6, ty: 18.6, displayH: 66 },
      { tex: 'swing', tx: 10.6, ty: 18.4, displayH: 84, solid: [84, 22, 34] },
      { tex: 'balloons', tx: 21.2, ty: 17.7, displayH: 70 },
      { tex: 'balloons', tx: 27.6, ty: 17.7, displayH: 70 },
    ];
    this.lamps = [];
    for (const spot of spots) {
      const image = placeSpot(this, spot, this.decoSolids);
      if (spot.tex === 'streetlamp') this.lamps.push({ x: image.x, y: image.y - image.displayHeight * 0.34 });
    }
    for (const image of [this.houseImg, this.shopImg, this.cafeImg]) this.lamps.push({ x: image.x, y: image.y + image.displayHeight * 0.16 });

    const fountain = placeSpot(
      this,
      { tex: 'fountain', ...FOUNTAIN_POS, displayH: FOUNTAIN_DISPLAY_H, solid: [110, 60, 24] },
      this.decoSolids,
    );
    this.startFountainRipples(fountain.x, fountain.y, fountain.depth);
    const stage = placeSpot(this, { tex: 'stage', ...STAGE_POS, displayH: STAGE_DISPLAY_H, solid: [200, 90, 18] }, this.decoSolids);
    const show = showFor();
    if (show.concert) placeLabel(this, stage.x, stage.y - stage.displayHeight / 2 - 12, 'Concert today!');
    this.lamps.push({ x: stage.x, y: stage.y });
    this.interactables.push({
      x: stage.x,
      y: stage.y + 70,
      radius: 110,
      label: `E / Space / click: ${show.concert ? 'Join the Lantern Concert' : 'Watch the rehearsal'}`,
      action: () => this.scene.start('Show'),
      targets: [stage],
    });
    const board = placeSpot(this, { tex: 'noticeboard', ...BOARD_POS, displayH: 62, solid: [60, 18, 20] }, this.decoSolids);
    this.interactables.push({
      x: board.x,
      y: board.y + 30,
      radius: 62,
      label: "E / Space / click: Read today's plans",
      action: () => openPlans(this, this.menuCallbacks(), false),
      targets: [board],
    });
  }

  /**
   * Soft smoke rising from Daniel’s shop chimney.
   * Imagine shop art: brick chimney sits on the viewer’s-right roof peak
   * (~+22% width, ~−42% height from sprite center).
   */
  private startShopChimneySmoke(shop: Phaser.GameObjects.Image) {
    if (!this.textures.exists('smoke')) return;
    const chimneyX = shop.x + shop.displayWidth * 0.22;
    const chimneyY = shop.y - shop.displayHeight * 0.42;
    const depth = propDepth(shop, (SHOP_POS.ty + 0.55) * TILE) + 2;

    const puff = () => {
      if (!this.sys.isActive()) return;
      const s = this.add
        .image(chimneyX + Phaser.Math.Between(-2, 2), chimneyY, 'smoke')
        .setScale(0.55)
        .setAlpha(0.6)
        .setDepth(depth);
      this.tweens.add({
        targets: s,
        y: chimneyY - Phaser.Math.Between(32, 52),
        x: chimneyX + Phaser.Math.Between(-6, 12),
        alpha: 0,
        scale: 1.2,
        duration: Phaser.Math.Between(1600, 2400),
        ease: 'Sine.easeOut',
        onComplete: () => s.destroy(),
      });
    };

    puff();
    this.time.addEvent({ delay: 700, loop: true, callback: puff });
  }

  /** Occasional water ripples above the plaza fountain. */
  private startFountainRipples(fx: number, fy: number, footY: number) {
    if (!this.textures.exists('ripple')) return;
    const depth = footY + 1;
    const splash = () => {
      if (!this.sys.isActive()) return;
      const r = this.add
        .image(fx + Phaser.Math.Between(-6, 6), fy - 10, 'ripple')
        .setScale(0.45)
        .setAlpha(0.65)
        .setDepth(depth);
      this.tweens.add({
        targets: r,
        scale: 1.05,
        alpha: 0,
        y: fy - 18,
        duration: 900,
        ease: 'Quad.easeOut',
        onComplete: () => r.destroy(),
      });
    };
    splash();
    this.time.addEvent({
      delay: Phaser.Math.Between(1400, 2200),
      loop: true,
      callback: splash,
    });
  }

  private buildColliders() {
    const solids: Phaser.GameObjects.Rectangle[] = [];
    const addSolid = (x: number, y: number, w: number, h: number) => {
      const r = this.add.rectangle(x, y, w, h, 0x000000, 0);
      this.physics.add.existing(r, true);
      solids.push(r);
    };
    // Large Imagine buildings — wide base colliders under the snow-capped roofs.
    addSolid(HOUSE_POS.tx * TILE, (HOUSE_POS.ty + 0.55) * TILE, 210, 110);
    addSolid(SHOP_POS.tx * TILE, (SHOP_POS.ty + 0.55) * TILE, 220, 110);
    addSolid(CAFE_POS.tx * TILE, (CAFE_POS.ty + 0.55) * TILE, 210, 110);
    for (const s of this.decoSolids) addSolid(s.x, s.y, s.w, s.h);
    this.physics.add.collider(this.player, solids);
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
        emptyHint: 'no food, visit shop!',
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

  private menuCallbacks() {
    return {
      closeMenu: () => {
        this.hud.refresh();
        this.closeMenu();
      },
      keepMenuOpen: () => {
        this.menuOpen = true;
      },
    };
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
    // Moving NPCs — use live positions.
    const allNpcs: WandererNpc[] = [...this.npcs, ...this.miniteens.list()];
    for (const npc of allNpcs) {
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
              onClose: () => this.closeMenu(),
              keepMenuOpen: () => {
                this.menuOpen = true;
              },
              onAccessoriesChanged: () => {
                this.pet.refreshAccessories();
                this.hud.refresh();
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

  // Lightweight tint on whatever the player can currently interact with.
  private setHighlight(targets?: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[]) {
    this.glowed = updateInteractionHighlight(this.glowed, targets);
  }

  private syncNpcs(rows: RemoteNpc[]) {
    // Empty list = multiplayer has never delivered a roster (guest, offline, or
    // first frame). Keep Town populated with the same clock roster the server
    // uses. A non-empty list is who is out and which plaza point they walk to.
    // The sprites walk those points on the frame clock; we do not follow poses.
    if (rows.length === 0) {
      this.useLocalTownNpcs();
      return;
    }
    this.localTownNpcs = false;
    const { bongbongee, miniteens } = partitionTownNpcSnapshot(rows);
    if (bongbongee) this.bongbongee.setNetworkRoute(bongbongee);
    else this.bongbongee.setServerPresent(false);
    this.miniteens.sync(miniteens);
  }

  /** Solo / offline plaza: Bongbongee + the current Town shift, local AI. */
  private useLocalTownNpcs() {
    const now = Date.now();
    const shift = Math.floor(Math.max(now, 0) / TOWN_ROSTER_SHIFT_MS);
    if (this.localTownNpcs && this.miniteens.isLocalMode() && this.localRosterShift === shift) {
      return;
    }
    this.localTownNpcs = true;
    this.localRosterShift = shift;
    this.bongbongee.setLocalControl(true);
    this.miniteens.syncLocal(townRosterAt(now));
  }

  update() {
    if (!this.player) return;

    this.worldMultiplayer.applyCorrection();

    const speed = 220;
    // The shell (React) menu blocks input via nav; treat it like a menu.
    const uiOpen = this.menuOpen || isUiBlocked();
    let vx = 0;
    let vy = 0;
    if (!uiOpen) {
      if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -speed;
      else if (this.cursors.right.isDown || this.wasd.D.isDown) vx = speed;
      if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -speed;
      else if (this.cursors.down.isDown || this.wasd.S.isDown) vy = speed;
    }

    // Priority: keyboard > joystick > click/hold-to-move.
    const j = this.joystick.vec;
    if (vx !== 0 || vy !== 0) {
      this.clickMove.clear();
    } else if (!uiOpen && (Math.abs(j.x) > 0.18 || Math.abs(j.y) > 0.18)) {
      this.clickMove.clear();
      vx = j.x * speed;
      vy = j.y * speed;
    } else if (!uiOpen) {
      // Holding the pointer down keeps steering toward it as it moves.
      const ap = this.input.activePointer;
      if (this.pointerHeld && ap.isDown && !this.joystick.active) {
        // LoL-style held move: re-derive the world point under the pointer
        // every frame — worldX/Y go stale as the camera scrolls while the
        // pointer sits still, which made the player drift in the swipe
        // direction instead of walking to the held spot.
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
    State.rememberTownPosition({ x: this.player.x, y: this.player.y, facing: this.facing });
    if (this.wasMoving && !moving) {
      this.time.delayedCall(100, () => State.persistTownPosition());
    }
    this.wasMoving = moving;
    this.worldMultiplayer.update(this.facing, moving, this.game.loop.delta);
    for (const npc of this.npcs) npc.update();
    // Solo roster advances on the same 90s clock as the multiplayer server.
    if (this.localTownNpcs) this.useLocalTownNpcs();
    this.miniteens.update();

    // Walk off the south ice road → shore (no interact prompt needed).
    if (
      !uiOpen &&
      this.player.y > WORLD_H - 52 &&
      this.player.x > 14.5 * TILE &&
      this.player.x < 17.5 * TILE
    ) {
      this.scene.start('Shore', { spawn: 'town' });
      return;
    }

    // Walk off the east/west ice roads → the game parks.
    const onGateBand =
      this.player.y > PARK_GATE_TY[0] * TILE && this.player.y < (PARK_GATE_TY[1] + 1) * TILE;
    if (!uiOpen && onGateBand) {
      if (this.player.x < 36) {
        this.scene.start('WestPark', { spawn: 'town' });
        return;
      }
      if (this.player.x > WORLD_W - 36) {
        this.scene.start('EastPark', { spawn: 'town' });
        return;
      }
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

    if (Phaser.Input.Keyboard.JustDown(this.keyEsc) && !this.menuOpen && !isUiBlocked()) {
      // Respect the brief suppress window so ESC closing a dialogue does not
      // immediately open the shell menu. The React shell owns the game menu.
      requestLeave();
    }
  }
}

import Phaser from 'phaser';
import { worldSceneSpawn } from '@pet-village/multiplayer-protocol';
import { configurePlayerPenguin, layRoom, prepareArt } from '../sprites';
import { State, ITEMS, type ItemDef } from '../systems/GameState';
import { bottomButtons, HUD, Menu, Prompt, toast } from '../systems/UI';
import { Pet } from '../systems/Pet';
import { clothesPetMenuOption } from '../systems/petClothesMenu';
import { feedPetMenuOption } from '../systems/petFeedMenu';
import { openInventoryMenu as showInventoryMenu } from '../systems/inventoryMenu';
import { openJournal } from '../systems/journal';
import { playSound, setMood } from '../systems/audio';
import { ClickMove } from '../systems/ClickMove';
import { feetDepth } from '../systems/depth';
import { placeRoomProps } from '../systems/decor';
import { placeDoorMat } from '../systems/doorMat';
import { isInteractSuppressed, isPointerUiBlocked, isUiBlocked } from '../systems/nav';
import { Joystick } from '../systems/Joystick';
import { attachCameraZoom, markAsUi, type CameraZoom } from '../systems/cameraZoom';
import { addRoomHint } from '../systems/roomHint';
import { updateInteractionHighlight } from '../systems/interactionHighlight';
import { addWorldBezel } from '../systems/worldBezel';
import { applyPenguinMotion, movementFacing, penguinTextureKey, type MovementFacing } from '../systems/movementFacing';
import { WorldMultiplayer } from '../systems/worldMultiplayer';
import { TINT } from '../ui/theme';
import { happeningOn } from '../village/calendar';

const TILE = 48;
const COLS = 12;
const ROWS = 9;
const ROOM_Y = 90;
const WALL_ROWS = 2;

// Daniel's shop interior: browse the counter, buy things, head back out.
export class ShopScene extends Phaser.Scene {
  private roomX = 0;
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
  private clickMove!: ClickMove;
  private joystick!: Joystick;
  private cameraZoom!: CameraZoom;
  private pointerHeld = false;
  private menuOpen = false;
  private facing: MovementFacing = 'up';
  private bunny!: Phaser.GameObjects.Image;
  private doorCenterX = 0;
  private doorCenterY = 0;
  private glowed: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[] = [];
  private ignoreClicksUntil = 0;
  private worldMultiplayer!: WorldMultiplayer;

  constructor() {
    super('Shop');
  }

  create() {
    prepareArt(this);
    setMood('indoors');
    playSound('door');
    this.roomX = (this.cameras.main.width - COLS * TILE) / 2;
    this.menuOpen = false;
    this.pointerHeld = false;
    this.ignoreClicksUntil = 0;

    layRoom(this, 'shop', this.roomX, ROOM_Y, COLS, ROWS, WALL_ROWS);
    addWorldBezel(this, { x: this.roomX, y: ROOM_Y, width: COLS * TILE, height: ROWS * TILE });
    const door = placeDoorMat(this, this.roomX, ROOM_Y, COLS, ROWS);
    this.doorCenterX = door.centerX;
    this.doorCenterY = door.centerY;

    placeRoomProps(this, this.roomX, ROOM_Y, [
      ['window', 3, 1, 62],
      ['wall-art', 6, 0.95, 44],
      ['window', 9, 1, 62],
      ['shop-shelf', 1.5, 2.5, 92],
      ['shop-shelf', 10.5, 2.5, 92],
      ['item-plant', 1.4, 5.5, 58],
      ['item-lamp', 10.6, 5.5, 66],
      ['item-lightstick', 10.5, 4, 48],
      ['shop-counter', 6, 3.5, 74],
    ]);
    this.bunny = this.add
      .image(this.roomX + 6 * TILE, ROOM_Y + 2.55 * TILE, 'bunny')
      .setScale(1.4);
    this.bunny.setDepth(this.bunny.y);

    const shopHint = addRoomHint(this, {
      desktop: "Daniel's Shop · E / Space / tap Daniel to browse · ESC / door to leave",
      touch: "Daniel's Shop",
    });
    markAsUi(this, shopHint);

    const approvedSpawn = worldSceneSpawn('daniels-shop');
    const px = this.roomX + approvedSpawn.x;
    const py = approvedSpawn.y; // ON the mat
    this.player = this.physics.add.sprite(px, py, 'penguin-up', 0);
    configurePlayerPenguin(this.player);
    const b = this.player.body as Phaser.Physics.Arcade.Body;
    const playerBounds = new Phaser.Geom.Rectangle(
      this.roomX,
      ROOM_Y + WALL_ROWS * TILE - 20,
      COLS * TILE,
      (ROWS - WALL_ROWS) * TILE + 20,
    );
    b.setBoundsRectangle(playerBounds);
    this.player.setCollideWorldBounds(true);
    this.facing = 'up';

    this.pet = new Pet(this, px - 30, py + 10, playerBounds);
    // Tap/click your pet to hear what's on its mind.
    this.pet.sprite.setInteractive({ useHandCursor: true });
    this.pet.sprite.on('pointerdown', () => {
      this.ignoreClicksUntil = this.time.now + 200;
      if (!this.menuOpen && !isUiBlocked()) this.pet.speak();
    });

    // Solid fixtures: the counter (and displays) block walking, so you
    // browse from the customer side instead of phasing through Daniel.
    const solids: Phaser.GameObjects.Rectangle[] = [];
    const addSolid = (x: number, y: number, w: number, h: number) => {
      const r = this.add.rectangle(x, y, w, h, 0x000000, 0);
      this.physics.add.existing(r, true);
      solids.push(r);
    };
    addSolid(this.roomX + 6 * TILE, ROOM_Y + 3.5 * TILE + 6, 4 * TILE + 12, 34); // counter
    addSolid(this.roomX + 1.5 * TILE, ROOM_Y + 2.8 * TILE, 44, 30); // left shelf
    addSolid(this.roomX + 10.5 * TILE, ROOM_Y + 2.8 * TILE, 44, 30); // right shelf
    addSolid(this.roomX + 1.5 * TILE, ROOM_Y + 5.6 * TILE, 36, 26); // plant
    addSolid(this.roomX + 10.5 * TILE, ROOM_Y + 5.6 * TILE, 36, 26); // lamp
    addSolid(this.roomX + 10.5 * TILE, ROOM_Y + 4.1 * TILE, 30, 24); // lightstick display
    this.physics.add.collider(this.player, solids);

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
    this.worldMultiplayer = new WorldMultiplayer(this, {
      sceneId: 'daniels-shop',
      localPlayer: this.player,
      pet: this.pet,
      networkOffsetX: this.roomX,
      cancelLocalMovement: () => {
        this.pointerHeld = false;
        this.clickMove.clear();
        this.player.setVelocity(0, 0);
      },
      // Clicking a distant penguin walks you over there first.
      moveLocalTo: (x, y, quiet) => this.clickMove.setTarget(x, y, quiet),
      isLocalMoving: () => this.clickMove.target !== null,
    });

    // Player inventory and pet care — the game menu lives in the shell.
    bottomButtons(
      this,
      [
        { name: 'Bag', icon: 'bag', key: 'I', onTap: () => this.openInventory() },
        { name: 'Pet', icon: 'paw', key: 'P', onTap: () => this.openPetMenu() },
        { name: 'Journal', icon: 'book', key: 'Q', onTap: () => this.openQuests() },
        { name: 'Chat', icon: 'chat', key: 'T', onTap: () => { if (!this.menuOpen) this.worldMultiplayer.openChat(); } },
        { name: 'Moves', icon: 'dance', key: 'N', onTap: () => { if (!this.menuOpen) this.worldMultiplayer.openMovesMenu(); } },
      ],
      () => {
        this.ignoreClicksUntil = this.time.now + 150;
      },
    );

    this.cameras.main.setBounds(this.roomX - TILE / 2, 0, COLS * TILE + TILE, ROOM_Y + ROWS * TILE + 18);
    this.cameras.main.startFollow(this.player, false, 0.12, 0.12);
    this.cameraZoom = attachCameraZoom(this, {
      kind: 'hub',
      isBlocked: () => this.menuOpen || isUiBlocked(),
      joystick: this.joystick,
      onPinchStart: () => {
        this.pointerHeld = false;
        this.clickMove.clear();
      },
    });

    // Same live tamagotchi tick as everywhere else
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

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.menuOpen || this.time.now < this.ignoreClicksUntil || pointer.button !== 0) return;
      // Typing a message: a click must not walk off, open a menu or change scene.
      if (isPointerUiBlocked() || isUiBlocked() || isInteractSuppressed()) return;
      if (this.joystick.owns(pointer) || this.cameraZoom.ownsPointer(pointer)) return;
      if (this.cameraZoom.isPinching()) return;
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
  }

  private nearestInteractable(): {
    x: number;
    y: number;
    radius: number;
    label: string;
    action: () => void;
    targets?: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[];
  } | null {
    const nearBunny =
      Phaser.Math.Distance.Between(this.player.x, this.player.y, this.bunny.x, this.bunny.y + 40) < 90;
    if (nearBunny) {
      return {
        x: this.bunny.x,
        y: this.bunny.y,
        radius: 90,
        label: 'E / Space / click: Talk to Daniel',
        action: () => this.openShop(),
        targets: [this.bunny],
      };
    }
    if (
      Phaser.Math.Distance.Between(this.player.x, this.player.y, this.doorCenterX, this.doorCenterY) < 55
    ) {
      return {
        x: this.doorCenterX,
        y: this.doorCenterY,
        radius: 55,
        label: 'E / Space / click: Leave shop',
        action: () => this.scene.start('Town', { spawn: 'shop' }),
      };
    }
    // Pet care lives on the bottom [ Pet · P ] button — no proximity interaction.
    return this.worldMultiplayer.getRemoteInteractable();
  }

  private setHighlight(targets?: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[]) {
    this.glowed = updateInteractionHighlight(this.glowed, targets);
  }

  private closeMenu() {
    this.menuOpen = false;
    this.ignoreClicksUntil = this.time.now + 250;
  }

  private openShop() {
    this.menuOpen = true;
    const foodCount = shopItems('food').length;
    const baitCount = shopItems('bait').length;
    const furnitureCount = shopItems('furniture').length;
    const menu = new Menu(
      this,
      "Daniel's Shop",
      [
        {
          label: `Food & snacks · ${foodCount} kinds`,
          icon: 'cookie',
          onSelect: () => this.openShopCategory('food', 'Food & snacks'),
        },
        {
          label: `Fishing bait · ${baitCount} ${baitCount === 1 ? "kind" : "kinds"}`,
          icon: 'bait',
          onSelect: () => this.openShopCategory('bait', 'Fishing bait'),
        },
        {
          label: `Furniture · ${furnitureCount} pieces`,
          icon: 'item-plant',
          onSelect: () => this.openShopCategory('furniture', 'Furniture'),
        },
        {
          label: 'Sell finds and fish',
          icon: 'coin',
          onSelect: () => this.openSelling(),
        },
      ],
      {
        subtitle: `You have ${State.coins} coins${happeningOn() === 'market' ? ' · Snack Market: every snack is half price today!' : ''}`,
        anchor: 'bottom',
        face: 'bunny',
      },
    );
    menu.onClose = () => this.closeMenu();
  }

  private openShopCategory(kind: ItemDef['kind'], title: string) {
    this.menuOpen = true;
    const options = shopItems(kind).map((item) => ({
      label: `${item.name} · ${State.priceOf(item.id)}c`,
      icon: item.texture,
      disabled: State.coins < State.priceOf(item.id),
      onSelect: () => this.confirmBuy(item.id, item.name, State.priceOf(item.id), kind, title),
    }));
    if (options.length === 0) {
      options.push({
        label: 'Nothing in stock right now',
        icon: 'coin',
        disabled: true,
        onSelect: () => undefined,
      });
    }
    const menu = new Menu(this, title, options, {
      subtitle: `You have ${State.coins} coins`,
      anchor: 'bottom',
      face: 'bunny',
      pageSize: 5,
      back: {
        label: "← Back to Daniel's Shop",
        onSelect: () => this.openShop(),
      },
    });
    menu.onClose = () => this.closeMenu();
  }

  private openSelling() {
    this.menuOpen = true;
    const options = Object.values(ITEMS)
      .filter((item) => item.sell && (State.data.inventory[item.id] ?? 0) > 0)
      .map((item) => ({
        label: `${item.name} ×${State.data.inventory[item.id]} · sell one for ${item.sell}c`,
        icon: item.texture,
        disabled: false,
        onSelect: () => {
          const worth = State.sellItem(item.id);
          if (worth) {
            playSound('coin');
            toast(this, this.player.x, this.player.y - 50, `+${worth} coins`, TINT.leaf);
            this.hud.refresh();
          }
          this.openSelling();
        },
      }));
    if (options.length === 0) options.push({ label: 'Nothing to sell. Look for finds outdoors!', icon: 'acorn', disabled: true, onSelect: () => undefined });
    const menu = new Menu(this, 'Sell to Daniel', options, {
      subtitle: `You have ${State.coins} coins. Neighbours love some of these as gifts!`,
      anchor: 'bottom',
      face: 'bunny',
      back: { label: "← Back to Daniel's Shop", onSelect: () => this.openShop() },
    });
    menu.onClose = () => this.closeMenu();
  }

  private confirmBuy(
    id: string,
    name: string,
    price: number,
    kind: ItemDef['kind'],
    categoryTitle: string,
  ) {
    this.menuOpen = true;
    const menu = new Menu(
      this,
      `Buy ${name}?`,
      [
        {
          label: `Buy for ${price}c`,
          onSelect: () => {
            if (State.buyItem(id)) {
              playSound('coin');
              toast(this, this.player.x, this.player.y - 50, `Bought ${name}!`, TINT.leaf);
              this.hud.refresh();
            }
            this.openShopCategory(kind, categoryTitle);
          },
        },
      ],
      {
        subtitle: `You have ${State.coins} coins`,
        back: {
          label: `← Back to ${categoryTitle}`,
          onSelect: () => this.openShopCategory(kind, categoryTitle),
        },
      },
    );
    menu.onClose = () => this.closeMenu();
  }

  private openPetMenu() {
    if (this.menuOpen) return;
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
        emptyHint: 'no food, ask Daniel!',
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

  update() {
    if (!this.player) return;

    this.worldMultiplayer.applyCorrection();
    const speed = 200;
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
    this.player.setDepth(feetDepth(this.player));
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    this.pet.update(this.player.x, this.player.y, body.velocity.x, body.velocity.y);
    this.worldMultiplayer.update(this.facing, moving, this.game.loop.delta);

    if (!uiOpen) {
      const near = this.nearestInteractable();
      this.setHighlight(near?.targets);
      if (near) {
        this.prompt.show(near.label, near.action);
        if (
          !isInteractSuppressed() &&
          (Phaser.Input.Keyboard.JustDown(this.keyE) ||
            Phaser.Input.Keyboard.JustDown(this.keySpace))
        )
          near.action();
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
      this.scene.start('Town', { spawn: 'shop' });
    }
  }
}

/** Shop stock: purchasable items of one kind (never catch-only wild fish). */
function shopItems(kind: ItemDef['kind']): ItemDef[] {
  return Object.values(ITEMS).filter((item) => item.kind === kind && !item.catchOnly);
}

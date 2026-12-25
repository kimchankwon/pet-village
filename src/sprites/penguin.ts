import Phaser from 'phaser';
import { PENGUIN_COLOUR_LIST } from '../embed/penguinColours';
import { isPenguinAccessoryId, type AccessorySlot, type PenguinAccessoryId } from '../systems/accessories';
import { CHARACTER_PENGUIN_DISPLAY_HEIGHT, PENGUIN_CELL, PENGUIN_FEET_FROM_TOP } from '../systems/characterScale';
import { State } from '../systems/GameState';
import { MOVEMENT_FACINGS } from '../systems/movementFacing';
import {
  normalizePenguinColor,
  remotePenguinTextureKey,
  remotePenguinWalkAnimKey,
} from '../systems/multiplayerPresentation';
import { PENGUIN_EMOTES, PENGUIN_EMOTE_CONFIG, remotePenguinEmoteTextureKey } from '../systems/penguinEmotes';
import { shapeFrame, sharedTexture } from './artwork';

export const PENGUIN_COLORS: Record<string, { label: string; v: string }> = Object.fromEntries(
  PENGUIN_COLOUR_LIST.map(({ id, label, base }) => [id, { label, v: base }]),
);

export const PENGUIN_DISPLAY_HEIGHT = CHARACTER_PENGUIN_DISPLAY_HEIGHT;
export const PENGUIN_FEET_BELOW_CENTRE = 29;
export const PENGUIN_WALK_FRAME_COUNT = 8;

const SHEET = { side: 2048, columns: 12, wide: 160, tall: 156 };
const BODY = 'penguin-body';
const LOCAL = 'penguin-sheet';
const BLUE_LIGHT = 0.3 * 0x3f + 0.59 * 0x8f + 0.11 * 0xe0;
const ORIGIN_Y = (PENGUIN_FEET_FROM_TOP - PENGUIN_FEET_BELOW_CENTRE) / PENGUIN_CELL.height;
const COLLIDER = { width: 34, height: 16, top: 12 };
const LAYER_ORDER: AccessorySlot[] = ['body', 'extra', 'headLeft', 'headRight'];

const garments = new Map<PenguinAccessoryId, HTMLImageElement>();
let bodyImage: HTMLImageElement | null = null;

const garmentPath = (id: PenguinAccessoryId) => `assets/art/penguin-${id}.webp`;

function wornGarments(): PenguinAccessoryId[] {
  const fit = State.data.equippedPenguinAccessories ?? {};
  return LAYER_ORDER.map((slot) => fit[slot]).filter((id): id is PenguinAccessoryId => isPenguinAccessoryId(id));
}

export function preloadPenguin(scene: Phaser.Scene) {
  if (!bodyImage) scene.load.image(BODY, `assets/art/${BODY}.webp`);
}

async function wantGarment(id: PenguinAccessoryId): Promise<boolean> {
  if (garments.has(id)) return false;
  const image = new Image();
  image.src = `${import.meta.env.BASE_URL}${garmentPath(id)}`;
  await image.decode();
  garments.set(id, image);
  return true;
}

function paintSheet(canvas: HTMLCanvasElement, color: string, worn: PenguinAccessoryId[]) {
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.clearRect(0, 0, SHEET.side, SHEET.side);
  context.drawImage(bodyImage!, 0, 0);
  if (color !== 'blue') {
    const tint = parseInt((PENGUIN_COLORS[color] ?? PENGUIN_COLORS.blue!).v.slice(1), 16);
    const target = [(tint >> 16) & 255, (tint >> 8) & 255, tint & 255];
    const pixels = context.getImageData(0, 0, bodyImage!.width, bodyImage!.height);
    const { data } = pixels;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]!;
      const g = data[i + 1]!;
      const b = data[i + 2]!;
      if (data[i + 3]! < 8 || b <= r + 20 || b < g) continue;
      const share = Math.min(1, (b - r - 20) / 60);
      const light = (0.3 * r + 0.59 * g + 0.11 * b) / BLUE_LIGHT;
      for (let c = 0; c < 3; c++) {
        const dyed = light <= 1 ? target[c]! * light : target[c]! + (255 - target[c]!) * Math.min(1, (light - 1) * 0.9);
        data[i + c] = data[i + c]! * (1 - share) + dyed * share;
      }
    }
    context.putImageData(pixels, 0, 0);
  }
  for (const id of worn) {
    const garment = garments.get(id);
    if (garment) context.drawImage(garment, 0, 0);
  }
}

function cutFrames(scene: Phaser.Scene, key: string, sheet: string, first: number, count: number) {
  if (scene.textures.exists(key)) return;
  const texture = sharedTexture(scene, key, sheet);
  for (let i = 0; i < count; i++) {
    const cell = first + i;
    const x = (cell % SHEET.columns) * SHEET.wide;
    const y = Math.floor(cell / SHEET.columns) * SHEET.tall;
    const frame = texture.add(i, 0, x, y, SHEET.wide, SHEET.tall)!;
    shapeFrame(frame, PENGUIN_CELL.width, PENGUIN_CELL.height);
  }
}

function cutSheet(scene: Phaser.Scene, sheet: string, walkKey: (facing: string) => string, animKey: (facing: string) => string, emoteKey: (emote: (typeof PENGUIN_EMOTES)[number]) => string) {
  MOVEMENT_FACINGS.forEach((facing, i) => {
    const key = walkKey(facing);
    cutFrames(scene, key, sheet, i * (PENGUIN_WALK_FRAME_COUNT + 1), PENGUIN_WALK_FRAME_COUNT + 1);
    if (scene.anims.exists(animKey(facing))) return;
    scene.anims.create({
      key: animKey(facing),
      frames: scene.anims.generateFrameNumbers(key, { start: 1, end: PENGUIN_WALK_FRAME_COUNT }),
      frameRate: 15,
      repeat: -1,
    });
  });
  let first = MOVEMENT_FACINGS.length * (PENGUIN_WALK_FRAME_COUNT + 1);
  for (const emote of PENGUIN_EMOTES) {
    const { frameCount } = PENGUIN_EMOTE_CONFIG[emote];
    cutFrames(scene, emoteKey(emote), sheet, first, frameCount);
    first += frameCount;
  }
}

function newSheet(scene: Phaser.Scene, key: string, color: string, worn: PenguinAccessoryId[]) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET.side;
  paintSheet(canvas, color, worn);
  scene.textures.addCanvas(key, canvas);
}

export function makePenguin(scene: Phaser.Scene) {
  if (scene.textures.exists(LOCAL)) return;
  if (!bodyImage) {
    bodyImage = scene.textures.get(BODY).getSourceImage() as HTMLImageElement;
    scene.textures.remove(BODY);
  }
  newSheet(scene, LOCAL, normalizePenguinColor(State.data.penguinColor ?? 'blue'), wornGarments());
  cutSheet(scene, LOCAL, (facing) => `penguin-${facing}`, (facing) => `walk-${facing}`, (emote) => PENGUIN_EMOTE_CONFIG[emote].localTextureKey);
  refreshPenguin(scene, false);
}

export function refreshPenguin(scene: Phaser.Scene, repaint = true) {
  const { textures } = scene.game;
  const worn = wornGarments();
  const paint = () => {
    if (!textures.exists(LOCAL)) return;
    const sheet = textures.get(LOCAL) as Phaser.Textures.CanvasTexture;
    paintSheet(sheet.getCanvas(), normalizePenguinColor(State.data.penguinColor ?? 'blue'), wornGarments());
    sheet.refresh();
  };
  if (repaint) paint();
  void Promise.all(worn.map((id) => wantGarment(id).catch(() => false))).then((fresh) => {
    if (fresh.some(Boolean)) paint();
  });
}

export function applyPenguinColor(scene: Phaser.Scene) {
  refreshPenguin(scene);
}

export function ensureRemotePenguinTextures(scene: Phaser.Scene, requestedColor: string) {
  const color = normalizePenguinColor(requestedColor);
  const sheet = `penguin-remote-sheet-${color}`;
  if (scene.textures.exists(sheet)) return;
  newSheet(scene, sheet, color, []);
  cutSheet(
    scene,
    sheet,
    (facing) => remotePenguinTextureKey(facing as (typeof MOVEMENT_FACINGS)[number], color),
    (facing) => remotePenguinWalkAnimKey(facing as (typeof MOVEMENT_FACINGS)[number], color),
    (emote) => remotePenguinEmoteTextureKey(emote, color),
  );
}

export function penguinDrawScale(_scene?: Phaser.Scene): number {
  return 1;
}

export function penguinHeadAboveCentre(_sprite: Phaser.GameObjects.Sprite): number {
  return PENGUIN_DISPLAY_HEIGHT / 2;
}

export function penguinDepthTarget(sprite: Phaser.GameObjects.Sprite) {
  return { y: sprite.y + PENGUIN_FEET_BELOW_CENTRE, displayHeight: 0, originY: 0 };
}

export function configurePlayerPenguin(sprite: Phaser.Physics.Arcade.Sprite | Phaser.GameObjects.Sprite) {
  sprite.setScale(1).setOrigin(0.5, ORIGIN_Y);
  if (!(sprite.body instanceof Phaser.Physics.Arcade.Body)) return;
  sprite.body
    .setSize(COLLIDER.width, COLLIDER.height)
    .setOffset((PENGUIN_CELL.width - COLLIDER.width) / 2, ORIGIN_Y * PENGUIN_CELL.height + COLLIDER.top);
}

import Phaser from 'phaser';
import {
  MINITEEN_NATIVE_HEIGHT,
  NPC_DISPLAY_HEIGHT,
  scaleToDisplayHeight,
} from './characterScale';
import { State } from './GameState';
import { toast, type MenuOption } from './UI';
import { openNeighbour } from './neighbour';
import { playSound } from './audio';
import { favourOf } from '../village/village';
import { WandererNpc, type NpcTalkCallbacks } from './WandererNpc';
import { TINT } from '../ui/theme';

/**
 * The 13 MINITEEN villagers — SEVENTEEN's official mini characters
 * (kprofiles.com/miniteen-seventeen-members-profile). Each wanders a home
 * patch of town, chats, and hands out one small coin gift per day.
 */
export interface MiniteenDef {
  id: string; // asset folder + texture prefix suffix
  name: string; // official character name
  member: string; // the SEVENTEEN member they represent
  bio: string; // one-liner shown under the menu title
  lines: string[]; // chat lines
  gift: number; // daily coin gift
  /** Home anchor in tile coords; waypoints spread around it. */
  home: { tx: number; ty: number };
  /**
   * Use full-resolution Imagine plate frames (not 32×42).
   * Phaser scales them to match classic miniteen on-screen height with
   * nearest-neighbour filtering so the plate stays crisp.
   * Export with: `npm run sprite:miniteen -- --plate <id>`
   */
  useSourcePlate?: boolean;
}

export { MINITEEN_NATIVE_HEIGHT };

/** Classic Bongbongee frames are 32×32, not the 32×42 MINITEEN sheet. */
const BONG_NATIVE_HEIGHT = 32;

/**
 * Phaser scale so a villager's idle texture draws at {@link NPC_DISPLAY_HEIGHT},
 * the player penguin's on-screen height. Classic 32×42 frames, 32×32 Bongbongee
 * frames and hi-res Imagine plate crops all land on the same size.
 */
export function miniteenDrawScale(scene: Phaser.Scene, prefix: string): number {
  const key = `${prefix}-idle`;
  const h = scene.textures.exists(key) ? (scene.textures.getFrame(key)?.height ?? 0) : 0;
  const native = prefix === 'bong' ? BONG_NATIVE_HEIGHT : MINITEEN_NATIVE_HEIGHT;
  return scaleToDisplayHeight(h, NPC_DISPLAY_HEIGHT, native);
}

/** True when the loaded idle texture is a hi-res Imagine plate crop. */
export function miniteenUsesSourcePlate(scene: Phaser.Scene, prefix: string): boolean {
  if (!scene.textures.exists(`${prefix}-idle`)) return false;
  const h = scene.textures.getFrame(`${prefix}-idle`)?.height ?? 0;
  return h > 64;
}

export const MINITEEN: MiniteenDef[] = [
  {
    id: 'choitcherry',
    name: 'CHOITCHERRY',
    member: 'S.Coups',
    bio: 'Shy but buff rabbit · cherry tail',
    lines: [
      'Hmph. These muscles? Just… rabbit stuff.',
      'Don’t look at me too much. I get shy. But also, look at me.',
      'My cherry tail? It’s not a snack. Stop asking.',
      'Cherry season is the best season. For… no reason.',
      'I did 100 hops this morning. Casually.',
    ],
    gift: 4,
    home: { tx: 4.5, ty: 12 },
    useSourcePlate: true,
  },
  {
    id: 'jjongtoram',
    name: 'JJONGTORAM',
    member: 'Jeonghan',
    bio: 'Squirrel in a pink bunny suit · loves bets',
    lines: [
      'Bet you can’t guess how much energy my ears have left today.',
      'This bunny suit? Strategic. Everyone underestimates a bunny.',
      'Wanna bet a coin on it? …Actually, keep your coin. Here’s mine.',
      'Ears at 80% today. A very good day for mischief.',
      'I flew here on a blanket. Don’t question it.',
    ],
    gift: 5,
    home: { tx: 10, ty: 14.5 },
    useSourcePlate: true,
  },
  {
    id: 'shuasumi',
    name: 'SHUASUMI',
    member: 'Joshua',
    bio: 'A gentle deer · washes three times a day',
    lines: [
      'Oh, hello. Careful, the path is a bit dusty today.',
      'I collect perfumes. This one is “Morning Meadow No. 17”.',
      'No bugs near the pond today. A perfect afternoon.',
      'I washed my antlers twice already. Third time soon.',
      'A clean path is a happy path, don’t you think?',
    ],
    gift: 3,
    home: { tx: 11.5, ty: 8.5 },
    useSourcePlate: true,
  },
  {
    id: 'ocl',
    name: 'O.C.L',
    member: 'Jun',
    bio: 'Mysterious cat triplets: Open, Close & Lock',
    lines: [
      'Am I Open, Close, or Lock today? …That’s a secret.',
      'The other two are watching you right now. Probably.',
      'Every door in this village answers to us. Meow.',
      'One of us opened the shop door last night. No comment.',
      'Three cats, one tower. Perfect balance.',
    ],
    gift: 4,
    home: { tx: 20, ty: 8 },
    useSourcePlate: true,
  },
  {
    id: 'tamtam',
    name: 'TAMTAM',
    member: 'Hoshi',
    bio: 'Lucky tiger with a cute tummy · Horanghae!',
    lines: [
      'Horanghae! Rub the tummy for good luck. Gently!!',
      'I was thinking about CARATs again. And rolling. Mostly rolling.',
      'Tigers bring luck. Lucky you, I live here now.',
      'My tummy told me today is a lucky day!',
      'If you see me rolling, join in. That’s the rule.',
    ],
    gift: 5,
    home: { tx: 26.5, ty: 11 },
    useSourcePlate: true,
  },
  {
    id: 'foxdungee',
    name: 'FOXDUNGEE',
    member: 'Wonwoo',
    bio: 'Curious purple fox with six tails',
    lines: [
      'Six tails. Yes, I’ve counted. Several times. I’m thorough.',
      'What’s that? Show me. My ears only perk up for interesting things.',
      'I read about this village before moving in. Twice.',
      'These glasses? For reading. And for looking great.',
      'I catalogued every tree in town. There are sixteen.',
    ],
    gift: 4,
    home: { tx: 27.5, ty: 15 },
    useSourcePlate: true,
  },
  {
    id: 'ppyopuli',
    name: 'PPYOPULI',
    member: 'Woozi',
    bio: 'Steamed rice · colour changes with mood',
    lines: [
      'I’m not small. I’m concentrated.',
      'If I turn pink, I’m pleased. Don’t make a big deal of it.',
      'I’ll stick around. Like rice. That’s the whole joke. Moving on.',
      'I’m warm. That’s not an invitation. …Okay, one hug.',
      'Small, dense, reliable. Like good rice.',
    ],
    gift: 4,
    home: { tx: 10, ty: 16.5 },
    useSourcePlate: true,
  },
  {
    id: 'doa',
    name: 'DOA',
    member: 'DK',
    bio: 'Sunny puppy · goes crazy for food',
    lines: [
      'HI!! Do you have food?? I smelled cookies from three tiles away!',
      'I only bite a LITTLE. It’s how I say “best friend”.',
      'Today is the BEST day! So was yesterday! Tomorrow too, probably!',
      'I dug a hole! Then I filled it back in! Great day!',
      'Your pet smells like a FRIEND!',
    ],
    gift: 3,
    home: { tx: 18.5, ty: 16.8 },
    // High-res Imagine plate frames (npm run sprite:miniteen -- --plate doa)
    useSourcePlate: true,
  },
  {
    id: 'kimja',
    name: 'KIMJA',
    member: 'Mingyu',
    bio: 'Leader of the potatoes · bigger than expected',
    lines: [
      'As leader of all potatoes, I welcome you to my field. It’s this corner.',
      'I sulked for two minutes earlier. I’m over it now. Leadership.',
      'People say “it’s just a potato”. A LEADER potato.',
      'A potato never abandons his field. Or his friends.',
      'I grew two millimetres this month. Leadership.',
    ],
    gift: 5,
    home: { tx: 5, ty: 16.5 },
    useSourcePlate: true,
  },
  {
    id: 'thepalee',
    name: 'THEpalee',
    member: 'The8',
    bio: 'A princely frog · tea, rain and quiet',
    lines: [
      'Shh. The rain sounds better when no one is talking.',
      'I was meditating. Then drawing. Then meditating about drawing.',
      'Cold weather is uncivilised. Tea fixes most things.',
      'The pond told me a secret today. It says: slow down.',
      'Tea first. Everything else after.',
    ],
    gift: 3,
    home: { tx: 14.5, ty: 18 },
    useSourcePlate: true,
  },
  {
    id: 'bboogyuli',
    name: 'BBOOGYULI',
    member: 'Seungkwan',
    bio: 'Jeju tangerine · eyes shine like diamonds',
    lines: [
      'The more you look at me, the cuter I get. It’s documented.',
      'Please don’t praise me. (Do it again.)',
      'Hold my hand while we walk? The path gets lonely.',
      'Jeju misses me, I’m sure. Everyone does.',
      'My leaf? Natural. My shine? Also natural.',
    ],
    gift: 5,
    home: { tx: 22, ty: 18.2 },
    useSourcePlate: true,
  },
  {
    id: 'nonver',
    name: 'NONVER',
    member: 'Vernon',
    bio: 'A chill human in a polar-bear hood',
    lines: [
      'Oh. Hey. I was about to nap. Or play. One of those.',
      'If my face changes colour, that’s just the mood talking.',
      'This village is pretty chill. I respect that.',
      'This hood? It’s a lifestyle.',
      'I had a dream about this exact conversation. Weird.',
    ],
    gift: 4,
    home: { tx: 28, ty: 8 },
    useSourcePlate: true,
  },
  {
    id: 'chandalee',
    name: 'CHANDALEE',
    member: 'Dino',
    bio: 'Ambitious otter · laughs a lot',
    lines: [
      'One day every otter in this river will know my music. Ha!',
      'I practised a new move today. Wanna see? Too late, showing you.',
      'People are great! You’re people! This is going well!',
      'I practised my splash today. Ten out of ten.',
      'The future of otter music starts HERE.',
    ],
    gift: 3,
    home: { tx: 16, ty: 13.5 },
    useSourcePlate: true,
  },
];

export function miniteenTexPrefix(id: string) {
  return `mt-${id}`;
}

const TILE = 48;
const WISH_TALL = 22;

/** Waypoints spread around the villager's home anchor. */
function homeWaypoints(def: MiniteenDef, i: number): { x: number; y: number }[] {
  const cx = def.home.tx * TILE;
  const cy = def.home.ty * TILE;
  // Small per-villager variation so patrols don't look synchronised.
  const s = i % 2 === 0 ? 1 : -1;
  const offsets = [
    [0, 0],
    [1.6 * s, 0.25],
    [-1.5 * s, -0.35],
    [0.4, 1.2],
    [-0.5 * s, -1.1],
  ];
  return offsets.map(([ox, oy]) => ({ x: cx + ox * TILE, y: cy + oy * TILE }));
}

export class MiniteenNpc extends WandererNpc {
  readonly defId: string;
  private def: MiniteenDef;
  private readonly wish: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    def: MiniteenDef,
    index: number,
    waypoints = homeWaypoints(def, index),
  ) {
    const prefix = miniteenTexPrefix(def.id);
    super(scene, {
      name: def.name,
      texPrefix: prefix,
      waypoints,
      scale: miniteenDrawScale(scene, prefix),
      speed: 40 + (index % 4) * 6,
    });
    this.def = def;
    this.wish = scene.add.image(0, 0, 'envelope').setVisible(false);
    this.wish.setScale(WISH_TALL / this.wish.height);
    this.defId = def.id;
  }

  protected override openTalk(cbs: NpcTalkCallbacks) {
    this.playBounce();
    openNeighbour(
      {
        id: this.def.id,
        scene: this.scene,
        face: this.faceKey(),
        spot: () => this.sprite,
        cheer: (ms = 1000) => this.emote('happy', ms),
        hop: () => this.hop(),
        about: `${this.def.member}’s MINITEEN · ${this.def.bio}`,
        lines: this.def.lines,
        more: () => (State.canClaimNpcGift(this.def.id) ? [this.pocketMoney()] : []),
      },
      cbs,
    );
  }

  private pocketMoney(): MenuOption {
    return {
      label: `Take today's pocket money (+${this.def.gift} coins)`,
      icon: 'coin',
      onSelect: () => {
        if (!State.claimNpcGift(this.def.id, this.def.gift)) return;
        playSound('coin');
        toast(this.scene, this.sprite.x, this.sprite.y - 30, `+${this.def.gift} coins!`, TINT.deep);
        this.emote('happy', 1000);
      },
    };
  }

  override update() {
    super.update();
    const wants = this.isPresent() && !this.isConversing() && favourOf(State.village, this.def.id) !== null;
    this.wish.setVisible(wants && this.sprite.visible).setAlpha(this.sprite.alpha);
    this.wish.setPosition(this.sprite.x, this.sprite.y - this.sprite.displayHeight / 2 - 12 + Math.sin(this.scene.time.now / 320) * 2);
    this.wish.setDepth(this.sprite.depth + 1);
  }

  override destroy() {
    this.wish.destroy();
    super.destroy();
  }
}

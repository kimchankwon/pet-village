import { PET_DISPLAY_HEIGHT, scaleToDisplayHeight } from './characterScale';

export type ClassicSpecies =
  | 'mametchi'
  | 'kuchipatchi'
  | 'mimitchi'
  | 'flowetchi'
  | 'gozarutchi'
  | 'memetchi'
  | 'mamekitty';
export type PuffleColor =
  | 'blue'
  | 'pink'
  | 'green'
  | 'black'
  | 'purple'
  | 'red'
  | 'yellow'
  | 'white'
  | 'orange'
  | 'brown';
export type PetSpecies = ClassicSpecies | `puffle-${PuffleColor}` | 'bongbongee' | 'cinnamoroll' | 'kirby';

export const PUFFLE_COLORS: PuffleColor[] = [
  'blue',
  'pink',
  'green',
  'black',
  'purple',
  'red',
  'yellow',
  'white',
  'orange',
  'brown',
];

type PetDef = {
  id: PetSpecies;
  label: string;
  defaultName: string;
  blurb: string;
  group: 'classic' | 'puffle' | 'mascot';
};

const CLASSIC: PetDef[] = [
  {
    id: 'mametchi',
    label: 'Mametchi',
    defaultName: 'Mochi',
    blurb: 'Curious inventor · loves gadgets',
    group: 'classic',
  },
  {
    id: 'kuchipatchi',
    label: 'Kuchipatchi',
    defaultName: 'Patchi',
    blurb: 'Easygoing daydreamer · loves Tama-Donuts',
    group: 'classic',
  },
  {
    id: 'mimitchi',
    label: 'Mimitchi',
    defaultName: 'Mimi',
    blurb: 'Cheerful & caring · perfect-care pal',
    group: 'classic',
  },
  {
    id: 'flowetchi',
    label: 'Flowetchi',
    defaultName: 'Petal',
    blurb: 'Gentle gardener · speaks flower',
    group: 'classic',
  },
  {
    id: 'gozarutchi',
    label: 'Gozarutchi',
    defaultName: 'Goza',
    blurb: 'Ninja aspirant · degozaru!',
    group: 'classic',
  },
  {
    id: 'memetchi',
    label: 'Memetchi',
    defaultName: 'Meme',
    blurb: 'Fashionista · curly bangs & freckles',
    group: 'classic',
  },
  {
    id: 'mamekitty',
    label: 'Mame Kitty',
    defaultName: 'Kitty',
    blurb: 'Curious kitten · bow collector',
    group: 'classic',
  },
];

const PUFFLE_META: Record<PuffleColor, { label: string; defaultName: string; blurb: string }> = {
  blue: { label: 'Sapphire Gemling', defaultName: 'Bluey', blurb: 'Loyal · loves to play' },
  pink: { label: 'Rose Gemling', defaultName: 'Pinkie', blurb: 'Cheerful · loves dancing' },
  green: { label: 'Emerald Gemling', defaultName: 'Gogo', blurb: 'Zany · loves tricks' },
  black: { label: 'Onyx Gemling', defaultName: 'Shadow', blurb: 'Grumpy · secretly soft' },
  purple: { label: 'Amethyst Gemling', defaultName: 'Violet', blurb: 'Dramatic · loves attention' },
  red: { label: 'Ruby Gemling', defaultName: 'Rusty', blurb: 'Sporty · loves rolling' },
  yellow: { label: 'Topaz Gemling', defaultName: 'Sunny', blurb: 'Silly · loves jokes' },
  white: { label: 'Pearl Gemling', defaultName: 'Snowy', blurb: 'Shy · loves quiet' },
  orange: { label: 'Amber Gemling', defaultName: 'Ozzie', blurb: 'Goofy · sleeps in leaf piles' },
  brown: { label: 'Quartz Gemling', defaultName: 'Bruno', blurb: 'Inventor · collects pebbles' },
};

const PUFFLES: PetDef[] = PUFFLE_COLORS.map((color) => ({
  id: `puffle-${color}` as PetSpecies,
  label: PUFFLE_META[color].label,
  defaultName: PUFFLE_META[color].defaultName,
  blurb: PUFFLE_META[color].blurb,
  group: 'puffle' as const,
}));

const MASCOT: PetDef[] = [
  {
    id: 'bongbongee',
    label: 'Bongbongee',
    defaultName: 'Bong',
    blurb: 'SEVENTEEN CARAT mascot · loves sparkles',
    group: 'mascot',
  },
  {
    id: 'cinnamoroll',
    label: 'Cinnamoroll',
    defaultName: 'Cinna',
    blurb: 'Fluffy cafe pup · naps on laps',
    group: 'mascot',
  },
  {
    id: 'kirby',
    label: 'Kirby',
    defaultName: 'Poyo',
    blurb: 'Pink puffball · eats everything',
    group: 'mascot',
  },
];

export const PET_SPECIES: Record<PetSpecies, PetDef> = Object.fromEntries(
  [...CLASSIC, ...PUFFLES, ...MASCOT].map((d) => [d.id, d]),
) as Record<PetSpecies, PetDef>;

export const PET_SPECIES_LIST = Object.values(PET_SPECIES);
export const CLASSIC_PETS = CLASSIC;
export const PUFFLE_PETS = PUFFLES;
export const MASCOT_PETS = MASCOT;

export type PetPose =
  | 'idle1'
  | 'idle2'
  | 'walk1'
  | 'walk2'
  | 'walk3'
  | 'walk4'
  | 'walk5'
  | 'walk6'
  | 'walk7'
  | 'walk8'
  | 'walk9'
  | 'walk10'
  | 'sad'
  | 'happy'
  | 'sleep'
  | 'jump';

export const KIRBY_WALK_POSES = ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7', 'walk8', 'walk9', 'walk10'] as const satisfies readonly PetPose[];

export function petTextureKey(species: PetSpecies, pose: PetPose): string {
  return `${species}-${pose}`;
}

export function petAnimKey(species: PetSpecies, kind: 'bounce' | 'walk'): string {
  return `${species}-${kind}`;
}

export { PET_DISPLAY_HEIGHT };

/** Minimal texture host so callers can pass a Phaser scene without a hard import. */
type TextureHost = {
  textures: {
    exists: (key: string) => boolean;
    getFrame: (key: string) => { height: number; customData?: object } | null | undefined;
  };
};

const PET_BODY_FILL = 0.95;

export function petDrawScale(
  scene: TextureHost,
  species: PetSpecies,
  displayHeight: number = PET_DISPLAY_HEIGHT,
): number {
  const key = petTextureKey(species, 'idle1');
  const frame = scene.textures.exists(key) ? scene.textures.getFrame(key) : null;
  const body = (frame?.customData as { body?: number } | undefined)?.body ?? 1;
  return scaleToDisplayHeight((frame?.height ?? 0) * body, displayHeight * PET_BODY_FILL, 32);
}

/**
 * Accepts current species ids, plus legacy `violetchi` (migrated to Flowetchi).
 */
export function isPetSpecies(value: unknown): value is PetSpecies {
  if (typeof value !== 'string') return false;
  if (value === 'violetchi') return true; // legacy saves — remap in GameState
  return value in PET_SPECIES;
}

/** Map retired species ids to their replacements. */
export function migratePetSpecies(value: unknown): PetSpecies {
  if (value === 'violetchi') return 'flowetchi';
  if (typeof value === 'string' && value in PET_SPECIES) return value as PetSpecies;
  return 'mametchi';
}

export function isPuffleSpecies(value: unknown): value is `puffle-${PuffleColor}` {
  return typeof value === 'string' && value.startsWith('puffle-') && value in PET_SPECIES;
}

const CLASSIC_SPECIES = new Set<string>(CLASSIC.map((d) => d.id));

export function isClassicSpecies(value: unknown): value is ClassicSpecies {
  return typeof value === 'string' && CLASSIC_SPECIES.has(value);
}

export const petSpeciesValidatorLiterals = [
  'mametchi',
  'kuchipatchi',
  'mimitchi',
  'flowetchi',
  'violetchi', // legacy cloud saves
  'gozarutchi',
  'memetchi',
  'mamekitty',
  'bongbongee',
  'cinnamoroll',
  'kirby',
  ...PUFFLE_COLORS.map((c) => `puffle-${c}`),
] as const;

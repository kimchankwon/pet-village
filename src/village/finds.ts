import { dayKey, dayPart, dice, draw, happeningOn, weatherAt } from './calendar';

export type FindPlace = 'town' | 'west-green' | 'east-green' | 'shore';

const COMMON: Record<FindPlace, readonly string[]> = {
  town: ['acorn', 'pinecone', 'feather', 'ribbon', 'button', 'marble', 'tangerine'],
  'west-green': ['acorn', 'pinecone', 'feather', 'button', 'marble', 'tangerine'],
  'east-green': ['pinecone', 'feather', 'ticket', 'marble', 'button', 'watermelon'],
  shore: ['shell', 'conch', 'starfish', 'shell', 'feather', 'onigiri'],
};
const SPECIAL: Record<FindPlace, readonly string[]> = {
  town: ['oldkey', 'bell', 'teacup', 'ticket'],
  'west-green': ['compass', 'bell', 'teacup'],
  'east-green': ['musicbox', 'compass', 'oldkey'],
  shore: ['bottle', 'compass', 'musicbox'],
};
const GEMS = ['gem-pink', 'gem-blue', 'gem-gold', 'gem-clear'] as const;
const SPECIAL_ODDS = 0.24;
const GEM_ODDS = 0.07;

const SPOTS: Record<FindPlace, readonly (readonly [number, number])[]> = {
  town: [[3.4, 4.4], [12.6, 5.2], [19.4, 5.4], [29.2, 3.6], [2.4, 11.8], [6.4, 13.6], [25.8, 13.8], [29.8, 11.8], [2.2, 17.6], [8.6, 19.6], [12.2, 19.2], [19.6, 20], [25.8, 20.4], [30.4, 16.6]],
  'west-green': [[2.6, 3.4], [8.6, 3.6], [15.6, 3.4], [22, 3.6], [2.6, 11.2], [6.2, 12.8], [9.4, 14.6], [15.4, 12.6], [18.4, 13.4], [21.4, 10.8]],
  'east-green': [[2.6, 3.2], [10.4, 3.6], [13, 3.2], [18.6, 5], [2.8, 11], [5.4, 13], [9.2, 13.8], [13, 12.8], [17.6, 12.4], [21.2, 11]],
  shore: [[4.4, 3.4], [8, 3.2], [16.8, 2.8], [19.6, 3.8], [2.4, 6.6], [7.2, 5.8], [17, 6], [21.8, 6.4], [11, 10.3], [15.8, 10.4], [21.4, 10.2], [3.2, 10.6]],
};
const DAILY = 4;

export interface Find {
  slot: string;
  item: string;
  tx: number;
  ty: number;
}

export function findsAt(place: FindPlace, at = new Date()): Find[] {
  const key = dayKey(at);
  const roll = dice(`finds ${key} ${place}`);
  const count = happeningOn(at) === 'hunt' ? DAILY * 2 : DAILY;
  return draw(SPOTS[place], count, roll).map(([tx, ty], index) => {
    const luck = roll();
    const pool = luck < GEM_ODDS ? GEMS : luck < GEM_ODDS + SPECIAL_ODDS ? SPECIAL[place] : COMMON[place];
    return { slot: `${place}:${index}`, item: pool[Math.floor(roll() * pool.length)]!, tx, ty };
  });
}

export const COLLECTION = [
  'acorn', 'pinecone', 'feather', 'ribbon', 'button', 'marble', 'ticket', 'oldkey', 'bell', 'teacup', 'compass', 'musicbox', 'bottle',
  'shell', 'conch', 'starfish', 'gem-pink', 'gem-blue', 'gem-gold', 'gem-clear', 'tangerine', 'watermelon', 'onigiri',
  'oceanfish-common', 'oceanfish-uncommon', 'oceanfish-rare', 'oceanfish-moon', 'oceanfish-star', 'oceanfish-ribbon',
] as const;

export type RareFish = 'oceanfish-moon' | 'oceanfish-star' | 'oceanfish-ribbon';
const RARE_FISH_ODDS = 0.4;

export function rareFish(tier: string, at = new Date(), roll: () => number = Math.random): RareFish | null {
  if (tier !== 'oceanfish-rare' || roll() >= RARE_FISH_ODDS) return null;
  const weather = weatherAt(at);
  if (weather === 'petals' || weather === 'snow') return 'oceanfish-ribbon';
  return dayPart(at.getHours()) === 'night' ? 'oceanfish-star' : 'oceanfish-moon';
}

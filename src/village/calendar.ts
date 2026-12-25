export type Weather = 'clear' | 'cloudy' | 'snow' | 'petals';
export type DayPart = 'morning' | 'day' | 'evening' | 'night';
export type Happening = 'party' | 'hunt' | 'market' | 'concert' | 'derby';

const HAPPENING_BY_WEEKDAY: (Happening | null)[] = ['party', null, 'hunt', null, 'market', 'concert', 'derby'];
const HOURS_PER_WEATHER = 6;

const pad = (n: number) => String(n).padStart(2, '0');

export const dayKey = (at = new Date()) => `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;

export function seedOf(words: string): number {
  let hash = 2166136261;
  for (let i = 0; i < words.length; i++) hash = Math.imul(hash ^ words.charCodeAt(i), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function dice(words: string): () => number {
  let state = seedOf(words);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function draw<T>(from: readonly T[], count: number, roll: () => number): T[] {
  const left = [...from];
  const out: T[] = [];
  while (out.length < count && left.length > 0) out.push(...left.splice(Math.floor(roll() * left.length), 1));
  return out;
}

export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  return hour >= 17 && hour < 21 ? 'evening' : 'night';
}

export function weatherAt(at = new Date()): Weather {
  const roll = seedOf(`weather ${dayKey(at)} ${Math.floor(at.getHours() / HOURS_PER_WEATHER)}`) % 100;
  if (roll < 34) return 'clear';
  if (roll < 50) return 'cloudy';
  return roll < 76 ? 'snow' : 'petals';
}

export const happeningOn = (at = new Date()): Happening | null => HAPPENING_BY_WEEKDAY[at.getDay()] ?? null;

import { birthdaysOn, residentById, type Resident } from './residents';
import { dayKey, dice, happeningOn, seedOf } from './calendar';
import { ALL_DONE_COINS, plansFor, type Deed, type Plan } from './plans';

export interface VillageData {
  day: string;
  talked: string[];
  gifted: string[];
  favours: string[];
  claimed: string[];
  picked: string[];
  progress: Record<string, number>;
  points: Record<string, number>;
  found: Record<string, number>;
  known: string[];
  news: string;
}

export const HEART_STEPS = [12, 30, 55, 85, 120] as const;
export const HEART_COINS = [10, 20, 30, 45, 60] as const;
export const CARD_HEART = 3;
export const POINTS = { chat: 3, gift: 5, loved: 12, favour: 8 } as const;
const FAVOUR_ODDS = 42;
const FAVOUR_ITEMS = ['cookie', 'muffin', 'toast', 'tangerine', 'cocoa', 'onigiri', 'fish', 'oceanfish-common', 'acorn', 'pinecone', 'feather', 'button', 'marble', 'shell'] as const;
const EVERYONE = 'all';

export const emptyVillage = (): VillageData => ({
  day: '', talked: [], gifted: [], favours: [], claimed: [], picked: [], progress: {}, points: {}, found: {}, known: [], news: '',
});

const words = (raw: unknown, most = 400): string[] =>
  Array.isArray(raw) ? [...new Set(raw.filter((one): one is string => typeof one === 'string'))].slice(0, most) : [];

const counts = (raw: unknown): Record<string, number> =>
  raw && typeof raw === 'object' && !Array.isArray(raw)
    ? Object.fromEntries(
        Object.entries(raw)
          .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] >= 0)
          .map(([key, count]) => [key, Math.floor(count)]),
      )
    : {};

export function normalizeVillage(raw: unknown): VillageData {
  const from = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const word = (value: unknown) => (typeof value === 'string' ? value : '');
  return {
    day: word(from.day),
    talked: words(from.talked),
    gifted: words(from.gifted),
    favours: words(from.favours),
    claimed: words(from.claimed),
    picked: words(from.picked),
    progress: counts(from.progress),
    points: counts(from.points),
    found: counts(from.found),
    known: words(from.known),
    news: word(from.news),
  };
}

export function startDay(village: VillageData, at = new Date()): boolean {
  const today = dayKey(at);
  if (village.day === today) return false;
  Object.assign(village, { day: today, talked: [], gifted: [], favours: [], claimed: [], picked: [], progress: {} });
  return true;
}

export const heartsOf = (points: number) => HEART_STEPS.filter((step) => points >= step).length;
export const hearts = (village: VillageData, id: string) => heartsOf(village.points[id] ?? 0);

export interface Warmth {
  points: number;
  hearts: number;
  reached: number[];
}

export function warm(village: VillageData, id: string, amount: number, at = new Date()): Warmth {
  const before = hearts(village, id);
  const points = happeningOn(at) === 'party' ? amount * 2 : amount;
  village.points[id] = (village.points[id] ?? 0) + points;
  const now = hearts(village, id);
  return { points, hearts: now, reached: Array.from({ length: now - before }, (_, index) => before + index + 1) };
}

export function note(village: VillageData, deed: Deed, times = 1) {
  village.progress[deed] = (village.progress[deed] ?? 0) + times;
}

export function chat(village: VillageData, id: string, at = new Date()): Warmth | null {
  if (village.talked.includes(id)) return null;
  village.talked.push(id);
  note(village, 'chat');
  return warm(village, id, POINTS.chat, at);
}

export const adores = (who: Resident, item: string) => who.loves.includes(item);
export const knowsTaste = (village: VillageData, id: string, item: string) => village.known.includes(`${id}:${item}`);

export function gift(village: VillageData, id: string, item: string, at = new Date()): (Warmth & { loved: boolean }) | null {
  const who = residentById(id);
  if (!who || village.gifted.includes(id)) return null;
  const loved = adores(who, item);
  village.gifted.push(id);
  if (loved && !knowsTaste(village, id, item)) village.known.push(`${id}:${item}`);
  note(village, 'gift');
  const birthday = birthdaysOn(at).some((one) => one.id === id);
  return { ...warm(village, id, (loved ? POINTS.loved : POINTS.gift) * (birthday ? 2 : 1), at), loved };
}

export function favourOf(village: VillageData, id: string): string | null {
  if (village.favours.includes(id) || seedOf(`favour ${village.day} ${id}`) % 100 >= FAVOUR_ODDS) return null;
  return FAVOUR_ITEMS[Math.floor(dice(`wants ${village.day} ${id}`)() * FAVOUR_ITEMS.length)]!;
}

export function finishFavour(village: VillageData, id: string, at = new Date()): Warmth {
  village.favours.push(id);
  note(village, 'favour');
  return warm(village, id, POINTS.favour, at);
}

export interface PlanState extends Plan {
  have: number;
  ready: boolean;
  claimed: boolean;
}

export const plansToday = (village: VillageData): PlanState[] =>
  plansFor(village.day).map((one) => {
    const have = Math.min(one.goal, village.progress[one.deed] ?? 0);
    const claimed = village.claimed.includes(one.id);
    return { ...one, have, claimed, ready: have >= one.goal && !claimed };
  });

export function claim(village: VillageData, planId: string): { coins: number; allDone: boolean } | null {
  const wanted = plansToday(village).find((one) => one.id === planId);
  if (!wanted?.ready) return null;
  village.claimed.push(planId);
  const allDone = plansToday(village).every((one) => one.claimed) && !village.claimed.includes(EVERYONE);
  if (allDone) village.claimed.push(EVERYONE);
  return { coins: wanted.coins + (allDone ? ALL_DONE_COINS : 0), allDone };
}

export function discover(village: VillageData, item: string): boolean {
  const first = !village.found[item];
  village.found[item] = (village.found[item] ?? 0) + 1;
  return first;
}

export const cardsOf = (village: VillageData) => Object.keys(village.points).filter((id) => hearts(village, id) >= CARD_HEART && residentById(id));

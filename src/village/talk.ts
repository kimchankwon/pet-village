import voices from '../content/voices.json';
import village from '../content/village.json';
import type { DayPart, Happening, Weather } from './calendar';

type Voice = Record<
  'hello' | 'chat' | 'morning' | 'evening' | 'night' | 'snow' | 'petals' | 'close' | 'pet' | 'gift' | 'loved' | 'ask' | 'thanks' | 'busy' | 'birthday' | 'concert' | 'dance',
  string[]
>;
export type Occasion = 'gift' | 'loved' | 'ask' | 'thanks' | 'busy' | 'dance';

const VOICES = voices as Record<string, Voice>;
const CLOSE_HEARTS = 3;

export interface TalkMoment {
  firstToday: boolean;
  part: DayPart;
  weather: Weather;
  happening: Happening | null;
  birthday: boolean;
  hearts: number;
  extra?: readonly string[];
}

export function linesFor(id: string, moment: TalkMoment): string[] {
  const voice = VOICES[id];
  if (!voice) return [...(moment.extra ?? [])];
  if (moment.birthday && moment.firstToday) return voice.birthday;
  const now = [
    ...(moment.part === 'day' ? [] : voice[moment.part]),
    ...(moment.weather === 'snow' || moment.weather === 'petals' ? voice[moment.weather] : []),
    ...(moment.happening === 'concert' ? voice.concert : []),
  ];
  if (moment.firstToday) return [...voice.hello, ...now];
  return [...voice.chat, ...now, ...voice.pet, ...(moment.hearts >= CLOSE_HEARTS ? voice.close : []), ...(moment.extra ?? [])];
}

const PLURAL = new Set(['Dumplings']);

export function withArticle(name: string): string {
  if (PLURAL.has(name)) return `some ${name}`;
  return `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
}

export function fill(line: string, item: string, pet: string): string {
  const named = withArticle(item);
  return line
    .replace(/\bA \{item\}/g, named[0]!.toUpperCase() + named.slice(1))
    .replace(/\ba \{item\}|\{a item\}/g, named)
    .replace(/\{item\}/g, item)
    .replace(/\{pet\}/g, pet)
    .replace(/^./, (first) => first.toUpperCase());
}

export const occasionLines = (id: string, occasion: Occasion): string[] => VOICES[id]?.[occasion] ?? [];
export const cardNote = (id: string): string => (village.cards as Record<string, string>)[id] ?? '';
export const findNote = (id: string): { name: string; note: string } =>
  (village.finds as Record<string, { name: string; note: string }>)[id] ?? { name: id, note: '' };
export const petWords = (key: string): string[] => (village.pets as Record<string, string[]>)[key] ?? [];

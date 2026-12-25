import { dice, draw, dayKey, happeningOn } from './calendar';
import { RESIDENTS } from './residents';

export const SHOW_BEATS = 48;
export const LEAD_IN_BEATS = 4;
const PERFECT = 0.17;
const GOOD = 0.32;
const POINTS = { perfect: 3, good: 2, miss: 0 } as const;

export type Wave = keyof typeof POINTS;

export function judgeWave(beat: number): { beat: number; wave: Wave } {
  const nearest = Math.round(beat);
  const off = Math.abs(beat - nearest);
  return { beat: nearest, wave: off <= PERFECT ? 'perfect' : off <= GOOD ? 'good' : 'miss' };
}

export const scoreOf = (waves: readonly Wave[]) => Math.min(1, waves.reduce((sum, wave) => sum + POINTS[wave], 0) / (SHOW_BEATS * POINTS.perfect));

export interface ShowPlan {
  concert: boolean;
  title: string;
  cast: string[];
  crowd: string[];
}

export function showFor(at = new Date()): ShowPlan {
  const concert = happeningOn(at) === 'concert';
  const order = draw(RESIDENTS.map(({ id }) => id), RESIDENTS.length, dice(`show ${dayKey(at)}`));
  const size = concert ? 7 : 4;
  return { concert, title: concert ? 'Lantern Concert' : 'Stage rehearsal', cast: order.slice(0, size), crowd: order.slice(size, size + 6) };
}

export function showReward(score: number, concert: boolean): { coins: number; happiness: number } {
  return { coins: Math.round((8 + score * 14) * (concert ? 2 : 1)), happiness: Math.round(8 + score * 8) };
}

export const verdict = (score: number) =>
  score > 0.8 ? 'The whole plaza sparkled!' : score > 0.45 ? 'What a lovely crowd!' : 'A cosy little evening.';

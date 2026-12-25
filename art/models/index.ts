import type { Critter } from '../kit/critter';
import type { Sculpt } from '../kit/sculpt';
import { FOOD } from './food';
import { GEMLINGS } from './gemlings';
import { HOME } from './home';
import { PARKS } from './parks';
import { TOWN } from './town';

export const PROPS: Record<string, (s: Sculpt) => void> = { ...TOWN, ...PARKS, ...HOME, ...FOOD };
export const CRITTERS: Record<string, Critter> = { ...GEMLINGS };

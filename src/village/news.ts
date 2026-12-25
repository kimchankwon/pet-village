import village from '../content/village.json';
import { birthdaysOn } from './residents';
import { dayKey, dice, draw, happeningOn, weatherAt } from './calendar';

export interface News {
  weather: string;
  happening: { title: string; blurb: string } | null;
  birthdays: string[];
  gossip: string[];
  tip: string;
}

export function newsFor(at = new Date()): News {
  const roll = dice(`news ${dayKey(at)}`);
  const happening = happeningOn(at);
  return {
    weather: draw(village.weather[weatherAt(at)], 1, roll)[0]!,
    happening: happening ? village.happenings[happening] : null,
    birthdays: birthdaysOn(at).map((one) => one.name),
    gossip: draw(village.news, 2, roll),
    tip: draw(village.tips, 1, roll)[0]!,
  };
}

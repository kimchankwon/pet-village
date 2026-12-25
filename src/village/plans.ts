import { dice, draw } from './calendar';

export type Deed = 'chat' | 'gift' | 'favour' | 'feed' | 'find' | 'fish' | 'play' | 'win' | 'buy' | 'rest' | 'show' | 'place' | 'sell';

export interface Plan {
  id: string;
  deed: Deed;
  goal: number;
  title: string;
  icon: string;
  coins: number;
}

const plan = (deed: Deed, goal: number, title: string, icon: string, coins: number): Plan => ({ id: `${deed}${goal}`, deed, goal, title, icon, coins });

const SOCIAL = [
  plan('chat', 3, 'Chat with 3 neighbours', 'chat', 14),
  plan('chat', 5, 'Chat with 5 neighbours', 'chat', 20),
  plan('gift', 1, 'Give a neighbour a gift', 'gift', 14),
  plan('gift', 2, 'Give 2 neighbours a gift', 'gift', 20),
  plan('favour', 1, 'Do a favour for a neighbour', 'envelope', 18),
];
const ACTIVE = [
  plan('play', 2, 'Play 2 mini-games', 'balloons', 16),
  plan('win', 1, 'Win a mini-game', 'item-trophy', 18),
  plan('fish', 2, 'Catch 2 fish at the Shore', 'oceanfish-uncommon', 18),
  plan('show', 1, 'Watch the show on the plaza stage', 'music-note-quaver', 14),
];
const GENTLE = [
  plan('find', 3, 'Pick up 3 finds', 'acorn', 14),
  plan('find', 5, 'Pick up 5 finds', 'pinecone', 20),
  plan('feed', 2, 'Feed your pet 2 snacks', 'cookie', 12),
  plan('buy', 1, "Buy something at Daniel's Shop", 'coin', 10),
  plan('sell', 2, 'Sell 2 things to Daniel', 'bag', 12),
  plan('rest', 1, 'Tuck your pet in at home', 'moon', 12),
  plan('place', 1, 'Put up a piece of furniture', 'item-chair', 12),
];

export const ALL_DONE_COINS = 25;
export const ALL_DONE_TREAT = 'candy';
export const PLANS: readonly Plan[] = [...SOCIAL, ...ACTIVE, ...GENTLE];

export function plansFor(day: string): Plan[] {
  const roll = dice(`plans ${day}`);
  return [SOCIAL, ACTIVE, GENTLE].flatMap((pool) => draw(pool, 1, roll));
}

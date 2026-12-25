import type Phaser from 'phaser';
import { ITEMS, State, type NeighbourMoment } from './GameState';
import { Menu, toast, type MenuOption } from './UI';
import type { NpcTalkCallbacks } from './WandererNpc';
import { showPhotoCard } from './photoCard';
import { playSound } from './audio';
import { TINT } from '../ui/theme';
import { dayPart, happeningOn, weatherAt } from '../village/calendar';
import { birthdaysOn, residentById } from '../village/residents';
import { CARD_HEART, favourOf, hearts, HEART_STEPS, knowsTaste } from '../village/village';
import { fill, linesFor, occasionLines, type Occasion } from '../village/talk';

export interface Neighbour {
  id: string;
  scene: Phaser.Scene;
  face: string;
  spot: () => { x: number; y: number };
  cheer: (ms?: number) => void;
  hop: () => void;
  about: string;
  lines: readonly string[];
  more?: (cbs: NpcTalkCallbacks) => MenuOption[];
}

export const heartRow = (count: number) => `${'♥\uFE0E'.repeat(count)}${'♡\uFE0E'.repeat(HEART_STEPS.length - count)}`;

const pick = <T>(from: readonly T[], skip?: T): T | undefined => {
  const pool = from.length > 1 ? from.filter((one) => one !== skip) : from;
  return pool[Math.floor(Math.random() * pool.length)];
};

const lastSaid = new Map<string, string>();

function smallTalk({ id, lines }: Neighbour, firstToday: boolean): string {
  const at = new Date();
  const line = pick(
    linesFor(id, {
      firstToday,
      part: dayPart(at.getHours()),
      weather: weatherAt(at),
      happening: happeningOn(at),
      birthday: birthdaysOn(at).some((one) => one.id === id),
      hearts: hearts(State.village, id),
      extra: lines,
    }),
    lastSaid.get(id),
  ) ?? '…';
  lastSaid.set(id, line);
  return fill(line, '', State.data.petName);
}

const say = (id: string, occasion: Occasion, item = '') =>
  fill(pick(occasionLines(id, occasion)) ?? '…', ITEMS[item]?.name ?? '', State.data.petName);

export function openNeighbour(who: Neighbour, cbs: NpcTalkCallbacks, line?: string) {
  const { id, scene, face } = who;
  const resident = residentById(id)!;
  const met = State.chatWith(id);
  if (met) {
    const { x, y } = who.spot();
    toast(scene, x, y - 34, `+${met.points} friendship`, TINT.deep);
  }
  const village = State.village;
  const words = line ?? smallTalk(who, Boolean(met));
  if (met && met.rewards.length > 0) {
    reply(who, cbs, words, met);
    return;
  }
  const wanted = favourOf(village, id);
  const again = (next?: string) => {
    cbs.keepMenuOpen();
    openNeighbour(who, cbs, next);
  };
  const options: MenuOption[] = [
    { label: 'Chat', icon: 'chat', onSelect: () => again() },
    ...(who.more?.(cbs) ?? []),
  ];
  if (wanted) options.unshift(favourOption(who, cbs, wanted, again));
  options.push(
    {
      label: village.gifted.includes(id) ? 'Gift given today' : 'Give a gift',
      icon: 'gift',
      disabled: village.gifted.includes(id),
      onSelect: () => openGifts(who, cbs, again),
    },
    {
      label: `About ${resident.name}`,
      icon: 'heart',
      onSelect: () => {
        who.cheer(1000);
        openAbout(who, cbs, again);
      },
    },
  );
  const menu = new Menu(scene, `${resident.name}  ${heartRow(hearts(village, id))}`, options, { subtitle: words, anchor: 'bottom', face, pageSize: 6 });
  menu.onClose = cbs.onClose;
}

function favourOption(who: Neighbour, cbs: NpcTalkCallbacks, item: string, again: (line?: string) => void): MenuOption {
  const { name, texture } = ITEMS[item]!;
  const have = (State.data.inventory[item] ?? 0) > 0;
  return {
    label: have ? `Hand over the ${name}` : `“Can you do me a favour?”`,
    icon: texture,
    onSelect: () => {
      if (!have) {
        again(`${say(who.id, 'ask', item)}\n(${name}, worth ${State.favourCoins(item)} coins today)`);
        return;
      }
      const done = State.doFavour(who.id);
      if (!done) return again();
      playSound('star');
      who.cheer(1600);
      const { x, y } = who.spot();
      toast(who.scene, x, y - 34, `+${done.coins} coins, +${done.points} friendship`, TINT.leaf);
      cbs.keepMenuOpen();
      reply(who, cbs, say(who.id, 'thanks', item), done);
    },
  };
}

function openGifts(who: Neighbour, cbs: NpcTalkCallbacks, again: (line?: string) => void) {
  cbs.keepMenuOpen();
  const { id, scene, face } = who;
  const village = State.village;
  const options = Object.values(ITEMS)
    .filter((item) => (item.kind === 'find' || item.kind === 'food') && (State.data.inventory[item.id] ?? 0) > 0)
    .sort((a, b) => Number(knowsTaste(village, id, b.id)) - Number(knowsTaste(village, id, a.id)))
    .map((item): MenuOption => ({
      label: `${item.name} ×${State.data.inventory[item.id]}${knowsTaste(village, id, item.id) ? '  ♥\uFE0E loves this' : ''}`,
      icon: item.texture,
      onSelect: () => {
        const given = State.giveGift(id, item.id);
        if (!given) return again();
        playSound(given.loved ? 'star' : 'pick');
        who.cheer(given.loved ? 2000 : 1200);
        const { x, y } = who.spot();
        toast(scene, x, y - 34, `${given.loved ? 'They love it! ' : ''}+${given.points} friendship`, TINT.deep);
        cbs.keepMenuOpen();
        reply(who, cbs, say(id, given.loved ? 'loved' : 'gift', item.id), given);
      },
    }));
  if (options.length === 0) options.push({ label: 'Nothing to give yet. Look for finds outdoors!', disabled: true, onSelect: () => undefined });
  const menu = new Menu(scene, 'Give a gift', options, {
    subtitle: 'One gift a day. Everyone has three favourite things.',
    anchor: 'bottom',
    face,
    back: { label: '← Back', onSelect: () => again() },
  });
  menu.onClose = cbs.onClose;
}

function openAbout(who: Neighbour, cbs: NpcTalkCallbacks, again: (line?: string) => void) {
  cbs.keepMenuOpen();
  const { id, scene, face, about } = who;
  const menu = new Menu(scene, residentById(id)!.name, [], {
    subtitle: aboutLines(id, about).join('\n'),
    anchor: 'bottom',
    face,
    back: { label: '← Back', onSelect: () => again() },
  });
  menu.onClose = cbs.onClose;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function aboutLines(id: string, about?: string): string[] {
  const who = residentById(id)!;
  const village = State.village;
  const points = village.points[id] ?? 0;
  const next = HEART_STEPS.find((step) => points < step);
  const loves = who.loves.map((item) => (knowsTaste(village, id, item) ? ITEMS[item]!.name : '?')).join(', ');
  return [
    ...(about ? [about] : []),
    `Birthday: ${who.birthday[1]} ${MONTHS[who.birthday[0] - 1]}`,
    `Loves: ${loves}`,
    next ? `Friendship: ${points} of ${next} to the next heart` : 'Friendship: best friends!',
  ];
}

function reply(who: Neighbour, cbs: NpcTalkCallbacks, words: string, moment: NeighbourMoment) {
  const menu = new Menu(who.scene, `${residentById(who.id)!.name}  ${heartRow(moment.hearts)}`, [{ label: 'See you soon!', onSelect: () => undefined }], {
    subtitle: words,
    anchor: 'bottom',
    face: who.face,
  });
  menu.onClose = cbs.onClose;
  celebrate(who, moment, cbs, menu);
}

function celebrate(who: Neighbour, { rewards }: NeighbourMoment, cbs: NpcTalkCallbacks, under: Menu) {
  const top = rewards[rewards.length - 1];
  if (!top) return;
  under.onClose = () => {
    const coins = rewards.reduce((sum, one) => sum + one.coins, 0);
    const gifts = [`${coins} coins`, ...rewards.flatMap(({ keepsake }) => (keepsake ? [`a ${ITEMS[keepsake]!.name} for your house`] : []))];
    playSound('star');
    who.hop();
    if (rewards.some(({ heart }) => heart === CARD_HEART)) {
      const card = showPhotoCard(who.scene, who.id, `New photo card! Also ${gifts.join(' and ')}.`);
      card.onClose = cbs.onClose;
      return;
    }
    const party = new Menu(who.scene, `${residentById(who.id)!.name}  ${heartRow(top.heart)}`, [{ label: 'Hooray!', icon: 'heart', onSelect: () => undefined }], {
      subtitle: `You grew closer!\nThey gave you ${gifts.join(' and ')}.`,
      anchor: 'bottom',
      face: who.face,
    });
    party.onClose = cbs.onClose;
  };
}

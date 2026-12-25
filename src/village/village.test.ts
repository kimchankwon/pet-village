import assert from 'node:assert/strict';
import test from 'node:test';
import voices from '../content/voices.json';
import copy from '../content/village.json';
import { dayKey, dayPart, dice, draw, happeningOn, weatherAt } from './calendar';
import { COLLECTION, findsAt, rareFish, type FindPlace } from './finds';
import { plansFor, PLANS } from './plans';
import { newsFor } from './news';
import { birthdaysOn, RESIDENTS } from './residents';
import { judgeWave, scoreOf, SHOW_BEATS, showFor } from './show';
import { fill, findNote, linesFor, withArticle } from './talk';
import { chat, claim, emptyVillage, favourOf, finishFavour, gift, hearts, HEART_STEPS, normalizeVillage, note, plansToday, startDay, warm } from './village';

const MONDAY = new Date(2027, 0, 4, 12);
const TUESDAY = new Date(2027, 0, 5, 12);
const SUNDAY = new Date(2027, 0, 3, 12);
const PLACES: FindPlace[] = ['town', 'west-green', 'east-green', 'shore'];
const yearOf = (from = MONDAY) => Array.from({ length: 366 }, (_, day) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + day, 12));

const begin = (at = MONDAY) => {
  const village = emptyVillage();
  startDay(village, at);
  return village;
};

test('the same day always gives the same news, plans, finds and show', () => {
  const later = new Date(2027, 0, 4, 15);
  assert.deepEqual(newsFor(MONDAY), newsFor(later));
  assert.deepEqual(plansFor(dayKey(MONDAY)), plansFor(dayKey(later)));
  assert.deepEqual(findsAt('town', MONDAY), findsAt('town', later));
  assert.deepEqual(showFor(MONDAY), showFor(later));
});

test('each kind of weather turns up through the year', () => {
  assert.equal(new Set(yearOf().map(weatherAt)).size, 4);
});

test('day parts cover the whole clock', () => {
  assert.deepEqual([4, 5, 11, 17, 21].map(dayPart), ['night', 'morning', 'day', 'evening', 'night']);
});

test('draw never repeats and stops at the end of the pool', () => {
  assert.equal(new Set(draw([1, 2, 3, 4], 9, dice('x'))).size, 4);
});

test('a chat counts once a day', () => {
  const village = begin();
  assert.equal(chat(village, 'doa', MONDAY)?.points, 3);
  assert.equal(chat(village, 'doa', MONDAY), null);
  startDay(village, TUESDAY);
  assert.ok(chat(village, 'doa', TUESDAY));
  assert.equal(village.points.doa, 6);
});

test('the Sunday tea social doubles friendship', () => {
  assert.equal(happeningOn(SUNDAY), 'party');
  assert.equal(chat(begin(SUNDAY), 'doa', SUNDAY)?.points, 6);
});

test('a loved gift is worth more, is remembered, and doubles on a birthday', () => {
  const village = begin();
  const [loved] = RESIDENTS.find(({ id }) => id === 'doa')!.loves;
  const given = gift(village, 'doa', loved!, MONDAY)!;
  assert.deepEqual([given.loved, given.points], [true, 12]);
  assert.ok(village.known.includes(`doa:${loved}`));
  assert.equal(gift(village, 'doa', loved!, MONDAY), null);
  const birthday = new Date(2027, 1, 18, 12);
  assert.deepEqual(birthdaysOn(birthday).map(({ id }) => id), ['doa', 'nonver']);
  assert.equal(gift(begin(birthday), 'doa', loved!, birthday)!.points, 24);
});

test('hearts are reported once, even when one step crosses two', () => {
  const village = begin();
  assert.deepEqual(warm(village, 'ocl', HEART_STEPS[1], MONDAY).reached, [1, 2]);
  assert.deepEqual(warm(village, 'ocl', 1, MONDAY).reached, []);
  assert.equal(hearts(village, 'ocl'), 2);
});

test('some neighbours want a favour every day, and it closes once done', () => {
  for (const at of yearOf()) {
    const village = begin(at);
    assert.ok(RESIDENTS.filter(({ id }) => favourOf(village, id)).length >= 1, dayKey(at));
  }
  const village = begin();
  const { id } = RESIDENTS.find((one) => favourOf(village, one.id))!;
  finishFavour(village, id, MONDAY);
  assert.equal(favourOf(village, id), null);
});

test('plans fill up, pay once, and the third pays the bonus', () => {
  const village = begin();
  const plans = plansToday(village);
  assert.equal(new Set(plans.map(({ id }) => id)).size, 3);
  assert.equal(claim(village, plans[0]!.id), null);
  plans.forEach(({ deed, goal }) => note(village, deed, goal));
  const paid = plans.map(({ id }) => claim(village, id)!);
  assert.deepEqual(paid.map(({ allDone }) => allDone), [false, false, true]);
  assert.equal(claim(village, plans[0]!.id), null);
  startDay(village, TUESDAY);
  assert.ok(plansToday(village).every(({ have, claimed }) => have === 0 && !claimed));
  assert.equal(new Set(PLANS.map(({ id }) => id)).size, PLANS.length);
});

test('a new day keeps friendships and the collection', () => {
  const village = begin();
  chat(village, 'doa', MONDAY);
  village.found.acorn = 2;
  assert.equal(startDay(village, TUESDAY), true);
  assert.equal(startDay(village, TUESDAY), false);
  assert.deepEqual([village.points.doa, village.found.acorn, village.talked.length], [3, 2, 0]);
});

test('finds never share a spot and are all in the collection', () => {
  for (const at of yearOf().slice(0, 60)) {
    for (const place of PLACES) {
      const finds = findsAt(place, at);
      assert.equal(new Set(finds.map(({ tx, ty }) => `${tx},${ty}`)).size, finds.length);
      assert.equal(finds.length, happeningOn(at) === 'hunt' ? 8 : 4);
      finds.forEach(({ item }) => assert.ok((COLLECTION as readonly string[]).includes(item), item));
    }
  }
});

test('only the rarest fish can turn out special', () => {
  assert.equal(rareFish('oceanfish-common', MONDAY, () => 0), null);
  assert.equal(rareFish('oceanfish-rare', MONDAY, () => 0.99), null);
  assert.ok(rareFish('oceanfish-rare', MONDAY, () => 0));
});

test('junk in a save becomes a clean village', () => {
  assert.deepEqual(normalizeVillage(undefined), emptyVillage());
  const cleaned = normalizeVillage({ day: 4, talked: ['doa', 7, 'doa'], points: { doa: 12.7, ocl: -1, kimja: 'x' }, found: [] });
  assert.deepEqual([cleaned.day, cleaned.talked, cleaned.points, cleaned.found], ['', ['doa'], { doa: 12 }, {}]);
});

test('waves are judged against the nearest beat', () => {
  assert.deepEqual([4, 4.1, 3.75, 4.45].map((beat) => judgeWave(beat).wave), ['perfect', 'perfect', 'good', 'miss']);
  assert.equal(judgeWave(3.75).beat, 4);
  assert.equal(scoreOf(Array.from({ length: SHOW_BEATS }, () => 'perfect' as const)), 1);
  assert.equal(scoreOf([]), 0);
});

test('every resident has lines for every moment, a card and three loves', () => {
  const kinds = ['hello', 'chat', 'morning', 'evening', 'night', 'snow', 'petals', 'close', 'pet', 'gift', 'loved', 'ask', 'thanks', 'busy', 'birthday', 'concert', 'dance'];
  for (const { id, loves } of RESIDENTS) {
    const voice = (voices as Record<string, Record<string, string[]>>)[id]!;
    kinds.forEach((kind) => assert.ok(voice[kind]?.length, `${id} ${kind}`));
    assert.ok((copy.cards as Record<string, string>)[id], id);
    assert.equal(new Set(loves).size, 3);
    const moment = { firstToday: false, part: 'night', weather: 'snow', happening: null, birthday: false, hearts: 0 } as const;
    assert.ok(linesFor(id, { ...moment, hearts: 4 }).length > linesFor(id, moment).length);
  }
  COLLECTION.forEach((id) => assert.ok(findNote(id).note, id));
});

test('item names read well in a sentence', () => {
  assert.equal(withArticle('Onigiri'), 'an Onigiri');
  assert.equal(withArticle('Dumplings'), 'some Dumplings');
  assert.equal(fill('A {item}, for {pet}? I need a {item} and that {item}.', 'Acorn', 'Mochi'), 'An Acorn, for Mochi? I need an Acorn and that Acorn.');
  assert.equal(fill('{a item} would do.', 'Bell', 'Mochi'), 'A Bell would do.');
});

test('no em dashes and no leftover placeholders in the copy', () => {
  const all = JSON.stringify([voices, copy]);
  assert.ok(!/[—–]/.test(all));
  assert.deepEqual([...new Set(all.match(/\{[a-z ]+\}/g))].sort(), ['{a item}', '{item}', '{pet}']);
});

import type Phaser from 'phaser';
import { ITEMS, State } from './GameState';
import { Menu, toast, type MenuOption } from './UI';
import { openQuestMenu } from './questMenu';
import { listActiveQuestDefs } from './quests';
import { openAlbum } from './album';
import { showPhotoCard } from './photoCard';
import { aboutLines, heartRow } from './neighbour';
import { isMuted, playSound, setMuted } from './audio';
import { TINT } from '../ui/theme';
import { COLLECTION } from '../village/finds';
import { ALL_DONE_COINS } from '../village/plans';
import { newsFor } from '../village/news';
import { RESIDENTS } from '../village/residents';
import { findNote } from '../village/talk';
import { CARD_HEART, cardsOf, favourOf, hearts, HEART_STEPS, plansToday } from '../village/village';

export interface JournalCallbacks {
  closeMenu: () => void;
  keepMenuOpen: () => void;
}

const foundCount = () => COLLECTION.filter((id) => State.village.found[id]).length;
export const plansReady = () => plansToday(State.village).some((one) => one.ready);

export function openJournal(scene: Phaser.Scene, cbs: JournalCallbacks) {
  cbs.keepMenuOpen();
  const village = State.village;
  const plans = plansToday(village);
  const done = plans.filter((one) => one.claimed).length;
  const quests = listActiveQuestDefs(State.data.quests).length;
  const options: MenuOption[] = [
    { label: `Today's plans · ${done} of ${plans.length}${plansReady() ? ' · reward waiting!' : ''}`, icon: 'note', onSelect: () => openPlans(scene, cbs) },
    { label: 'Neighbours', icon: 'heart', onSelect: () => openFriends(scene, cbs) },
    { label: `Collection · ${foundCount()} of ${COLLECTION.length}`, icon: 'acorn', onSelect: () => openCollection(scene, cbs) },
    { label: `Photo cards · ${cardsOf(village).length} of ${RESIDENTS.length}`, icon: 'photocard', onSelect: () => openCards(scene, cbs) },
    { label: `Quests${quests ? ` · ${quests} active` : ''}`, icon: 'star', onSelect: () => openQuestMenu(scene, cbs, () => openJournal(scene, cbs)) },
    { label: 'Village news', icon: 'envelope', onSelect: () => openNews(scene, cbs, true) },
    {
      label: `Music and sounds: ${isMuted() ? 'off' : 'on'}`,
      icon: 'music-note-quaver',
      onSelect: () => {
        setMuted(!isMuted());
        openJournal(scene, cbs);
      },
    },
  ];
  const menu = new Menu(scene, 'Journal', options, { subtitle: `${State.data.petName}'s village days`, face: 'penguin-down', pageSize: 7 });
  menu.onClose = cbs.closeMenu;
}

export function openPlans(scene: Phaser.Scene, cbs: JournalCallbacks, back = true) {
  cbs.keepMenuOpen();
  const options = plansToday(State.village).map((one): MenuOption => ({
    label: one.claimed ? `✓ ${one.title}` : one.ready ? `${one.title}: collect ${one.coins} coins` : `${one.title} · ${one.have}/${one.goal}`,
    icon: one.icon,
    disabled: one.claimed,
    onSelect: () => {
      const reward = State.claimPlan(one.id);
      if (reward) {
        playSound(reward.allDone ? 'star' : 'coin');
        const { midPoint } = scene.cameras.main;
        toast(scene, midPoint.x, midPoint.y - 40, reward.allDone ? `All plans done! +${reward.coins} coins and a Star Candy` : `+${reward.coins} coins`, TINT.leaf);
      }
      openPlans(scene, cbs, back);
    },
  }));
  const menu = new Menu(scene, "Today's plans", options, {
    subtitle: `Finish all three for ${ALL_DONE_COINS} extra coins and a treat. New plans every morning.`,
    ...(back ? { back: { label: '← Back to Journal', onSelect: () => openJournal(scene, cbs) } } : {}),
  });
  menu.onClose = cbs.closeMenu;
}

function openFriends(scene: Phaser.Scene, cbs: JournalCallbacks) {
  cbs.keepMenuOpen();
  const village = State.village;
  const total = RESIDENTS.reduce((sum, { id }) => sum + hearts(village, id), 0);
  openAlbum(scene, {
    title: 'Neighbours',
    subtitle: `${total} of ${RESIDENTS.length * HEART_STEPS.length} hearts`,
    cells: RESIDENTS.map(({ id, name, face }) => {
      const met = village.points[id] !== undefined;
      const wants = met ? favourOf(village, id) : null;
      return {
        icon: face,
        known: met,
        name: met ? name : 'Someone new',
        badge: met ? heartRow(hearts(village, id)) : '?',
        note: met
          ? [...aboutLines(id), village.talked.includes(id) ? 'You chatted today.' : 'Not chatted yet today.', ...(wants ? [`Wants a favour: ${ITEMS[wants]!.name}`] : [])].join('\n')
          : 'You have not met yet. Neighbours take turns on the plaza, and some live at the Shore and the Greens.',
      };
    }),
    onBack: () => openJournal(scene, cbs),
    onClose: cbs.closeMenu,
  });
}

function openCollection(scene: Phaser.Scene, cbs: JournalCallbacks) {
  cbs.keepMenuOpen();
  const { found } = State.village;
  openAlbum(scene, {
    title: 'Collection',
    subtitle: `${foundCount()} of ${COLLECTION.length} found`,
    cells: COLLECTION.map((id) => {
      const { name, note } = findNote(id);
      const known = Boolean(found[id]);
      return {
        icon: ITEMS[id]!.texture,
        known,
        name: known ? name : '???',
        note: known ? `${note}\n\nFound: ${found[id]}` : id.startsWith('oceanfish') ? 'Something is swimming off the dock.' : 'Look for a sparkle outdoors.',
      };
    }),
    onBack: () => openJournal(scene, cbs),
    onClose: cbs.closeMenu,
  });
}

function openCards(scene: Phaser.Scene, cbs: JournalCallbacks) {
  cbs.keepMenuOpen();
  const cards = cardsOf(State.village);
  openAlbum(scene, {
    title: 'Photo cards',
    subtitle: `${cards.length} of ${RESIDENTS.length} collected`,
    cells: RESIDENTS.map(({ id, name, face }) => {
      const known = cards.includes(id);
      return {
        icon: face,
        known,
        name: known ? name : '???',
        note: known ? 'Tap again to look at the card.' : `Reach ${CARD_HEART} hearts with a neighbour and they will sign a card for you.`,
        open: known
          ? () => {
              cbs.keepMenuOpen();
              showPhotoCard(scene, id).onClose = () => openCards(scene, cbs);
            }
          : undefined,
      };
    }),
    onBack: () => openJournal(scene, cbs),
    onClose: cbs.closeMenu,
  });
}

export function openNews(scene: Phaser.Scene, cbs: JournalCallbacks, back = false) {
  cbs.keepMenuOpen();
  State.readNews();
  const { weather, happening, birthdays, gossip, tip } = newsFor();
  const subtitle = [
    weather,
    ...(birthdays.length > 0 ? [`Happy birthday, ${birthdays.join(' and ')}! Gifts count double today.`] : []),
    ...(happening ? [`${happening.title}: ${happening.blurb}`] : []),
    ...gossip,
    `Tip: ${tip}`,
  ].join('\n\n');
  const menu = new Menu(
    scene,
    'Village news',
    back ? [] : [{ label: "See today's plans", icon: 'note', onSelect: () => openPlans(scene, cbs, false) }, { label: 'Start the day', icon: 'sun', onSelect: () => undefined }],
    { subtitle, ...(back ? { back: { label: '← Back to Journal', onSelect: () => openJournal(scene, cbs) } } : {}) },
  );
  menu.onClose = cbs.closeMenu;
}

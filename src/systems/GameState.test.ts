import test from 'node:test';
import assert from 'node:assert/strict';
import { GameStateStore } from './GameState';
import { BONGBONGEE_FISH_QUEST_ID, BONGBONGEE_SKIP_QUEST_ID } from './quests';

function withLocalStorage(run: (storage: Storage & { values: Map<string, string> }) => void | Promise<void>) {
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map<string, string>();
  const storage = {
    values,
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => { values.delete(key); },
    setItem: (key: string, value: string) => { values.set(key, value); },
  } satisfies Storage & { values: Map<string, string> };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  // Run inside .then so a sync throw still hits finally and restores localStorage.
  return Promise.resolve()
    .then(() => run(storage))
    .finally(() => {
      if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
      else Reflect.deleteProperty(globalThis, 'localStorage');
    });
}

test('failed adoption restores and re-persists the previous local save', async () => {
  await withLocalStorage(async (storage) => {
    const state = new GameStateStore();
    const before = state.snapshot();
    state.setAdoptionSaver(async () => { throw new Error('name taken'); });

    await assert.rejects(state.adopt('bongbongee', 'Mochi'), /name taken/);

    assert.equal(state.data.adopted, false);
    assert.equal(state.data.petName, before.petName);
    const persisted = JSON.parse(storage.getItem('pet-village-save-v1') ?? '{}') as { adopted?: boolean; petName?: string };
    assert.equal(persisted.adopted, false);
    assert.equal(persisted.petName, before.petName);
  });
});

test('Bongbongee fish quest: accept, turn in 3 Mint Bass, grant coins + lightstick', async () => {
  await withLocalStorage(() => {
    const state = new GameStateStore();
    assert.equal(state.getQuestStatus(BONGBONGEE_FISH_QUEST_ID), 'available');
    assert.equal(state.acceptQuest(BONGBONGEE_FISH_QUEST_ID), true);
    assert.equal(state.getQuestStatus(BONGBONGEE_FISH_QUEST_ID), 'active');
    assert.equal(state.acceptQuest(BONGBONGEE_FISH_QUEST_ID), false, 'cannot accept twice');

    const coinsBefore = state.coins;
    assert.equal(state.completeQuest(BONGBONGEE_FISH_QUEST_ID), false, 'need 3 fish first');
    state.addItem('oceanfish-uncommon', 2);
    assert.equal(state.completeQuest(BONGBONGEE_FISH_QUEST_ID), false);
    state.addItem('oceanfish-uncommon', 1);
    assert.equal(state.completeQuest(BONGBONGEE_FISH_QUEST_ID), true);

    assert.equal(state.getQuestStatus(BONGBONGEE_FISH_QUEST_ID), 'completed');
    assert.equal(state.data.inventory['oceanfish-uncommon'] ?? 0, 0);
    assert.equal(state.coins, coinsBefore + 100);
    assert.equal(state.data.inventory.lightstick, 1);
    assert.equal(state.completeQuest(BONGBONGEE_FISH_QUEST_ID), false, 'already done');
    assert.equal(state.snapshot().quests?.[BONGBONGEE_FISH_QUEST_ID], 'completed');
  });
});

test('Bongbongee skip-rope quest: locked until fish done, 3 clears, 120c + snack sampler', async () => {
  await withLocalStorage(() => {
    const state = new GameStateStore();
    assert.equal(state.getQuestStatus(BONGBONGEE_SKIP_QUEST_ID), 'locked');
    assert.equal(state.acceptQuest(BONGBONGEE_SKIP_QUEST_ID), false);

    // Finish the fish quest first.
    state.acceptQuest(BONGBONGEE_FISH_QUEST_ID);
    state.addItem('oceanfish-uncommon', 3);
    assert.equal(state.completeQuest(BONGBONGEE_FISH_QUEST_ID), true);

    assert.equal(state.getQuestStatus(BONGBONGEE_SKIP_QUEST_ID), 'available');
    // Clears before accept do not create progress.
    state.rewardSkipRopeWin();
    assert.equal(state.data.questCounters?.[BONGBONGEE_SKIP_QUEST_ID], undefined);

    assert.equal(state.acceptQuest(BONGBONGEE_SKIP_QUEST_ID), true);
    assert.equal(state.getQuestStatus(BONGBONGEE_SKIP_QUEST_ID), 'active');
    assert.equal(state.data.questCounters?.[BONGBONGEE_SKIP_QUEST_ID], 0);
    assert.equal(state.completeQuest(BONGBONGEE_SKIP_QUEST_ID), false);

    // Clears only count while the quest is active (each win also pays the usual skip-rope coins).
    state.rewardSkipRopeWin();
    state.rewardSkipRopeWin();
    assert.equal(state.data.questCounters?.[BONGBONGEE_SKIP_QUEST_ID], 2);
    assert.equal(state.completeQuest(BONGBONGEE_SKIP_QUEST_ID), false);
    state.rewardSkipRopeWin();
    assert.equal(state.data.questCounters?.[BONGBONGEE_SKIP_QUEST_ID], 3);
    // Cap stays at 3/3 — extra clears do not inflate the counter.
    state.rewardSkipRopeWin();
    assert.equal(state.data.questCounters?.[BONGBONGEE_SKIP_QUEST_ID], 3);

    const coinsBefore = state.coins;
    assert.equal(state.completeQuest(BONGBONGEE_SKIP_QUEST_ID), true);

    assert.equal(state.getQuestStatus(BONGBONGEE_SKIP_QUEST_ID), 'completed');
    assert.equal(state.coins, coinsBefore + 120);
    assert.equal(state.data.inventory.muffin, 3);
    assert.equal(state.data.inventory.toast, 3);
    assert.equal(state.data.inventory.popsicle, 3);
    assert.equal(state.data.inventory.candy, 3);
    assert.equal(state.data.inventory.macaron, 3);
    assert.equal(state.completeQuest(BONGBONGEE_SKIP_QUEST_ID), false);
    // Counter cleared on turn-in so a future repeat would start clean.
    assert.equal(state.snapshot().questCounters?.[BONGBONGEE_SKIP_QUEST_ID], undefined);
  });
});

test('saves between decay ticks do not swallow elapsed time', async () => {
  await withLocalStorage(() => {
    const state = new GameStateStore();
    state.data.pet = { hunger: 80, happiness: 80, energy: 80 };
    state.data.lastSeen = Date.now() - 30 * 60_000;

    state.addCoins(1);
    state.spendEnergy(0);
    assert.equal(state.data.pet.hunger, 80);

    state.tickDecay();
    assert.ok(Math.abs(state.data.pet.hunger - 77) < 0.01, `hunger ${state.data.pet.hunger}`);
    assert.ok(Math.abs(state.data.pet.energy - 78.5) < 0.01, `energy ${state.data.pet.energy}`);
    assert.ok(Date.now() - state.data.lastSeen < 1000);

    const hungerAfterTick = state.data.pet.hunger;
    state.tickDecay();
    assert.ok(hungerAfterTick - state.data.pet.hunger < 0.01);
  });
});

test('a fresh store applies offline decay since the stored lastSeen', async () => {
  await withLocalStorage((storage) => {
    const seeded = new GameStateStore();
    seeded.data.adopted = true;
    seeded.data.petName = 'Mochi';
    seeded.data.pet = { hunger: 80, happiness: 80, energy: 80 };
    seeded.data.lastSeen = Date.now() - 2 * 3_600_000;
    seeded.save();
    assert.equal(JSON.parse(storage.getItem('pet-village-save-v1') ?? '{}').pet.hunger, 80);

    const reloaded = new GameStateStore();
    assert.ok(Math.abs(reloaded.data.pet.hunger - 68) < 0.01, `hunger ${reloaded.data.pet.hunger}`);
  });
});

test('a clock rollback resets the decay baseline instead of freezing decay', async () => {
  await withLocalStorage(() => {
    const state = new GameStateStore();
    state.data.pet = { hunger: 80, happiness: 80, energy: 80 };
    state.data.lastSeen = Date.now() + 3 * 24 * 3_600_000;

    state.tickDecay();
    assert.equal(state.data.pet.hunger, 80);
    assert.ok(Math.abs(state.data.lastSeen - Date.now()) < 1000);

    state.data.lastSeen = Date.now() - 30 * 60_000;
    state.tickDecay();
    assert.ok(Math.abs(state.data.pet.hunger - 77) < 0.01, `hunger ${state.data.pet.hunger}`);
  });
});

test('feeding applies pending decay before the snack', async () => {
  await withLocalStorage(() => {
    const state = new GameStateStore();
    state.data.pet = { hunger: 0, happiness: 50, energy: 50 };
    state.data.inventory = { fish: 1 };
    state.data.lastSeen = Date.now() - 2 * 3_600_000;

    assert.equal(state.feedPet('fish'), true);
    const fedHunger = state.data.pet.hunger;
    assert.ok(fedHunger > 0);

    state.tickDecay();
    assert.ok(fedHunger - state.data.pet.hunger < 0.01, `hunger ${state.data.pet.hunger}`);
  });
});

test('sleeping applies pending decay before resting', async () => {
  await withLocalStorage(() => {
    const state = new GameStateStore();
    state.data.pet = { hunger: 80, happiness: 80, energy: 10 };
    state.data.lastSeen = Date.now() - 2 * 3_600_000;

    state.petSleep();
    assert.ok(state.data.pet.energy > 99.99, `energy ${state.data.pet.energy}`);
    assert.ok(Math.abs(state.data.pet.hunger - (80 - 12 - 25)) < 0.01, `hunger ${state.data.pet.hunger}`);
  });
});

test('adopting a pet starts its decay clock now', async () => {
  await withLocalStorage(async () => {
    const state = new GameStateStore();
    state.data.lastSeen = Date.now() - 5 * 3_600_000;
    await state.adopt('mametchi', 'Mochi');
    assert.ok(Math.abs(state.data.lastSeen - Date.now()) < 1000);

    state.tickDecay();
    assert.ok(state.data.pet.hunger > 79.99, `hunger ${state.data.pet.hunger}`);
  });
});

test('changing pet keeps the village and only swaps once the new pet is saved', async () => {
  await withLocalStorage(async () => {
    const state = new GameStateStore();
    await state.adopt('mametchi', 'Mochi');
    state.data.coins = 321;

    state.setAdoptionSaver(async () => {
      throw new Error('offline');
    });
    await assert.rejects(state.adopt('kuchipatchi', 'Pip'));
    assert.deepEqual([state.data.petSpecies, state.data.petName, state.data.adopted], ['mametchi', 'Mochi', true]);

    state.setAdoptionSaver(null);
    await state.adopt('kuchipatchi', 'Pip');
    assert.deepEqual([state.data.petSpecies, state.data.petName, state.data.coins], ['kuchipatchi', 'Pip', 321]);
  });
});

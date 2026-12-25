// Which scenes the web sweep (scripts/sweep.mjs) visits for a set of changed
// files. Pull requests sweep the scenes their files can affect; main sweeps
// every scene. Anything this can't place sweeps everything, so an unknown
// file can only make the sweep bigger, never skip a broken scene.

/** Every scene the sweep knows, in the order it visits them. */
export const SWEEP_SCENES = [
  'adopt',
  'town',
  'menu',
  'house',
  'shop',
  'cafe',
  'cafe-board',
  'west-green',
  'pet-flap',
  'east-green',
  'shore',
  'show',
];

/** Scene files and scene-only rule modules → the scenes they draw. */
const SCENE_FILES = {
  'src/scenes/AdoptScene.ts': ['adopt'],
  'src/scenes/TownScene.ts': ['town', 'menu'],
  'src/scenes/HouseScene.ts': ['house'],
  'src/scenes/ShopScene.ts': ['shop'],
  'src/scenes/ClothesShopScene.ts': ['cafe'],
  'src/scenes/CafeBoardScene.ts': ['cafe-board'],
  'src/systems/cafeBoardRules.ts': ['cafe-board'],
  'src/scenes/PetFlapScene.ts': ['pet-flap'],
  'src/systems/petFlapRules.ts': ['pet-flap'],
  'src/scenes/ParkScene.ts': ['west-green', 'east-green'],
  'src/scenes/ShoreScene.ts': ['shore'],
  // Mini-games the sweep doesn't play: check the park that hosts their booth.
  'src/scenes/SkipRopeScene.ts': ['west-green'],
  'src/scenes/BumpScene.ts': ['west-green'],
  'src/scenes/SledRunScene.ts': ['west-green'],
  'src/scenes/PaperTossScene.ts': ['east-green'],
  'src/scenes/GetScene.ts': ['east-green'],
  'src/scenes/ExpeditionScene.ts': ['east-green'],
  'src/scenes/FishingScene.ts': ['shore'],
  'src/scenes/ShowScene.ts': ['show'],
  'src/village/show.ts': ['show'],
};

/** Files that can't change what the game draws. */
function isInert(file) {
  if (/\.test\.(ts|mts|mjs|tsx)$/.test(file)) return true;
  if (/\.md$/.test(file)) return true;
  if (file.startsWith('mobile/')) return true; // the native app has its own checks
  if (file.startsWith('convex/')) return true; // the sweep runs without a backend
  if (file.startsWith('changelog.d/')) return true;
  if (['guide.html', 'controls.html', 'fishing-prototypes.html', 'LICENSE', '.gitignore'].includes(file)) return true;
  if (file.startsWith('.github/') && file !== '.github/workflows/ci.yml') return true;
  if (file.startsWith('scripts/') && !/^scripts\/(sweep|lib\/sweepPlan)/.test(file)) return true;
  return false;
}

/**
 * The scenes to sweep for `files` (repo-relative paths). `full` sweeps all.
 * Returns them in SWEEP_SCENES order, without duplicates.
 */
export function planScenes(files, { full = false } = {}) {
  if (full) return [...SWEEP_SCENES];
  const picked = new Set();
  for (const file of files) {
    if (!file || isInert(file)) continue;
    const scenes = SCENE_FILES[file];
    if (!scenes) return [...SWEEP_SCENES]; // shared code, assets, config: everything
    for (const scene of scenes) picked.add(scene);
  }
  return SWEEP_SCENES.filter((scene) => picked.has(scene));
}

/** Up to `max` shards of about `perShard` scenes each (at least one when there's work). */
export function shardCount(sceneCount, { perShard = 6, max = 4 } = {}) {
  if (sceneCount <= 0) return 0;
  return Math.min(max, Math.ceil(sceneCount / perShard));
}

/** Shard `index` (1-based) of `total`: every total-th scene, so shards stay even. */
export function scenesForShard(scenes, index, total) {
  if (!(total >= 1) || !(index >= 1 && index <= total)) throw new Error(`Bad shard ${index}/${total}`);
  return scenes.filter((_scene, i) => i % total === index - 1);
}

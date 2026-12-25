#!/usr/bin/env node
// Web sweep: drives the built game the way the app loads it (?embed=native,
// 844×390 sideways phone, guest save) and visits each planned scene. A scene fails on a
// page error, a console.error, a blank or wrong scene, or any request to a
// real Convex deployment (the sweep build points at an unreachable stub, so it
// can never read or write production data).
//
//   node scripts/sweep.mjs --base http://localhost:4173/pet-village/ --out sweep \
//     [--scenes town,cafe] [--shard 1/2]
//
// Screenshots and a results.json land in --out. Exit code 1 if any scene failed.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { SWEEP_SCENES, scenesForShard } from './lib/sweepPlan.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const base = opt('--base', 'http://localhost:4173/pet-village/');
const outDir = opt('--out', 'sweep');
const wanted = (opt('--scenes', '') || SWEEP_SCENES.join(',')).split(',').filter(Boolean);
const [shardIndex, shardTotal] = (opt('--shard', '1/1')).split('/').map(Number);
for (const scene of wanted) if (!SWEEP_SCENES.includes(scene)) throw new Error(`Unknown scene "${scene}"`);
const scenes = scenesForShard(SWEEP_SCENES.filter((s) => wanted.includes(s)), shardIndex, shardTotal);
mkdirSync(outDir, { recursive: true });

/** A save that has already adopted, with plenty of energy for every booth. */
const today = new Date();
const TODAY = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const ADOPTED = {
  version: 1, coins: 120, petName: 'Mochi', petSpecies: 'mametchi', adopted: true,
  pet: { hunger: 90, happiness: 80, energy: 100 }, inventory: { fish: 2 }, placed: [{ id: 'bed', gx: 2, gy: 5 }],
  village: { day: TODAY, news: TODAY },
};

// The stub backend the sweep build talks to (VITE_CONVEX_URL in ci.yml).
const STUB_HOST = 'convex.invalid';
// Only errors that name the stub host are its noise; any other DNS failure counts.
const isStubNoise = (text, url = '') => url.includes(STUB_HOST) || text.includes(STUB_HOST);
const REAL_CONVEX = /\.convex\.(cloud|site)/;

async function openGame(browser, save) {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !isStubNoise(m.text(), m.location()?.url)) problems.push(`console.error: ${m.text()}`);
  });
  // A real Convex deployment is never reached, even if a build picked one up
  // (an .env.local, or --base pointed at a deployed site): the request is
  // stopped before it leaves the browser, and the scene fails.
  await context.route(REAL_CONVEX, (route) => {
    problems.push(`request to a real Convex deployment (blocked): ${route.request().url()}`);
    return route.abort('blockedbyclient');
  });
  await context.routeWebSocket(REAL_CONVEX, (ws) => {
    problems.push(`WebSocket to a real Convex deployment (blocked): ${ws.url()}`);
    ws.close();
  });
  await page.addInitScript((s) => {
    if (s) localStorage.setItem('pet-village-save-v1', JSON.stringify({ ...s, lastSeen: Date.now() }));
    // Stand in for the native app: answer `ready` with a guest session and
    // record everything the game sends.
    window.__nativeInbox = [];
    window.ReactNativeWebView = {
      postMessage: (data) => {
        const message = JSON.parse(data);
        window.__nativeInbox.push(message);
        if (message.type === 'ready') {
          setTimeout(() => window.postMessage(JSON.stringify({ type: 'session', session: { mode: 'guest' } }), '*'), 0);
        }
      },
    };
  }, save);
  await page.goto(`${base}?embed=native`, { waitUntil: 'load' });
  // Wait for Boot to finish loading and hand over (Adopt or Town). Jumping to
  // another scene while Boot is still loading makes that scene draw fallback
  // textures that Boot's loader then collides with, which a player can't do.
  await page.waitForFunction(
    () => window.__game?.isBooted && (window.__game.scene.isActive('Adopt') || window.__game.scene.isActive('Town')),
    null,
    { timeout: 60_000 },
  );
  return { context, page, problems };
}

const activeScenes = (page) => page.evaluate(() => window.__game.scene.getScenes(true).map((s) => s.scene.key));

async function startScene(page, key, data) {
  await page.evaluate(([k, d]) => {
    const game = window.__game;
    for (const s of game.scene.getScenes(true)) if (s.scene.key !== k) s.scene.stop();
    game.scene.start(k, d);
  }, [key, data ?? {}]);
  await page.waitForFunction((k) => window.__game.scene.isActive(k), key, { timeout: 20_000 });
  await page.waitForTimeout(900);
}

/**
 * Presses a key the way a person does, held across a frame or two. Phaser
 * reads some keys once per frame, so an instant down-up can go unseen.
 */
async function press(page, key) {
  await page.keyboard.down(key);
  await page.waitForTimeout(80);
  await page.keyboard.up(key);
  await page.waitForTimeout(120);
}

/** Taps a point given in game (canvas design) coordinates. */
async function tapGame(page, x, y) {
  const pt = await page.evaluate(([gx, gy]) => {
    const g = window.__game;
    const r = g.canvas.getBoundingClientRect();
    return { x: r.left + (gx * r.width) / g.scale.width, y: r.top + (gy * r.height) / g.scale.height };
  }, [x, y]);
  await page.touchscreen.tap(pt.x, pt.y);
}

/** Not blank: the screenshot has a real spread of colours, not one fill. */
function looksBlank(pngBuffer) {
  const png = PNG.sync.read(pngBuffer);
  const colours = new Set();
  for (let y = 0; y < png.height; y += 16) {
    for (let x = 0; x < png.width; x += 16) {
      const i = (png.width * y + x) << 2;
      colours.add((png.data[i] >> 4) * 256 + (png.data[i + 1] >> 4) * 16 + (png.data[i + 2] >> 4));
    }
  }
  return colours.size < 8;
}

async function capture(page, name, expectKey) {
  const file = path.join(outDir, `${name}.png`);
  const buffer = await page.screenshot({ path: file });
  const issues = [];
  if (looksBlank(buffer)) issues.push(`${name}: the screen is blank`);
  if (expectKey && !(await activeScenes(page)).includes(expectKey)) issues.push(`${name}: expected scene ${expectKey}, saw ${(await activeScenes(page)).join(', ')}`);
  return issues;
}

/** Each scene: get there, do the scene's main thing, screenshot. Returns extra issues. */
const VISITS = {
  async adopt(page) {
    await page.waitForFunction(() => window.__game.scene.isActive('Adopt'), null, { timeout: 30_000 });
    await page.waitForTimeout(900);
    return capture(page, 'adopt', 'Adopt');
  },
  async town(page) {
    await page.waitForFunction(() => window.__game.scene.isActive('Town'), null, { timeout: 30_000 });
    await page.waitForTimeout(900);
    return capture(page, 'town', 'Town');
  },
  async menu(page) {
    await startScene(page, 'Town');
    const issues = [];
    const townMenuOpen = () => page.evaluate(() => window.__game.scene.getScene('Town').menuOpen === true);
    await press(page, 'p');
    await page.waitForTimeout(500);
    if (!(await townMenuOpen())) issues.push('menu: P did not open the pet menu');
    issues.push(...(await capture(page, 'menu-pet', 'Town')));
    await press(page, 'Escape');
    await page.waitForTimeout(300);
    if (await townMenuOpen()) issues.push('menu: Esc did not close the pet menu');
    const askedEarly = await page.evaluate(() => window.__nativeInbox.some((m) => m.type === 'openMenu'));
    if (askedEarly) issues.push('menu: closing the pet menu also asked the app to open its menu');
    // In the app, Esc in town opens the native menu.
    await press(page, 'Escape');
    await page.waitForTimeout(400);
    const asked = await page.evaluate(() => window.__nativeInbox.some((m) => m.type === 'openMenu'));
    if (!asked) issues.push('menu: Esc in Town did not ask the app to open its menu');
    return issues;
  },
  house: (page) => startScene(page, 'House').then(() => capture(page, 'house', 'House')),
  shop: (page) => startScene(page, 'Shop').then(() => capture(page, 'shop', 'Shop')),
  cafe: (page) => startScene(page, 'ClothesShop').then(() => capture(page, 'cafe', 'ClothesShop')),
  async 'cafe-board'(page) {
    const issues = [];
    // Four in a Row, Easy, through the real pickers.
    await startScene(page, 'CafeBoard');
    await press(page, 'Space');
    await page.waitForTimeout(300);
    await press(page, 'Space');
    await page.waitForFunction(() => ['yourTurn', 'theirTurn'].includes(window.__game.scene.getScene('CafeBoard').mode), null, { timeout: 10_000 });
    await page.waitForFunction(() => window.__game.scene.getScene('CafeBoard').mode === 'yourTurn', null, { timeout: 10_000 });
    await page.waitForTimeout(400); // taps are ignored for a moment after a menu closes
    const four = await page.evaluate(() => {
      const s = window.__game.scene.getScene('CafeBoard');
      return { game: s.boardGame, x: s.boardX + 3.5 * s.cell, y: s.boardY + s.cell };
    });
    if (four.game !== 'fourInARow') issues.push(`cafe-board: picked ${four.game}, expected fourInARow`);
    const before = await page.evaluate(() => window.__game.scene.getScene('CafeBoard').board.cells.filter(Boolean).length);
    await tapGame(page, four.x, four.y);
    await page.waitForFunction((n) => window.__game.scene.getScene('CafeBoard').board.cells.filter(Boolean).length > n, before, { timeout: 5_000 }).catch(() => issues.push('cafe-board: tapping a column dropped no disc'));
    await page.waitForTimeout(900); // Cinna answers
    issues.push(...(await capture(page, 'cafe-four-in-a-row', 'CafeBoard')));
    // Tic-tac-toe, through the cafe again.
    await startScene(page, 'ClothesShop');
    await startScene(page, 'CafeBoard');
    await press(page, 'ArrowDown');
    await press(page, 'Space');
    await page.waitForTimeout(300);
    await press(page, 'Space');
    await page.waitForFunction(() => window.__game.scene.getScene('CafeBoard').mode === 'yourTurn', null, { timeout: 10_000 });
    await page.waitForTimeout(400);
    const ttt = await page.evaluate(() => {
      const s = window.__game.scene.getScene('CafeBoard');
      const free = s.board.cells.findIndex((c) => c === 0);
      return { game: s.boardGame, cell: free, x: s.boardX + ((free % 3) + 0.5) * s.cell, y: s.boardY + (Math.floor(free / 3) + 0.5) * s.cell };
    });
    if (ttt.game !== 'ticTacToe') issues.push(`cafe-board: picked ${ttt.game}, expected ticTacToe`);
    await tapGame(page, ttt.x, ttt.y);
    await page
      .waitForFunction((cell) => window.__game.scene.getScene('CafeBoard').board.cells[cell] === 1, ttt.cell, { timeout: 5_000 })
      .catch(() => issues.push('cafe-board: tapping a square placed no mark'));
    await page.waitForTimeout(900);
    issues.push(...(await capture(page, 'cafe-tic-tac-toe', 'CafeBoard')));
    return issues;
  },
  async 'west-green'(page) {
    await startScene(page, 'WestPark', { spawn: 'bump' });
    return capture(page, 'west-green', 'WestPark');
  },
  async 'pet-flap'(page) {
    const issues = [];
    await startScene(page, 'PetFlap');
    await press(page, 'Space'); // Easy
    await page.waitForFunction(() => window.__game.scene.getScene('PetFlap').mode === 'ready', null, { timeout: 10_000 });
    await page.waitForTimeout(300);
    const middle = await page.evaluate(() => ({ x: window.__game.scale.width / 2, y: window.__game.scale.height * 0.7 }));
    await tapGame(page, middle.x, middle.y);
    await page.waitForTimeout(250);
    const started = await page.evaluate(() => window.__game.scene.getScene('PetFlap').state.started);
    if (!started) issues.push('pet-flap: a tap did not start the run');
    issues.push(...(await capture(page, 'pet-flap', 'PetFlap')));
    return issues;
  },
  async 'east-green'(page) {
    await startScene(page, 'EastPark', { spawn: 'get' });
    return capture(page, 'east-green', 'EastPark');
  },
  shore: (page) => startScene(page, 'Shore', { spawn: 'town' }).then(() => capture(page, 'shore', 'Shore')),
  async show(page) {
    const issues = [];
    await startScene(page, 'Show');
    await page.waitForTimeout(2600);
    for (let i = 0; i < 12; i++) {
      await press(page, 'Space');
      await page.waitForTimeout(110);
    }
    const waves = await page.evaluate(() => window.__game.scene.getScene('Show').waves.filter(Boolean).length);
    if (!waves) issues.push('show: waving to the beat scored nothing');
    issues.push(...(await capture(page, 'show', 'Show')));
    return issues;
  },
};

const browser = await chromium.launch(process.env.SWEEP_CHROMIUM ? { executablePath: process.env.SWEEP_CHROMIUM } : {});
const results = [];
let session = null;
for (const scene of scenes) {
  const started = Date.now();
  let issues = [];
  try {
    // Adopt needs a fresh device; every other scene shares one adopted session.
    if (scene === 'adopt') {
      const fresh = await openGame(browser, null);
      issues = await VISITS.adopt(fresh.page);
      issues.push(...fresh.problems);
      await fresh.context.close();
    } else {
      // `reported` counts the session's problems already put in a result, so
      // anything logged while the game started lands on the first scene.
      session ??= { ...(await openGame(browser, ADOPTED)), reported: 0 };
      issues = await VISITS[scene](session.page);
      issues.push(...session.problems.slice(session.reported));
      session.reported = session.problems.length;
    }
  } catch (error) {
    issues.push(`${scene}: ${error.message.split('\n')[0]}`);
    if (session) await session.page.screenshot({ path: path.join(outDir, `${scene}-failed.png`) }).catch(() => {});
  }
  results.push({ scene, ok: issues.length === 0, issues, ms: Date.now() - started });
  console.log(`${issues.length ? '✗' : '✓'} ${scene} (${((Date.now() - started) / 1000).toFixed(1)}s)${issues.map((i) => `\n    ${i}`).join('')}`);
}
await browser.close();
writeFileSync(path.join(outDir, 'results.json'), JSON.stringify({ shard: `${shardIndex}/${shardTotal}`, results }, null, 2));
const failed = results.filter((r) => !r.ok);
console.log(`${results.length - failed.length}/${results.length} scenes passed.`);
process.exit(failed.length ? 1 : 0);

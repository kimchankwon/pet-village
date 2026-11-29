#!/usr/bin/env node
// Plans the CI web sweep: which scenes to visit and on how many shards.
//   node scripts/sweep-plan.mjs --full          every scene (pushes to main)
//   node scripts/sweep-plan.mjs --base <ref>    scenes the diff from <ref> can affect (PRs)
// Writes run / scenes / shards / shard-total to $GITHUB_OUTPUT when set.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { planScenes, shardCount } from './lib/sweepPlan.mjs';

const args = process.argv.slice(2);
const full = args.includes('--full');
const baseAt = args.indexOf('--base');
const base = baseAt >= 0 ? args[baseAt + 1] : undefined;

let files = [];
if (!full) {
  if (!base) {
    console.error('Usage: node scripts/sweep-plan.mjs --full | --base <ref>');
    process.exit(1);
  }
  files = execFileSync('git', ['diff', '--name-only', base, 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
}

const scenes = planScenes(files, { full });
const total = shardCount(scenes.length);
const out = {
  run: String(scenes.length > 0),
  scenes: scenes.join(','),
  shards: JSON.stringify(Array.from({ length: Math.max(total, 1) }, (_, i) => i + 1)),
  'shard-total': String(Math.max(total, 1)),
};

console.log(full ? 'Full sweep (main).' : `${files.length} changed file(s) since ${base}.`);
console.log(scenes.length ? `Scenes: ${scenes.join(', ')} on ${total} shard(s).` : 'No scene can be affected; nothing to sweep.');
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(out).map(([k, v]) => `${k}=${v}\n`).join(''));
}

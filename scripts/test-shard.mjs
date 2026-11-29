#!/usr/bin/env node
// Runs one shard of the node --test suites that `npm test` runs serially
// (scripts/lib, src/systems, src/embed), so CI can spread them over parallel
// jobs. Files are dealt round-robin in size order, biggest first, which keeps
// the slow solver tests from piling onto one shard.
//   node scripts/test-shard.mjs 1/2
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const [index, total] = (process.argv[2] ?? '1/1').split('/').map(Number);
if (!(total >= 1 && index >= 1 && index <= total)) {
  console.error('Usage: node scripts/test-shard.mjs <index>/<total>');
  process.exit(1);
}

const DIRS = [
  ['scripts/lib', /\.test\.mjs$/],
  ['src/systems', /\.test\.ts$/],
  ['src/embed', /\.test\.ts$/],
];
const files = DIRS.flatMap(([dir, pattern]) => readdirSync(dir).filter((f) => pattern.test(f)).map((f) => path.join(dir, f)))
  .sort((a, b) => statSync(b).size - statSync(a).size || a.localeCompare(b));
const mine = files.filter((_f, i) => i % total === index - 1);
console.log(`Shard ${index}/${total}: ${mine.length} of ${files.length} test files.`);
execFileSync('npx', ['tsx', '--test', ...mine], { stdio: 'inherit' });

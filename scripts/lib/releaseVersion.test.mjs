import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  changelogVersions,
  compareVersions,
  largestBump,
  nextVersion,
  packageJsonVersion,
  parseFragment,
  releaseChangelog,
  setPackageJsonVersion,
  setPackageLockVersion,
} from './releaseVersion.mjs';

const PREAMBLE = '# Changelog\n\nPlayer-facing changes.';
const OLD = '## [1.41.0] - 2026-11-29\n\n### Added\n- **Pet Flap.**';
const changelogOf = (...sections) => `${PREAMBLE}\n\n## [Unreleased]\n\n${sections.join('\n\n')}\n`;

test('versions compare numerically and bump from the highest seen', () => {
  assert.equal(compareVersions('1.10.0', '1.9.9'), 1);
  assert.equal(nextVersion('patch', '1.41.0', '1.40.5'), '1.41.1');
  assert.equal(nextVersion('minor', '1.41.3'), '1.42.0');
  assert.equal(nextVersion('major', '1.41.3'), '2.0.0');
  assert.throws(() => nextVersion('huge', '1.0.0'));
});

test('a note is a patch unless its front matter asks for more', () => {
  assert.deepEqual(parseFragment('### Fixed\n- x\n'), { bump: 'patch', notes: '### Fixed\n- x\n' });
  assert.equal(parseFragment('---\nbump: minor\n---\n### Added\n- y\n').bump, 'minor');
  assert.throws(() => parseFragment('---\nbump: minor\n### Added\n'));
  assert.throws(() => parseFragment('---\nversion: 2.0.0\n---\n'));
  assert.equal(largestBump(['patch', 'minor', 'patch']), 'minor');
  assert.equal(largestBump([]), 'patch');
});

test('package.json and package-lock.json get the new version in exactly the right places', () => {
  const pkg = '{\n  "name": "pet-village",\n  "version": "1.41.0",\n  "dependencies": {\n    "x": "1.41.0"\n  }\n}\n';
  const next = setPackageJsonVersion(pkg, '1.41.1');
  assert.equal(packageJsonVersion(next), '1.41.1');
  assert.ok(next.includes('"x": "1.41.0"'), 'dependency versions are left alone');
  const lock =
    '{\n  "name": "pet-village",\n  "version": "1.41.0",\n  "lockfileVersion": 3,\n  "packages": {\n    "": {\n      "name": "pet-village",\n      "version": "1.41.0"\n    }\n  }\n}\n';
  const nextLock = JSON.parse(setPackageLockVersion(lock, '1.41.1'));
  assert.equal(nextLock.version, '1.41.1');
  assert.equal(nextLock.packages[''].version, '1.41.1');
});

test('the real package-lock.json has the shape the release script edits', () => {
  const lock = readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8');
  const pkg = readFileSync(new URL('../../package.json', import.meta.url), 'utf8');
  const version = packageJsonVersion(pkg);
  const bumped = JSON.parse(setPackageLockVersion(lock, '99.0.0'));
  assert.equal(bumped.version, '99.0.0');
  assert.equal(bumped.packages[''].version, '99.0.0');
  assert.equal(JSON.parse(lock).version, version, 'package.json and package-lock.json agree');
});

test('a release groups notes under Added / Removed / Changed / Fixed and keeps old sections', () => {
  const out = releaseChangelog({
    changelog: changelogOf(OLD),
    parentChangelog: changelogOf(OLD),
    version: '1.41.1',
    date: '2026-11-30',
    fragments: ['### Fixed\n- **Bug A.**', '### Added\n- **Game B.**\n### Fixed\n- **Bug C.**'],
  });
  assert.ok(out.startsWith(`${PREAMBLE}\n\n## [Unreleased]\n\n## [1.41.1] - 2026-11-30\n\n### Added\n- **Game B.**\n\n### Fixed\n- **Bug A.**\n- **Bug C.**`));
  assert.ok(out.includes(OLD));
  assert.deepEqual(changelogVersions(out), ['1.41.1', '1.41.0']);
});

test('a merge without a note gets its title as the entry', () => {
  const out = releaseChangelog({
    changelog: changelogOf(OLD),
    parentChangelog: changelogOf(OLD),
    version: '1.41.1',
    date: '2026-11-30',
    fallbackSubjects: ['fix: keep the pet on screen (#150)'],
  });
  assert.ok(out.includes('## [1.41.1] - 2026-11-30\n\n### Changed\n- fix: keep the pet on screen (#150)'));
});

test('the real CHANGELOG.md can be released', () => {
  const changelog = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
  const out = releaseChangelog({ changelog, parentChangelog: changelog, version: '99.0.0', date: '2026-11-30', fragments: ['### Fixed\n- x'] });
  assert.ok(out.includes('## [Unreleased]\n\n## [99.0.0] - 2026-11-30'));
});

// ── The script, end to end, in a throwaway git repository ────────────────────

const SCRIPT = path.resolve(import.meta.dirname, '../release-version.mjs');
const BOT = ['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com'];

function sandbox() {
  const repo = mkdtempSync(path.join(tmpdir(), 'pv-release-'));
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const write = (file, text) => {
    mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
    writeFileSync(path.join(repo, file), text);
  };
  const read = (file) => readFileSync(path.join(repo, file), 'utf8');
  const versionFiles = (version) => {
    write('package.json', `{\n  "name": "pet-village",\n  "version": "${version}"\n}\n`);
    write(
      'package-lock.json',
      `{\n  "name": "pet-village",\n  "version": "${version}",\n  "lockfileVersion": 3,\n  "packages": {\n    "": {\n      "name": "pet-village",\n      "version": "${version}"\n    }\n  }\n}\n`,
    );
  };
  const commit = (subject, identity = []) => {
    git('add', '-A');
    git(...identity, 'commit', '--quiet', '--allow-empty', '-m', subject);
  };
  const release = (env = {}) => {
    const out = execFileSync('node', [SCRIPT, 'release', '--date', '2026-11-30'], { cwd: repo, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    return Object.fromEntries(out.split('\n').filter((l) => /^\w+=/.test(l)).map((l) => l.split(/=(.*)/s).slice(0, 2)));
  };
  git('init', '--quiet', '-b', 'main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  versionFiles('1.41.0');
  write('CHANGELOG.md', changelogOf(OLD));
  commit('chore(release): 1.41.0', BOT);
  return { repo, git, write, read, commit, release, versionFiles, done: () => rmSync(repo, { recursive: true, force: true }) };
}

test('a merge with a note becomes the next patch, with its note in CHANGELOG.md', () => {
  const s = sandbox();
  try {
    s.write('changelog.d/fix-bug.md', '### Fixed\n- **The bug.**\n');
    s.commit('Merge pull request #150 from fix/bug');
    const out = s.release();
    assert.equal(out.released, 'true');
    assert.equal(out.version, '1.41.1');
    assert.equal(packageJsonVersion(s.read('package.json')), '1.41.1');
    assert.equal(JSON.parse(s.read('package-lock.json')).packages[''].version, '1.41.1');
    assert.ok(s.read('CHANGELOG.md').includes('## [1.41.1] - 2026-11-30\n\n### Fixed\n- **The bug.**'));
    assert.ok(!existsSync(path.join(s.repo, 'changelog.d/fix-bug.md')), 'the note is consumed');
  } finally {
    s.done();
  }
});

test('bump: minor in a note raises the minor version', () => {
  const s = sandbox();
  try {
    s.write('changelog.d/feat-game.md', '---\nbump: minor\n---\n### Added\n- **A game.**\n');
    s.commit('Merge pull request #151 from feat/game');
    assert.equal(s.release().version, '1.42.0');
  } finally {
    s.done();
  }
});

test('the release commit itself releases nothing, so the workflow does not loop', () => {
  const s = sandbox();
  try {
    s.write('changelog.d/fix-bug.md', '### Fixed\n- **The bug.**\n');
    s.commit('Merge pull request #150 from fix/bug');
    s.release();
    s.commit('chore(release): 1.41.1', BOT);
    assert.equal(s.release().released, 'false');
  } finally {
    s.done();
  }
});

test('two merges waiting for a number share one release', () => {
  const s = sandbox();
  try {
    s.write('changelog.d/a.md', '### Fixed\n- **A.**\n');
    s.commit('Merge pull request #152 from a');
    s.write('changelog.d/b.md', '### Added\n- **B.**\n');
    s.commit('Merge pull request #153 from b');
    const out = s.release();
    assert.equal(out.version, '1.41.1');
    assert.equal(out.commits.split(' ').length, 2);
    const log = s.read('CHANGELOG.md');
    assert.ok(log.includes('- **A.**') && log.includes('- **B.**'));
  } finally {
    s.done();
  }
});

test('a merge commit without a note is listed by its pull request title', () => {
  const s = sandbox();
  try {
    s.write('src.txt', 'x');
    s.git('add', '-A');
    s.git('commit', '--quiet', '-m', 'Merge pull request #154 from kimchankwon/fix/pet', '-m', 'fix: keep the pet on screen');
    const out = s.release();
    assert.equal(out.version, '1.41.1');
    assert.ok(s.read('CHANGELOG.md').includes('### Changed\n- fix: keep the pet on screen (#154)'));
  } finally {
    s.done();
  }
});

test('more merges waiting than it can scan stops the release before writing anything', () => {
  const s = sandbox();
  try {
    for (const n of [1, 2, 3]) {
      s.write(`changelog.d/n${n}.md`, `### Fixed\n- **${n}.**\n`);
      s.commit(`Merge pull request #${160 + n} from n${n}`);
    }
    assert.throws(() => s.release({ RELEASE_MAX_UNRELEASED: '2' }), /More than 2 merges are waiting/);
    assert.equal(packageJsonVersion(s.read('package.json')), '1.41.0', 'nothing was written');
    assert.ok(existsSync(path.join(s.repo, 'changelog.d/n1.md')));
    assert.equal(s.release({ RELEASE_MAX_UNRELEASED: '3' }).version, '1.41.1');
  } finally {
    s.done();
  }
});

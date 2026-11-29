#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
// Gives main its next version after a merge: see .github/workflows/release-version.yml.
import {
  awaitsRelease,
  changelogVersions,
  largestBump,
  nextVersion,
  packageJsonVersion,
  parseFragment,
  releaseChangelog,
  setPackageJsonVersion,
  setPackageLockVersion,
  sydneyDate,
} from "./lib/releaseVersion.mjs";

const FRAGMENT_DIR = "changelog.d";
// changelog.d/README.md says how to write a note; it is never one.
const isFragment = (name) => name.endsWith(".md") && name !== "README.md";
// How far back to look for merges waiting for a number. Overridable so the
// tests can reach the limit without making dozens of commits.
const MAX_UNRELEASED = Number(process.env.RELEASE_MAX_UNRELEASED) || 50;

// Room for a long CHANGELOG.md; Node's default 1 MiB would eventually cut it off.
const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024 });

const exists = (ref, file) => {
  try {
    git("cat-file", "-e", `${ref}:${file}`);
    return true;
  } catch {
    return false;
  }
};

// null only when the file isn't there; any other failure (a huge file, a bad
// ref) throws rather than quietly passing as "no file".
const fileAt = (ref, file) => (exists(ref, file) ? git("show", `${ref}:${file}`) : null);

const hasParent = (ref) => {
  try {
    git("rev-parse", "--verify", "--quiet", `${ref}^`);
    return true;
  } catch {
    return false;
  }
};

const versionAt = (ref) => {
  const text = fileAt(ref, "package.json");
  if (text == null) throw new Error(`package.json is missing at ${ref}.`);
  return packageJsonVersion(text);
};

const RELEASE_SUBJECT = "chore(release): ";
const BOT_EMAIL = "41898282+github-actions[bot]@users.noreply.github.com";

// The workflow's own commits: its subject and the bot's author email, so a
// pull request merged with a "chore(release): " title still gets numbered. A
// release that completes a manual bump's section keeps the version, so this
// is what marks it as numbered.
const isReleaseCommit = (ref) => {
  const [email, subject] = git("log", "-1", "--format=%ae%n%s", ref).split("\n");
  return email === BOT_EMAIL && subject.startsWith(RELEASE_SUBJECT);
};

// Whether a release commit on HEAD's first-parent line was made on top of
// `sha`: a run completed that manual bump's section and posted it then.
const foldedAt = (sha) => {
  const full = git("rev-parse", sha).trim();
  return git("rev-list", "--first-parent", "--max-count=200", "HEAD")
    .split("\n")
    .filter(Boolean)
    .some((ref) => hasParent(ref) && git("rev-parse", `${ref}^`).trim() === full && isReleaseCommit(ref));
};

const pendingAt = (ref) =>
  hasParent(ref) && !isReleaseCommit(ref) && awaitsRelease(versionAt(ref), versionAt(`${ref}^`));

/** The merges from `start` back that are still waiting for a number, oldest first. */
const unreleasedCommits = (start) => {
  const commits = [];
  if (!hasParent(start)) return commits;
  let ref = git("rev-parse", start).trim();
  while (pendingAt(ref)) {
    if (commits.length === MAX_UNRELEASED) {
      // Releasing now would drop the older merges for good: the next run stops
      // at this release commit. Stop before writing anything instead.
      throw new Error(
        `More than ${MAX_UNRELEASED} merges are waiting for a version. Raise RELEASE_MAX_UNRELEASED and rerun, or number main by hand.`
      );
    }
    commits.unshift(ref);
    if (!hasParent(ref)) break;
    ref = git("rev-parse", `${ref}^`).trim();
  }
  return commits;
};

const wroteNotes = (sha) =>
  git("diff", "--name-only", `${sha}^`, sha)
    .split("\n")
    .some((file) => file === "CHANGELOG.md" || (file.startsWith(`${FRAGMENT_DIR}/`) && isFragment(path.basename(file))));

// Every note file under changelog.d, nested ones too (a branch name whose `/`
// wasn't turned into `-`), so what counts as writing notes above and what
// gets released here agree.
const fragmentFiles = () =>
  existsSync(FRAGMENT_DIR)
    ? readdirSync(FRAGMENT_DIR, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && isFragment(entry.name))
        .map((entry) => path.join(entry.parentPath, entry.name))
        .sort()
    : [];

const output = (values) => {
  for (const [key, value] of Object.entries(values)) console.log(`${key}=${value}`);
};

// GitHub's merge commits read "Merge pull request #N from owner/branch", with
// the PR's title as the first line of the body; use "<title> (#N)" for those.
const subjectOf = (sha) => {
  const [subject, , title] = git("log", "-1", "--format=%s%n%n%b", sha).split("\n");
  const merge = /^Merge pull request #(\d+) from /.exec(subject.trim());
  return merge && title?.trim() ? `${title.trim()} (#${merge[1]})` : subject.trim();
};

const release = (date) => {
  const fragments = fragmentFiles().map((file) => ({ file, ...parseFragment(readFileSync(file, "utf8"), file) }));
  const currentChangelog = readFileSync("CHANGELOG.md", "utf8");
  const headPending = pendingAt("HEAD");
  let commits;
  let version;
  let bump;

  if (headPending) {
    commits = unreleasedCommits("HEAD");
    bump = largestBump(fragments.map((fragment) => fragment.bump));
    version = nextVersion(bump, versionAt("HEAD"), versionAt("HEAD^"), ...changelogVersions(currentChangelog));
  } else {
    // HEAD is a release commit, or a merge that set its own version. Merges
    // below a manual bump that were never numbered (the bump merged before
    // their run), and any notes left behind, go into the manual version's
    // section, so none are orphaned for a later release.
    const below = isReleaseCommit("HEAD") || !hasParent("HEAD") ? [] : unreleasedCommits("HEAD^");
    version = versionAt("HEAD");
    if (isReleaseCommit("HEAD") || (below.length === 0 && fragments.length === 0)) {
      console.log(`HEAD already carries its own version (${version}), so there is nothing to release.`);
      output({ released: "false" });
      return;
    }
    bump = "manual";
    // The manual bump is posted with the merges it took in: its own run may
    // never come, because the run for the release commit pushed below can
    // replace it in the queue.
    commits = [...below, git("rev-parse", "HEAD").trim()];
    console.log(
      `HEAD set its own version (${version}); its section takes ${below.length} earlier merge(s) and ${fragments.length} note(s) still waiting for one.`
    );
  }

  const changelog = releaseChangelog({
    changelog: currentChangelog,
    parentChangelog: fileAt(`${commits[0] ?? "HEAD"}^`, "CHANGELOG.md"),
    version,
    date,
    fragments: fragments.map((fragment) => fragment.notes),
    fallbackSubjects: commits.filter((sha) => !wroteNotes(sha)).map(subjectOf),
  });

  if (headPending) {
    writeFileSync("package.json", setPackageJsonVersion(readFileSync("package.json", "utf8"), version));
    writeFileSync("package-lock.json", setPackageLockVersion(readFileSync("package-lock.json", "utf8"), version));
  }
  writeFileSync("CHANGELOG.md", changelog);
  for (const { file } of fragments) rmSync(file);

  output({ released: "true", version, bump, commits: commits.join(" ") });
};

const [command, ...args] = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

switch (command) {
  case "pending":
    console.log(String(pendingAt(args[0] ?? "HEAD")));
    break;
  case "folded":
    console.log(String(foldedAt(args[0] ?? "HEAD")));
    break;
  case "version":
    console.log(versionAt(args[0] ?? "HEAD"));
    break;
  case "release":
    release(option("--date") ?? sydneyDate(new Date()));
    break;
  default:
    console.error("Usage: node scripts/release-version.mjs pending [ref] | folded [ref] | version [ref] | release [--date YYYY-MM-DD]");
    process.exit(1);
}

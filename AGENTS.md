# Rules for coding agents

These apply to every pull request in this repo, by a person or an agent.

## Versions and the changelog

- **Never bump the version.** Don't edit `version` in `package.json` or
  `package-lock.json`, don't edit `CHANGELOG.md`, and don't put `(x.y.z)` in
  PR titles. The Release version workflow numbers `main` after each merge.
  `src/appVersion.ts` reads `package.json`, so there is nothing else to bump.
- **Add a note instead:** `changelog.d/<branch name, / as ->.md` with
  `### Added` / `### Changed` / `### Fixed` / `### Removed` entries in the
  player's voice. See `changelog.d/README.md`. Patch by default; front matter
  `bump: minor` only when Daniel asks for it.

## Checks

- **Keep the check names.** The ruleset on `main` requires `ci` and
  "Web sweep (affected screens on PRs, every screen on main)" from
  `.github/workflows/ci.yml`. Don't rename those two jobs, and don't name any
  other job starting with "ci" or "Web sweep".
- Before pushing, run what CI runs: `npx tsc --noEmit`, `npm test`,
  `npm run build`, and in `mobile/`: `npm run typecheck`, `npm run lint`,
  `npm test`.
- A change to what a scene draws should pass the sweep locally:
  `VITE_CONVEX_URL=https://convex.invalid npx vite build --mode sweep`, then
  `npx vite preview --port 4173` and
  `node scripts/sweep.mjs --base http://localhost:4173/pet-village/ --out sweep`.
  A new scene gets an entry in `scripts/lib/sweepPlan.mjs` and a visit in
  `scripts/sweep.mjs`.

## Never

- Merge, push to `main`, or force-push. Never deploy Convex prod by hand;
  `deploy.yml` does it after each release.
- Commit `mobile/ios`, `mobile/android` or `.env*.local`.
- Point tests or the sweep at the production Convex deployment.

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->

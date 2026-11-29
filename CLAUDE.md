@AGENTS.md

## Merging to `main` is a production release

A PR merged into `main` goes live without anything else being run:

1. **Version**: `release-version.yml` gives `main` its next version and moves
   the merged `changelog.d/` notes into `CHANGELOG.md`, as a
   `chore(release): x.y.z` commit (needs the `RELEASE_DEPLOY_KEY` secret;
   without it the merge deploys unnumbered).
2. **Prod Convex, then the game**: `deploy.yml` runs after Release version,
   for the commit that is still `main`'s tip: `npx convex deploy`, then the
   GitHub Pages build at <https://kimchankwon.github.io/pet-village/>.
3. **The phone app** loads that live game in its WebView, so a merge changes
   what TestFlight users see on their next launch. `mobile/` native changes
   need an EAS build, which is started by hand.

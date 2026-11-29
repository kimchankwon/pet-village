# Changelog

Player-facing changes to Pet Village. Versions are numbered by the Release
version workflow after each merge to `main` (see `changelog.d/README.md`);
pull requests never edit this file or the version.

## [Unreleased]

## [1.41.3] - 2026-11-29

### Fixed
- **Phones no longer see keyboard shortcuts in the Moves, Quests, Inventory and chat hints.** They said "N ·", "Q opens the quest log", "I opens your items" and "Enter send · Esc"; on a phone they now say what a tap or Return does.

## [1.41.2] - 2026-11-29

### Fixed
- **iOS app: the email sign-in form stays above the keyboard.** The password field and the Sign in button were hidden under it; the form now scrolls the field you're typing in into view. *(Needs a new app build.)*
- **iOS app: Google sign-in says "Pet Village".** iOS's sign-in prompt read "PetVillage" (the Xcode target name). *(Needs a new app build.)*

## [1.41.1] - 2026-11-29

### Changed
- **Pull requests are checked automatically.** CI runs the typecheck, every test suite, the web build, the app's checks and a phone-sized sweep of the main scenes, and a release workflow numbers each merge.
- perf: lighter first load, 44pt chips on phones, fewer WebView re-renders (#144)
- feat: Pet Flap and a Four in a Row / Tic-tac-toe table, adapted from The SHED (#145)
- fix(scripts): validate shrink-plates --height and use fileURLToPath (#146)
- fix: iOS sweep: typing in the app, keyboard-safe pet naming, joystick bottom-left (#148)

## [1.41.0] - 2026-11-29

### Added
- **The Pet Village app** (`mobile/`): the game in a native shell with native sign-in, menu and haptics (#143).

Earlier versions were numbered by hand; their changes are in the merged pull requests on GitHub.

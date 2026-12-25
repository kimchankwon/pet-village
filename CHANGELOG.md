# Changelog

Player-facing changes to Pet Village. Versions are numbered by the Release
version workflow after each merge to `main` (see `changelog.d/README.md`);
pull requests never edit this file or the version.

## [Unreleased]

## [1.41.11] - 2026-12-26

### Changed
- **Fluffier Gemlings.** All ten are now round, fluffy pom-poms with a pale face
  and their own gem on top. If you have one at home, it keeps its name.
- **Bedtime.** Your pet hops into the Dream Bed, lies on the pillows under the
  blanket, and hops out again when it wakes.

### Fixed
- **Changing pet on a phone.** "Move in" works on the first tap while the
  keyboard is open. Before, that tap only closed the keyboard.
- **Changing your mind.** The pet picker has a Back button, and your current pet
  stays with you until the new one has moved in.

## [1.41.10] - 2026-12-26

### Added
- **Neighbours to befriend.** All 13 MINITEEN, Bongbongee and Cinnamoroll now have five hearts each, a birthday, favourite things and hundreds of new lines for the time of day, the weather and how well they know you. Chat, bring gifts and do favours. Three hearts earns a signed photo card, five earns a keepsake for your house.
- **A Journal** with three plans a day, your neighbours, a 29-piece Collection, photo cards, quests and the village news.
- **Finds.** Acorns, shells, gems and lost things turn up around the village every day. Gift them, keep them or sell them to Daniel.
- **Stage shows.** Step up to the Town stage and wave to the beat with the MINITEEN. Friday is concert night.
- **Weather, evenings and something on most days:** snow, petals, lamplight, party Sunday, treasure hunt Tuesday, market Thursday, concert Friday and fishing derby Saturday.
- **Music and sounds,** with a switch in the Journal.
- **Three rare fish,** new snacks and 12 new pieces of furniture.

### Changed
- **The app plays sideways,** edge to edge, with the stick under your left thumb and the buttons under your right. *(Needs a new app build.)*
- **Everything has been redrawn** in one soft 3D style. Your penguin turns to face every direction, and pets keep the designs you know, cleaned up.
- **Puffles are now Gemlings,** ten little creatures with a crystal on their head. If you had a puffle, it is the same pet in the same colour with the same name.
- **A smaller download.** There is far more art, yet it went from 5.3 MB to 3.1 MB.
- **Four in a Row and Tic-tac-toe boards are bigger** when you play sideways.

## [1.41.9] - 2026-11-30

### Changed
- **Convex AI guidelines and agent skills for coding agents.** `npx convex ai-files install` added `convex/_generated/ai/guidelines.md` and 34 Convex agent skills (`.agents/skills`, `.claude/skills`), and a pointer to the guidelines in `AGENTS.md`. Nothing changes in the game.

## [1.41.8] - 2026-11-29

### Changed
- **TestFlight builds upload on their own.** The iOS app's upload settings now name its App Store Connect app, so new test builds reach TestFlight without anyone answering prompts.

## [1.41.7] - 2026-11-29

### Fixed
- **iOS app: going back from the email sign-in form no longer asks "Save Password?".** iOS offered to save whatever was typed in the password box even though nobody had signed in. *(Needs a new app build.)*

## [1.41.6] - 2026-11-29

### Changed
- **Choosing a pet is easier to read on small phones.** In the app the screen no longer repeats "Pet Village" under the top bar, and the "Pick a companion, then give them a name." line is gone, so the pets and their names are drawn larger on an iPhone SE. The name field is taller and "Start adventure" is a full-size button without brackets.
- **Naming errors fit the screen and say what to do:** "Name your pet first.", "Use up to 16 letters, numbers or spaces.", "That name is taken. Try another."
- **One loading line.** The game says "Opening the village gates…" all the way in (it used to step through "Starting…", "Checking session…", "Signing in…" and "Loading sprites…"), then "Almost there…".
- **Browser: sign-in and the menu use the app's words.** "Play as guest", "Create an account", "Change penguin colour", "Keep Mochi" when you ask to change pets, and sign-in errors that say what to try next instead of "Server Error".

## [1.41.5] - 2026-11-29

### Changed
- **Mini-game buttons look like buttons.** "Rematch", "Play again", "Cast again", "Back outside" and the rest are filled, thumb-sized boxes instead of words in square brackets, and the corner button reads "‹ Back".
- **Sled Run alone just says "Solo run".** "Solo practice • multiplayer unavailable" and "1/4 RACERS ★ You are leader" no longer show when you are sledding by yourself. With friends, the corner reads "2/4 racers" and "★ You start the race".
- **Expedition's first menu is one line per foe** ("Gustave · 260 HP"). The tip on how to fight each one moved to the next menu, where you pick a difficulty.
- **Shorter how-to lines on phones:** "Tap to jump the rope. 25 jumps wins!", "Wait for “PUSH!”, then tap fast!", "Drag to aim, let go to cast. Farther casts, bigger fish.", "Tap in the green. Gold counts double. One miss and it is gone."
- **House: the "Decorate" button drops its brackets.**

## [1.41.4] - 2026-11-29

### Changed
- **iOS app: three ways in, one button each.** The first screen is "Continue with Google", "Continue with email" and "Play as guest", all on one screen on an iPhone SE. The email and password fields open when you ask for them. *(Needs a new app build.)*
- **iOS app: sign-in errors say what to do next.** "Sign-in failed. Try again." is now "That didn't work. Check your email and password, then try again." *(Needs a new app build.)*
- **iOS app: the menu is a bottom sheet.** It slides up from the bottom, with "Back to game" lowest and every button in reach of a thumb. It stays still when Reduce Motion is on. *(Needs a new app build.)*
- **iOS app: shorter, plainer menu.** "Guest. Saved on this phone only." or "Saved to your account." replaces the two-sentence note; "Change penguin colour"; "Keep Mochi" or "Change pet" when you ask to change pets; a tick on your current penguin colour. *(Needs a new app build.)*
- **iOS app: no coins in the top bar until you have a pet.** *(Needs a new app build.)*
- **Phones: the "you can do this here" line is a button.** Walk up to a door, a villager or a game booth and a green bar says what you can do ("Enter house", "Talk to Bongbongee", "Play Bump"). Tap it. It used to say "Tap — Enter house" and do nothing when tapped.
- **In the app, the pet panel is the three bars only.** The bar at the top of the screen already shows your pet's name and coins, so the panel is shorter and covers less of the village.
- **The pet panel and the bottom buttons are solid.** Bushes, signs and villagers no longer show through the words, and the buttons keep their shape over the dark edge of a small room.
- **The bottom buttons say "Inventory", not "Inv".**
- **Phone menus are easier to read.** "Tap outside to close" is larger, and a long menu row wraps before it shrinks.
- **Rooms show their name only on phones.** "Your House", "Daniel's Shop", "Cafe Cinnamon": the buttons say the rest.
- **The chat line is full size on phones.** It was drawn at about 8 pt; it now matches the rest of the game's text, and its hint has a backing so it reads over the snow.
- **Clearer words:** "Play Skip Rope", "Play Sled Run", "Start an Expedition", "Go fishing · 5 bait", "Talk to Cinna", "Pet clothes · sold at Cafe Cinnamon", "No quests yet. Talk to Bongbongee in Town."

### Fixed
- **iOS app: the "PET VILLAGE" title no longer slides under the Dynamic Island** when the keyboard opens on the sign-in screen. *(Needs a new app build.)*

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

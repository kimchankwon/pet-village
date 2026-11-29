# Pet Village for iOS and Android

An Expo app that puts the village in your pocket. It is built the same way as
click-trackz and the-shed-mobile: Expo SDK 58, expo-router under `src/app`, and
Convex Auth with tokens kept in the device keychain.

## How it fits together

The game is still the Phaser game in `../src`. The app shows it in a WebView in
*embedded mode* (`?embed=native`), and owns everything around it:

| Native (this app) | Game (WebView) |
|---|---|
| Sign in: Google, email/password, or play as guest | Everything you play |
| Top bar: menu button, pet name, live coin count | Hides its own web top bar |
| Menu: penguin colour, names, change pet, sign out | Applies those changes |
| Haptics, keep-awake, Android back, app backgrounding | Flushes saves when the app goes to the background |

The two sides talk through `../src/embed/protocol.ts`. Both sides parse every
message there and drop any malformed one. Signing in happens natively, because
Google refuses OAuth inside a WebView. The app then hands the game its Convex
token.

## Run it

```sh
cd mobile
npm install
EXPO_PUBLIC_CONVEX_URL=https://striped-lion-699.convex.cloud npx expo start
```

The app and the game must use the same Convex deployment. Otherwise the game
rejects the app's sign-in token.

| Game served from | Use this `EXPO_PUBLIC_CONVEX_URL` |
|---|---|
| GitHub Pages (the default) | the prod deployment (`striped-lion-699`), as every `eas.json` profile does |
| A local `npm run dev:frontend` | the dev deployment in your `.env.local` (`graceful-bear-184`) |

| Variable | Default | What it is |
|---|---|---|
| `EXPO_PUBLIC_CONVEX_URL` | none (required) | The Convex deployment. Every `eas.json` profile sets it to prod, to match the hosted game. |
| `EXPO_PUBLIC_GAME_URL` | `https://kimchankwon.github.io/pet-village/` | Where the game is served |

To try local game changes on a phone:

1. Run `npm run dev:frontend -- --host` at the repo root.
2. Set `EXPO_PUBLIC_GAME_URL=http://<your LAN IP>:5173/pet-village/`.

`react-native-webview` ships in Expo Go, so Expo Go works for everything except
Google sign-in. Google sign-in needs a development build, because the redirect
returns to the `petvillage://` scheme.

## Before it works against production

1. **Deploy the game.** Embedded mode lives in the web build, so merge to `main`
   to update GitHub Pages. Until then, the hosted game ignores the app's
   messages.
2. **Deploy Convex.** `convex/auth.ts` now accepts the app's `petvillage://`
   redirect. Push it to both deployments (`npx convex deploy`), or native Google
   sign-in fails with "Invalid redirectTo".
3. **TestFlight.** The EAS project is `@xtectra/pet-village`. The first iOS
   build needs an interactive Apple login, so EAS can create the distribution
   certificate, the provisioning profile and the App Store Connect app:

   ```sh
   cd mobile
   npx eas-cli@latest build --platform ios --profile production --auto-submit
   ```

   After that first run, the credentials live on EAS, so later builds can run
   non-interactively (`--non-interactive`).

## Check it

```sh
npm run typecheck
npm test
EXPO_OFFLINE=1 npx expo export --platform ios --platform android   # Metro bundles
EXPO_OFFLINE=1 npx expo export --platform web                      # web build, uses an iframe
```

The web build hosts the game in an iframe instead of a WebView, so you can test
the whole app in a desktop browser.

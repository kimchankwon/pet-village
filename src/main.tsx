import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { ConvexProviderWithAuth, ConvexReactClient } from 'convex/react';
import { App, EmbeddedApp } from './App';
import { getEmbedSession, isEmbedded, subscribeEmbedSession } from './embed/nativeBridge';
import '@fontsource/jua/latin-400.css';
import '@fontsource-variable/nunito/wght.css';
import { gameFonts } from './ui/theme';
import './styles.css';

void gameFonts();

const url = import.meta.env.VITE_CONVEX_URL;
if (!url) {
  throw new Error('Missing VITE_CONVEX_URL — run `npx convex dev` and check .env.local');
}

const convex = new ConvexReactClient(url);

/**
 * Inside the native app, sign-in happens natively (Google refuses OAuth in a
 * WebView) and native hands us its Convex token. This hook adapts that token to
 * what ConvexProviderWithAuth expects, so useConvexAuth and the Authenticated
 * gates behave exactly as they do on the web.
 */
function useNativeAuth() {
  const session = useSyncExternalStore(subscribeEmbedSession, getEmbedSession);
  const token = session?.mode === 'cloud' ? session.token : null;
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const fetchAccessToken = useCallback(async () => tokenRef.current, []);
  // A refreshed token needs no re-render: Convex calls fetchAccessToken again
  // when the old one expires, and the ref hands it the latest.
  const isLoading = session === null;
  const isAuthenticated = token !== null;
  return useMemo(
    () => ({ isLoading, isAuthenticated, fetchAccessToken }),
    [isLoading, isAuthenticated, fetchAccessToken],
  );
}

createRoot(document.getElementById('root')!).render(
  isEmbedded() ? (
    <ConvexProviderWithAuth client={convex} useAuth={useNativeAuth}>
      <EmbeddedApp />
    </ConvexProviderWithAuth>
  ) : (
    <ConvexAuthProvider client={convex}>
      <App />
    </ConvexAuthProvider>
  ),
);

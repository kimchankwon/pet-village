/**
 * The game's side of the native-app bridge. Inside the Pet Village app the game
 * runs in a WebView (or an iframe on the app's web build); outside it, every
 * function here is a no-op and `isEmbedded()` is false.
 */
import { parseNativeToGame, type EmbedSession, type GameToNative, type NativeToGame } from './protocol';

type RNWebViewWindow = Window & { ReactNativeWebView?: { postMessage(data: string): void } };

const embedded =
  typeof window !== 'undefined' &&
  (new URLSearchParams(window.location.search).get('embed') === 'native' ||
    Boolean((window as RNWebViewWindow).ReactNativeWebView));

export function isEmbedded(): boolean {
  return embedded;
}

export function postToNative(message: GameToNative) {
  if (!embedded) return;
  const data = JSON.stringify(message);
  const rn = (window as RNWebViewWindow).ReactNativeWebView;
  if (rn) rn.postMessage(data);
  else if (window.parent !== window) window.parent.postMessage(data, '*');
}

const listeners = new Set<(message: NativeToGame) => void>();
let session: EmbedSession | null = null;
const sessionListeners = new Set<() => void>();

function receive(event: MessageEvent) {
  // The iframe host is the only legitimate sender on the web build.
  if (!(window as RNWebViewWindow).ReactNativeWebView && event.source !== window.parent) return;
  const message = parseNativeToGame(event.data);
  if (!message) return;
  if (message.type === 'session') {
    session = message.session;
    sessionListeners.forEach((notify) => notify());
  }
  listeners.forEach((listener) => listener(message));
}

if (embedded) {
  window.addEventListener('message', receive);
  // Android's WebView dispatches injected messages on document, not window.
  document.addEventListener('message', receive as unknown as EventListener);
}

export function onNativeMessage(listener: (message: NativeToGame) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Latest session native sent, or null before the first one arrives. */
export function getEmbedSession(): EmbedSession | null {
  return session;
}

export function subscribeEmbedSession(notify: () => void): () => void {
  sessionListeners.add(notify);
  return () => sessionListeners.delete(notify);
}

export function hapticFeedback(style: 'light' | 'medium' | 'success' | 'warning') {
  postToNative({ type: 'haptic', style });
}

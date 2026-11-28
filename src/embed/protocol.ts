/**
 * Messages between the native Pet Village app and the game running inside its
 * WebView. Shared by both sides (mobile/ imports this file), so it stays free
 * of DOM and React Native types.
 *
 * Native owns sign-in, the game menu and app lifecycle; the game owns play.
 */

export type HapticStyle = 'light' | 'medium' | 'success' | 'warning';

/** Who is playing. Guests keep a local save inside the WebView. */
export type EmbedSession = { mode: 'guest' } | { mode: 'cloud'; token: string | null };

export type NativeToGame =
  | { type: 'session'; session: EmbedSession }
  | { type: 'penguinColor'; id: string }
  | { type: 'changePet' }
  | { type: 'rename'; requestId: string; displayName: string; petName: string }
  /** App went to the background: flush saves now, the OS may kill us next. */
  | { type: 'background' }
  | { type: 'foreground' }
  /** The native menu opened or closed; the game holds input while it is up. */
  | { type: 'menu'; open: boolean };

/** What the native menu shows about the current player. */
export interface GameProfile {
  petName: string;
  displayName: string;
  penguinColor: string;
  coins: number;
}

export type GameToNative =
  | { type: 'ready' }
  | { type: 'profile'; profile: GameProfile }
  /** Esc, Android back, or any in-game "leave" asks native to show the menu. */
  | { type: 'openMenu' }
  | { type: 'haptic'; style: HapticStyle }
  | { type: 'renameResult'; requestId: string; error: string | null }
  /** The cloud token was rejected; native should refresh or sign out. */
  | { type: 'authExpired' };

const HAPTICS: readonly HapticStyle[] = ['light', 'medium', 'success', 'warning'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function decode(raw: unknown): Record<string, unknown> | null {
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return isRecord(raw) && typeof raw.type === 'string' ? raw : null;
}

/** Parse a message from native. Anything malformed is dropped, not trusted. */
export function parseNativeToGame(raw: unknown): NativeToGame | null {
  const m = decode(raw);
  if (!m) return null;
  switch (m.type) {
    case 'session': {
      const s = m.session;
      if (!isRecord(s)) return null;
      if (s.mode === 'guest') return { type: 'session', session: { mode: 'guest' } };
      if (s.mode === 'cloud' && (typeof s.token === 'string' || s.token === null)) {
        return { type: 'session', session: { mode: 'cloud', token: s.token } };
      }
      return null;
    }
    case 'penguinColor':
      return typeof m.id === 'string' ? { type: 'penguinColor', id: m.id } : null;
    case 'changePet':
    case 'background':
    case 'foreground':
      return { type: m.type };
    case 'rename':
      return typeof m.requestId === 'string' && typeof m.displayName === 'string' && typeof m.petName === 'string'
        ? { type: 'rename', requestId: m.requestId, displayName: m.displayName, petName: m.petName }
        : null;
    case 'menu':
      return typeof m.open === 'boolean' ? { type: 'menu', open: m.open } : null;
    default:
      return null;
  }
}

/** Parse a message from the game. */
export function parseGameToNative(raw: unknown): GameToNative | null {
  const m = decode(raw);
  if (!m) return null;
  switch (m.type) {
    case 'ready':
    case 'openMenu':
    case 'authExpired':
      return { type: m.type };
    case 'haptic':
      return HAPTICS.includes(m.style as HapticStyle) ? { type: 'haptic', style: m.style as HapticStyle } : null;
    case 'renameResult':
      return typeof m.requestId === 'string' && (typeof m.error === 'string' || m.error === null)
        ? { type: 'renameResult', requestId: m.requestId, error: m.error }
        : null;
    case 'profile': {
      const p = m.profile;
      if (!isRecord(p)) return null;
      const { petName, displayName, penguinColor, coins } = p;
      if (typeof petName !== 'string' || typeof displayName !== 'string') return null;
      if (typeof penguinColor !== 'string' || typeof coins !== 'number') return null;
      return { type: 'profile', profile: { petName, displayName, penguinColor, coins } };
    }
    default:
      return null;
  }
}

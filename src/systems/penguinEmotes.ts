export const PENGUIN_EMOTES = ['dance', 'wave', 'breakdance', 'sit', 'hiphop'] as const;
export type PenguinEmote = (typeof PENGUIN_EMOTES)[number];

export function isPenguinEmote(value: unknown): value is PenguinEmote {
  return typeof value === 'string' && (PENGUIN_EMOTES as readonly string[]).includes(value);
}

export type PenguinEmoteConfig = {
  id: PenguinEmote;
  label: string;
  localTextureKey: string;
  frameCount: number;
  frameMs: number;
  loop: boolean;
};

export const PENGUIN_EMOTE_CONFIG: Record<PenguinEmote, PenguinEmoteConfig> = {
  dance: { id: 'dance', label: 'Dance', localTextureKey: 'penguin-dance', frameCount: 24, frameMs: 80, loop: true },
  wave: { id: 'wave', label: 'Wave', localTextureKey: 'penguin-wave', frameCount: 8, frameMs: 130, loop: false },
  breakdance: { id: 'breakdance', label: 'Breakdance', localTextureKey: 'penguin-breakdance', frameCount: 16, frameMs: 75, loop: true },
  sit: { id: 'sit', label: 'Sit', localTextureKey: 'penguin-sit', frameCount: 2, frameMs: 600, loop: true },
  hiphop: { id: 'hiphop', label: 'Hip hop', localTextureKey: 'penguin-hiphop', frameCount: 16, frameMs: 65, loop: true },
};

export const PENGUIN_EMOTE_MENU: readonly PenguinEmote[] = [
  'dance',
  'wave',
  'breakdance',
  'sit',
  'hiphop',
];

export function remotePenguinEmoteTextureKey(emote: PenguinEmote, color: string) {
  const safe = color && color.length > 0 ? color : 'blue';
  return `penguin-remote-${safe}-${emote}`;
}

/**
 * Frame index for an emote after `elapsedMs`. One-shots return null when done;
 * loops always return a valid index.
 */
export function emoteAnimationFrame(
  emote: PenguinEmote,
  elapsedMs: number,
): number | null {
  const cfg = PENGUIN_EMOTE_CONFIG[emote];
  if (elapsedMs < 0) return 0;
  const index = Math.floor(elapsedMs / cfg.frameMs);
  if (cfg.loop) return index % cfg.frameCount;
  if (index < 0 || index >= cfg.frameCount) return null;
  return index;
}

export function isPenguinEmoteTexture(key: string): boolean {
  for (const emote of PENGUIN_EMOTES) {
    if (key === PENGUIN_EMOTE_CONFIG[emote].localTextureKey) return true;
    if (key.startsWith('penguin-remote-') && key.endsWith(`-${emote}`)) return true;
  }
  return false;
}

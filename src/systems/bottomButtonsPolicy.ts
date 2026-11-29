import { isPortraitDesign } from '../game/viewport';
import { CHIP_ROW_EDGE, CHIP_ROW_H } from './hudLayout';

/**
 * Tight layout when the canvas is portrait, touch-first, or just too narrow.
 * Kept free of Phaser so unit tests can import it without a browser `window`.
 */
export function isBottomButtonsCompact(input: {
  touch: boolean;
  width: number;
  height: number;
}): boolean {
  if (input.touch) return true;
  if (isPortraitDesign(input.width, input.height)) return true;
  return input.width < 720;
}

/** What a chip says: `name` in full, `short` when space is tight, `key` as the shortcut hint. */
export type ChipLabel = { name: string; short?: string; key?: string };

/**
 * How a chip row is drawn, roomiest first. The first three keep the full type
 * size and only shorten the words, so a five-chip row on desktop still reads
 * like a three-chip row. `compact` is the touch / portrait row: bare short
 * names (a key hint means nothing on a phone, and the chip's box already reads
 * as a button) at a fixed tap-sized height; `tight` is its fallback, with the
 * short names, when even that row is wider than the screen.
 */
export type ChipTier = 'full' | 'keyed' | 'short' | 'compact' | 'tight';

export const CHIP_TIERS: readonly ChipTier[] = ['full', 'keyed', 'short', 'compact'];
const COMPACT_TIERS: readonly ChipTier[] = ['compact', 'tight'];

/**
 * Sizes in UI px (multiply by the scene's UI scale). `rowH`, when set, fixes the
 * chip height (padY is then derived from it) and anchors the row to the bottom
 * edge at `edge`; otherwise the chip is padY-padded text centred 18px above it.
 */
export const CHIP_STYLE: Record<
  ChipTier,
  { fontSize: number; padX: number; padY: number; gap: number; edge: number; rowH?: number }
> = {
  full: { fontSize: 17, padX: 12, padY: 9, gap: 12, edge: 16 },
  keyed: { fontSize: 17, padX: 12, padY: 9, gap: 12, edge: 16 },
  short: { fontSize: 17, padX: 12, padY: 9, gap: 12, edge: 16 },
  compact: { fontSize: 12, padX: 10, padY: 0, gap: 6, edge: CHIP_ROW_EDGE, rowH: CHIP_ROW_H },
  tight: { fontSize: 11, padX: 6, padY: 0, gap: 4, edge: CHIP_ROW_EDGE, rowH: CHIP_ROW_H },
};

export function chipText(chip: ChipLabel, tier: ChipTier): string {
  const short = chip.short ?? chip.name;
  switch (tier) {
    case 'full':
      return chip.key ? `[ ${chip.name} · ${chip.key} ]` : `[ ${chip.name} ]`;
    case 'keyed':
      return chip.key ? `[ ${short} · ${chip.key} ]` : `[ ${short} ]`;
    case 'short':
      return `[${short}]`;
    case 'compact':
      // Tap-sized chips have room for the whole word on every current phone.
      return chip.name;
    case 'tight':
      return short;
  }
}

/** Tiers worth trying for this canvas, in order. Touch/portrait/narrow go straight to compact. */
export function chipTiersFor(input: { touch: boolean; width: number; height: number }): readonly ChipTier[] {
  return isBottomButtonsCompact(input) ? COMPACT_TIERS : CHIP_TIERS;
}

/** First tier whose row fits; the last tier when none does. */
export function pickChipTier(tiers: readonly ChipTier[], fits: (tier: ChipTier) => boolean): ChipTier {
  for (const tier of tiers) if (fits(tier)) return tier;
  return tiers[tiers.length - 1] ?? 'compact';
}

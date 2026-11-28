import { isPortraitDesign } from '../game/viewport';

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
 * like a three-chip row; `compact` shrinks the type and is the touch layout.
 */
export type ChipTier = 'full' | 'keyed' | 'short' | 'compact';

export const CHIP_TIERS: readonly ChipTier[] = ['full', 'keyed', 'short', 'compact'];

export const CHIP_STYLE: Record<
  ChipTier,
  { fontSize: number; padX: number; padY: number; gap: number; edge: number }
> = {
  full: { fontSize: 17, padX: 12, padY: 9, gap: 12, edge: 16 },
  keyed: { fontSize: 17, padX: 12, padY: 9, gap: 12, edge: 16 },
  short: { fontSize: 17, padX: 12, padY: 9, gap: 12, edge: 16 },
  // Padding matches what touch rows have always drawn (the old 7/6 never applied).
  compact: { fontSize: 12, padX: 12, padY: 9, gap: 6, edge: 10 },
};

export function chipText(chip: ChipLabel, tier: ChipTier): string {
  const short = chip.short ?? chip.name;
  switch (tier) {
    case 'full':
      return chip.key ? `[ ${chip.name} · ${chip.key} ]` : `[ ${chip.name} ]`;
    case 'keyed':
      return chip.key ? `[ ${short} · ${chip.key} ]` : `[ ${short} ]`;
    case 'short':
    case 'compact':
      return `[${short}]`;
  }
}

/** Tiers worth trying for this canvas, in order. Touch/portrait/narrow go straight to compact. */
export function chipTiersFor(input: { touch: boolean; width: number; height: number }): readonly ChipTier[] {
  return isBottomButtonsCompact(input) ? ['compact'] : CHIP_TIERS;
}

/** First tier whose row fits; the last tier when none does. */
export function pickChipTier(tiers: readonly ChipTier[], fits: (tier: ChipTier) => boolean): ChipTier {
  for (const tier of tiers) if (fits(tier)) return tier;
  return tiers[tiers.length - 1] ?? 'compact';
}

// Argument parsing for scripts/shrink-plates.mts, kept separate so it can be
// tested without touching any assets.

export const DEFAULT_PLATE_HEIGHT = 180;
/**
 * The game treats a villager texture 64 rows or shorter as a classic grid
 * frame (miniteenUsesSourcePlate), with a different scale and filter. A plate
 * shrunk to that size would be misread in game and skipped by later runs, so
 * targets must stay above it.
 */
export const CLASSIC_FRAME_MAX_HEIGHT = 64;

/**
 * The target plate height from argv: `--height N`, or the default. Returns an
 * error message instead of a number when N is missing, not a whole number, or
 * not taller than a classic frame, so the script can stop before writing.
 */
export function parseTargetHeight(argv) {
  const at = argv.indexOf('--height');
  if (at < 0) return { height: DEFAULT_PLATE_HEIGHT };
  const raw = argv[at + 1];
  const height = Number(raw);
  if (raw === undefined || raw.trim() === '' || !Number.isInteger(height)) {
    return { error: `--height needs a whole number of rows (got ${raw === undefined ? 'nothing' : JSON.stringify(raw)})` };
  }
  if (height <= CLASSIC_FRAME_MAX_HEIGHT) {
    return { error: `--height must be above ${CLASSIC_FRAME_MAX_HEIGHT}; shorter textures read as classic grid frames in game` };
  }
  return { height };
}

/**
 * Penguin colourways, shared by the game (pixelart.ts derives shade and
 * highlight from each base) and the native app's colour picker.
 */
export const PENGUIN_COLOUR_LIST = [
  // Default blue sampled toward the classic CP sticker / Tenor gif look
  { id: 'blue', label: 'Blue', base: '#0090d0' },
  { id: 'green', label: 'Green', base: '#009000' },
  { id: 'pink', label: 'Pink', base: '#f03090' },
  { id: 'black', label: 'Black', base: '#303030' },
  { id: 'red', label: 'Red', base: '#c00000' },
  { id: 'purple', label: 'Purple', base: '#9000f0' },
  { id: 'orange', label: 'Orange', base: '#f06000' },
  { id: 'darkpurple', label: 'Dark Purple', base: '#600090' },
  { id: 'brown', label: 'Brown', base: '#906000' },
  { id: 'peach', label: 'Peach', base: '#f06060' },
  { id: 'darkgreen', label: 'Dark Green', base: '#006000' },
  { id: 'lightblue', label: 'Light Blue', base: '#40b0e8' },
] as const;

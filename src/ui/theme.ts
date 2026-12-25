export const HEAD_FONT = "'Jua', 'Nunito Variable', sans-serif";
export const BODY_FONT = "'Nunito Variable', 'Jua', sans-serif";

export const TINT = {
  ink: '#4a3a5a',
  soft: '#6f5f82',
  faint: '#a497b4',
  rose: '#f7cac9',
  blush: '#fdeeee',
  deep: '#c4456a',
  sky: '#92a8d1',
  mist: '#e6ecf8',
  paper: '#fffaf6',
  line: '#f0dfe4',
  gold: '#ffcf5a',
  honey: '#fff3d1',
  mint: '#8fd3b6',
  leaf: '#2f8463',
  alert: '#c93f3f',
  white: '#ffffff',
} as const;

export const hue = (colour: string) => parseInt(colour.slice(1, 7), 16);

export const gameFonts = () =>
  Promise.allSettled(['24px Jua', '16px "Nunito Variable"', 'bold 16px "Nunito Variable"'].map((font) => document.fonts.load(font)));

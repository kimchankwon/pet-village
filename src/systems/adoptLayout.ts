export type AdoptGroup = 'classic' | 'mascot' | 'puffle';

export interface Point {
  x: number;
  y: number;
}

export interface CardSize {
  w: number;
  h: number;
}

export interface AdoptPlan {
  k: number;
  title: Point | null;
  choose: Point;
  back: Point;
  headings: Partial<Record<AdoptGroup, Point>>;
  cells: Record<AdoptGroup, Point[]>;
  cards: Record<AdoptGroup, CardSize>;
  preview: { x: number; y: number; tall: number } | null;
  form: { x: number; label: number; input: number; error: number; start: number; wide: number };
}

export interface SideInsets {
  left: number;
  right: number;
}

export const ADOPT_GROUP_SIZES: Record<AdoptGroup, number> = { classic: 7, mascot: 3, puffle: 10 };

const ORDER: AdoptGroup[] = ['classic', 'mascot', 'puffle'];
const TOTAL = ORDER.reduce((sum, group) => sum + ADOPT_GROUP_SIZES[group], 0);
const LANDSCAPE = { perRow: 7, cardW: 116, cardH: 112, gap: 10, head: 58, panel: 250 };
const PORTRAIT = {
  classic: { spacing: 88, cardH: 84, cap: 4 },
  mascot: { spacing: 120, cardH: 100, cap: 3 },
  puffle: { spacing: 72, cardH: 88, cap: 5 },
} as const;
const MIN_K = 0.6;

function shrinkToFit(from: number, fits: (k: number) => boolean): number {
  let k = from;
  while (k > MIN_K && !fits(k)) k = Math.max(MIN_K, k - 0.05);
  return k;
}

function landscape(width: number, height: number, uiScale: number, insets: SideInsets): AdoptPlan {
  const rows = Math.ceil(TOTAL / LANDSCAPE.perRow);
  const gridTall = (k: number) => (LANDSCAPE.head + rows * (LANDSCAPE.cardH + LANDSCAPE.gap)) * k;
  const k = shrinkToFit(Math.max(1, uiScale), (size) => gridTall(size) <= height - 24 && LANDSCAPE.panel * size <= width * 0.42);
  const margin = 16 * k;
  const panelW = LANDSCAPE.panel * k;
  const left = Math.max(insets.left, margin);
  const right = Math.max(insets.right, margin);
  const gridW = width - left - right - panelW - margin;
  const pitch = Math.min((LANDSCAPE.cardW + LANDSCAPE.gap) * k, gridW / LANDSCAPE.perRow);
  const slack = Math.max(0, (gridW - pitch * LANDSCAPE.perRow) / 3);
  const gridX = left + slack;
  const top = Math.max(8 * k, (height - gridTall(k)) / 2);
  const cardH = LANDSCAPE.cardH * k;
  const middle = gridX + (pitch * LANDSCAPE.perRow) / 2;

  let index = 0;
  const cells = {} as AdoptPlan['cells'];
  for (const group of ORDER) {
    cells[group] = Array.from({ length: ADOPT_GROUP_SIZES[group] }, () => {
      const row = Math.floor(index / LANDSCAPE.perRow);
      const inRow = Math.min(LANDSCAPE.perRow, TOTAL - row * LANDSCAPE.perRow);
      const x = middle + ((index % LANDSCAPE.perRow) - (inRow - 1) / 2) * pitch;
      index += 1;
      return { x, y: top + LANDSCAPE.head * k + row * (cardH + LANDSCAPE.gap * k) + cardH / 2 };
    });
  }
  const card = { w: pitch - LANDSCAPE.gap * k, h: cardH };
  const panelX = width - right - slack - panelW / 2;
  const bottom = top + gridTall(k);
  const start = bottom - 34 * k;
  return {
    k,
    title: null,
    choose: { x: middle, y: top + (LANDSCAPE.head / 2) * k - 2 * k },
    back: { x: gridX + (LANDSCAPE.gap / 2) * k, y: top + (LANDSCAPE.head / 2) * k - 2 * k },
    headings: {},
    cells,
    cards: { classic: card, mascot: card, puffle: card },
    preview: { x: panelX, y: top + 172 * k, tall: 128 * k },
    form: { x: panelX, label: start - 126 * k, input: start - 92 * k, error: start - 50 * k, start, wide: panelW },
  };
}

function portraitAt(width: number, height: number, k: number, hostTitled: boolean): { plan: AdoptPlan; tall: number } {
  const middle = width / 2;
  let y = hostTitled ? 0 : 36 * k;
  const title = hostTitled ? null : { x: middle, y };
  const choose = { x: middle, y: (y += (hostTitled ? 26 : 32) * k) };
  const headings: AdoptPlan['headings'] = {};
  const cells = {} as AdoptPlan['cells'];
  const cards = {} as AdoptPlan['cards'];
  for (const group of ORDER) {
    const look = PORTRAIT[group];
    const count = ADOPT_GROUP_SIZES[group];
    const perRow = Math.max(1, Math.min(count, look.cap, Math.floor((width - 16) / (look.spacing * k))));
    const pitch = Math.min(look.spacing * k, (width - 16) / perRow);
    const cardH = look.cardH * k;
    headings[group] = { x: middle, y: (y += 30 * k) };
    const first = y + 14 * k + cardH / 2;
    cells[group] = Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, count - row * perRow);
      return { x: middle + ((i % perRow) - (inRow - 1) / 2) * pitch, y: first + row * (cardH + 10 * k) };
    });
    cards[group] = { w: pitch - 8 * k, h: cardH };
    y = cells[group].at(-1)!.y + cardH / 2;
  }
  const label = (y += 30 * k);
  const input = (y += 42 * k);
  const error = (y += 36 * k);
  const start = (y += 40 * k);
  y += 30 * k;
  const lift = Math.max(0, Math.round((height - y) / 2));
  const drop = (point: Point): Point => ({ x: point.x, y: point.y + lift });
  return {
    tall: y,
    plan: {
      k,
      title: title && drop(title),
      choose: drop(choose),
      back: drop({ x: 8 * k, y: (title ?? choose).y }),
      headings: Object.fromEntries(ORDER.map((group) => [group, drop(headings[group]!)])),
      cells: { classic: cells.classic.map(drop), mascot: cells.mascot.map(drop), puffle: cells.puffle.map(drop) },
      cards,
      preview: null,
      form: { x: middle, label: label + lift, input: input + lift, error: error + lift, start: start + lift, wide: width - 32 * k },
    },
  };
}

export function adoptLayout(
  width: number,
  height: number,
  portrait: boolean,
  uiScale: number,
  hostTitled = false,
  insets: SideInsets = { left: 0, right: 0 },
): AdoptPlan {
  if (!portrait) return landscape(width, height, uiScale, insets);
  const k = shrinkToFit(Math.max(1, uiScale), (size) => portraitAt(width, height, size, hostTitled).tall <= height - 16);
  return k < 1 ? landscape(width, height, uiScale, insets) : portraitAt(width, height, k, hostTitled).plan;
}

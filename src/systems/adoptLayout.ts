/**
 * Where everything on the Adopt screen goes, as plain numbers (no Phaser).
 *
 * Landscape keeps the original 800×600 layout exactly. Portrait phones get a
 * 640-wide canvas shown in ~370 CSS px, so the same layout would render at
 * ~0.6 size in a thin middle band; there every size is scaled by `k` (up to
 * the UI scale, but only as far as still fits) and long rows wrap.
 */

export type AdoptGroup = 'classic' | 'mascot' | 'puffle';

export interface RowPlan {
  heading: number;
  /** Centre y of each wrapped row of cards. */
  rows: number[];
  perRow: number;
  spacing: number;
  cardW: number;
  cardH: number;
}

export interface AdoptPlan {
  k: number;
  /** Null when the host already shows the game's name (the app's top bar). */
  title: number | null;
  choose: number;
  groups: Record<AdoptGroup, RowPlan>;
  nameLabel: number;
  nameInput: number;
  error: number;
  start: number;
}

export const ADOPT_GROUP_SIZES: Record<AdoptGroup, number> = { classic: 7, mascot: 3, puffle: 10 };

const BASE = {
  classic: { spacing: 88, cardH: 84 },
  // Portrait: three friends share a row on a 640-wide canvas.
  mascot: { spacing: 140, portraitSpacing: 120, cardH: 100 },
  puffle: { spacing: 72, cardH: 88 },
} as const;

function row(width: number, n: number, spacing: number, cardH: number, k: number, heading: number, first: number, perRowCap: number): RowPlan {
  const perRow = Math.max(1, Math.min(n, perRowCap));
  const s = Math.min(spacing, (width - 16) / perRow);
  const pitch = cardH + 10 * k;
  const count = Math.ceil(n / perRow);
  return {
    heading,
    rows: Array.from({ length: count }, (_, i) => first + i * pitch),
    perRow,
    spacing: s,
    cardW: Math.min(180 * k, s - 8 * k),
    cardH,
  };
}

function landscape(width: number, height: number): AdoptPlan {
  const oy = Math.max(0, Math.round((height - 600) / 2));
  const n = ADOPT_GROUP_SIZES;
  return {
    k: 1,
    title: oy + 36,
    choose: oy + 68,
    groups: {
      classic: row(width, n.classic, BASE.classic.spacing, BASE.classic.cardH, 1, oy + 113, oy + 168, n.classic),
      mascot: row(width, n.mascot, BASE.mascot.spacing, BASE.mascot.cardH, 1, oy + 232, oy + 288, n.mascot),
      puffle: row(width, n.puffle, BASE.puffle.spacing, BASE.puffle.cardH, 1, oy + 352, oy + 408, n.puffle),
    },
    nameLabel: oy + 468,
    nameInput: oy + 500,
    error: oy + 534,
    start: oy + 568,
  };
}

function portraitAt(width: number, k: number, hostTitled: boolean): { plan: AdoptPlan; height: number } {
  const n = ADOPT_GROUP_SIZES;
  const fit = (spacing: number) => Math.max(1, Math.floor((width - 16) / (spacing * k)));
  // Every line dropped here buys a bigger k: the whole screen has to fit
  // without scrolling, so on a short phone the pets and their names grow.
  let y = hostTitled ? 0 : 36 * k;
  const title = hostTitled ? null : y;
  const choose = (y += (hostTitled ? 26 : 32) * k);

  const group = (count: number, spacing: number, cardH: number, cap: number) => {
    const heading = (y += 30 * k);
    const plan = row(width, count, spacing * k, cardH * k, k, heading, heading + 14 * k + (cardH * k) / 2, cap);
    y = plan.rows[plan.rows.length - 1]! + (cardH * k) / 2;
    return plan;
  };
  // Even wraps read better than 6+1 or 9+1.
  const classic = group(n.classic, BASE.classic.spacing, BASE.classic.cardH, Math.min(4, fit(BASE.classic.spacing)));
  const mascot = group(n.mascot, BASE.mascot.portraitSpacing, BASE.mascot.cardH, fit(BASE.mascot.portraitSpacing));
  const puffle = group(n.puffle, BASE.puffle.spacing, BASE.puffle.cardH, Math.min(5, fit(BASE.puffle.spacing)));

  const nameLabel = (y += 30 * k);
  // Room for a 40pt field, a line of error text and a 44pt button.
  const nameInput = (y += 42 * k);
  const error = (y += 36 * k);
  const start = (y += 40 * k);
  y += 30 * k;
  return { plan: { k, title, choose, groups: { classic, mascot, puffle }, nameLabel, nameInput, error, start }, height: y };
}

function shift(plan: AdoptPlan, dy: number): AdoptPlan {
  const g = (r: RowPlan): RowPlan => ({ ...r, heading: r.heading + dy, rows: r.rows.map((v) => v + dy) });
  return {
    ...plan,
    title: plan.title === null ? null : plan.title + dy,
    choose: plan.choose + dy,
    groups: { classic: g(plan.groups.classic), mascot: g(plan.groups.mascot), puffle: g(plan.groups.puffle) },
    nameLabel: plan.nameLabel + dy,
    nameInput: plan.nameInput + dy,
    error: plan.error + dy,
    start: plan.start + dy,
  };
}

/**
 * @param portrait whether the canvas is a portrait design (isPortraitDesign)
 * @param uiScale how much bigger UI should be to read at CSS size (uiScaleFor)
 * @param hostTitled the host shows "Pet Village" itself (the app), so the portrait layout skips its own title
 */
export function adoptLayout(width: number, height: number, portrait: boolean, uiScale: number, hostTitled = false): AdoptPlan {
  if (!portrait) return landscape(width, height);
  let k = Math.max(1, uiScale);
  let result = portraitAt(width, k, hostTitled);
  while (k > 1 && result.height > height - 16) {
    k = Math.max(1, k - 0.05);
    result = portraitAt(width, k, hostTitled);
  }
  // Barely-portrait canvases (a squarish window) can't fit the wrapped layout
  // even at 1×; the original single-row layout always fits 600px.
  if (result.height > height) return landscape(width, height);
  return shift(result.plan, Math.max(0, Math.round((height - result.height) / 2)));
}

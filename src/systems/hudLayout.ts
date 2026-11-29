import { isPortraitDesign, uiScaleFor } from '../game/viewport';

/*
 * Where the hub HUD pieces sit. Every size here is in UI px: multiply by `k`
 * (sceneUiScale) to get camera px. k is 1 on desktop, so desktop geometry is
 * the plain constants; portrait phones show the canvas below 1:1 and k undoes
 * that, so the HUD reads at its design size in CSS px.
 *
 * Landscape: HUD bottom-left (above the joystick on touch), chips bottom-right.
 * Portrait: the chip row runs along the bottom edge, and the HUD and joystick
 * sit side by side above it — a phone is too narrow for chips beside the HUD.
 */

export const HUD_PAD = 10;
export const HUD_PANEL_W = 190;
export const HUD_PANEL_H = 128;
export const JOYSTICK_RADIUS = 54;
export const PROMPT_BOTTOM_OFFSET = 76;
const PROMPT_GAP = 8;
/** Landscape joystick inset from the bottom-left corner. */
const JOYSTICK_PAD = 22;
/** Compact (touch / portrait) chip row: chip height (44 = the minimum comfortable tap target in CSS px / pt) and inset from the bottom edge. */
export const CHIP_ROW_H = 44;
export const CHIP_ROW_EDGE = 8;

export type Rect = { x: number; y: number; w: number; h: number };

/** UI scale for a scene's scale manager (design px per CSS px, never below 1). */
export function sceneUiScale(scale: { displaySize: { width: number }; width: number }): number {
  return uiScaleFor(scale.displaySize.width, scale.width);
}

/** Camera px reserved along the bottom edge by the portrait chip row (0 in landscape). */
export function chipBandHeight(camW: number, camH: number, k = 1): number {
  return isPortraitDesign(camW, camH) ? (CHIP_ROW_EDGE + CHIP_ROW_H) * k : 0;
}

export function hudPanel(camW: number, camH: number, touch: boolean, k = 1): Rect {
  const w = HUD_PANEL_W * k;
  const h = HUD_PANEL_H * k;
  const pad = HUD_PAD * k;
  if (!touch || isPortraitDesign(camW, camH)) {
    return { x: pad, y: camH - chipBandHeight(camW, camH, k) - pad - h, w, h };
  }
  // Touch landscape: the joystick owns the corner, the HUD stacks above it.
  const stick = joystickCenter(camW, camH, k);
  const stackedY = stick.cy - JOYSTICK_RADIUS * k - pad - h;
  if (stackedY >= pad) return { x: pad, y: stackedY, w, h };
  // Too short to stack: sit beside the joystick along the bottom edge.
  return { x: stick.cx + JOYSTICK_RADIUS * k + pad, y: camH - pad - h, w, h };
}

export function hudRightEdge(k = 1): number {
  return (HUD_PAD + HUD_PANEL_W) * k;
}

/**
 * On-screen joystick centre in camera px. Landscape: bottom-left corner.
 * Portrait: beside the HUD (centred in the space to its right) when it fits,
 * otherwise stacked above it.
 */
export function joystickCenter(camW: number, camH: number, k = 1): { cx: number; cy: number } {
  const r = JOYSTICK_RADIUS * k;
  if (!isPortraitDesign(camW, camH)) {
    const pad = JOYSTICK_PAD * k;
    return { cx: pad + r, cy: camH - pad - r };
  }
  const hud = hudPanel(camW, camH, true, k);
  const gap = HUD_PAD * k;
  const right = hud.x + hud.w;
  if (right + gap + 2 * r + gap <= camW) {
    return { cx: (right + camW) / 2, cy: hud.y + hud.h / 2 };
  }
  return { cx: hud.x + r, cy: hud.y - gap - r };
}

/** HUD panel, joystick (touch) and the portrait chip band: what prompts and the chat line must clear. */
export function hudObstacles(camW: number, camH: number, touch: boolean, k = 1): Rect[] {
  const rects: Rect[] = [hudPanel(camW, camH, touch, k)];
  if (touch) {
    const stick = joystickCenter(camW, camH, k);
    const r = JOYSTICK_RADIUS * k;
    rects.push({ x: stick.cx - r, y: stick.cy - r, w: r * 2, h: r * 2 });
  }
  const band = chipBandHeight(camW, camH, k);
  if (band > 0) rects.push({ x: 0, y: camH - band, w: camW, h: band });
  return rects;
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function promptCenterY(
  camW: number,
  camH: number,
  touch: boolean,
  promptW: number,
  promptH: number,
  k = 1,
): number {
  const obstacles = hudObstacles(camW, camH, touch, k);
  const x = camW / 2 - promptW / 2;
  let centerY = camH - PROMPT_BOTTOM_OFFSET * k;
  for (let moved = true; moved; ) {
    moved = false;
    const rect = { x, y: centerY - promptH / 2, w: promptW, h: promptH };
    for (const obstacle of obstacles) {
      if (!overlaps(rect, obstacle)) continue;
      centerY = obstacle.y - PROMPT_GAP * k - promptH / 2;
      moved = true;
      break;
    }
  }
  return centerY;
}

/**
 * Smallest distance from the bottom edge that keeps a bar spanning [x, x + w]
 * above every HUD obstacle it would run into (HUD panel, joystick, portrait
 * chip row). Zero when the bar clears them sideways.
 */
export function bottomClearance(camW: number, camH: number, touch: boolean, x: number, w: number, k = 1): number {
  let clearance = 0;
  for (const obstacle of hudObstacles(camW, camH, touch, k)) {
    if (x >= obstacle.x + obstacle.w || obstacle.x >= x + w) continue;
    clearance = Math.max(clearance, camH - obstacle.y + PROMPT_GAP * k);
  }
  return clearance;
}

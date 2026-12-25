import { isPortraitDesign, uiScaleFor } from '../game/viewport';
import { safeArea, type Insets } from '../game/safeArea';

export const HUD_PAD = 10;
export const HUD_PANEL_W = 222;
export const HUD_PANEL_H = 60;
export const JOYSTICK_RADIUS = 54;
export const JOYSTICK_CAPTURE = 1.4;
export const CHIP_SIZE = 54;
export const CHIP_GAP = 6;
export const CHIP_EDGE = 10;
const JOYSTICK_PAD = 22;
const PROMPT_BOTTOM_OFFSET = 34;
const PROMPT_GAP = 8;

export type Rect = { x: number; y: number; w: number; h: number };

export interface View {
  w: number;
  h: number;
  k: number;
  touch: boolean;
  safe: Insets;
}

export function sceneUiScale(scale: { displaySize: { width: number }; width: number }): number {
  return uiScaleFor(scale.displaySize.width, scale.width);
}

export function sceneView(scene: {
  scale: { displaySize: { width: number }; width: number };
  cameras: { main: { width: number; height: number } };
  sys: { game: { device: { input: { touch: boolean } } } };
}): View {
  const { width: w, height: h } = scene.cameras.main;
  return { w, h, k: sceneUiScale(scene.scale), touch: Boolean(scene.sys.game.device.input.touch), safe: safeArea() };
}

const leftEdge = ({ k, safe }: View) => Math.max(HUD_PAD, safe.left) * k;
const rightEdge = ({ w, k, safe }: View) => w - Math.max(CHIP_EDGE, safe.right) * k;
const bottomEdge = ({ h, k, safe }: View) => h - Math.max(CHIP_EDGE, safe.bottom * 0.6) * k;

export function hudPanel(view: View): Rect {
  return { x: leftEdge(view), y: Math.max(HUD_PAD, view.safe.top) * view.k, w: HUD_PANEL_W * view.k, h: HUD_PANEL_H * view.k };
}

export function chipRow(view: View, count: number): { size: number; step: number; left: number; top: number } {
  const portrait = isPortraitDesign(view.w, view.h);
  const right = rightEdge(view);
  const room = right - leftEdge(view);
  const wanted = (CHIP_SIZE * count + CHIP_GAP * (count - 1)) * view.k;
  const squeeze = Math.min(1, room / wanted);
  const size = CHIP_SIZE * view.k * squeeze;
  const step = (CHIP_SIZE + CHIP_GAP) * view.k * squeeze;
  const wide = step * (count - 1) + size;
  return { size, step, left: portrait ? (view.w - wide) / 2 : right - wide, top: bottomEdge(view) - size };
}

export function chipBandTop(view: View): number {
  return isPortraitDesign(view.w, view.h) ? bottomEdge(view) - (CHIP_SIZE + CHIP_EDGE) * view.k : view.h;
}

export function joystickCenter(view: View): { cx: number; cy: number } {
  const portrait = isPortraitDesign(view.w, view.h);
  const reach = JOYSTICK_RADIUS * view.k;
  const pad = (portrait ? HUD_PAD : JOYSTICK_PAD) * view.k;
  const bottom = portrait ? chipBandTop(view) - pad : view.h - pad;
  return { cx: Math.max(pad, leftEdge(view)) + reach, cy: bottom - reach };
}

export function joystickCaptures(x: number, y: number, view: View): boolean {
  if (y >= chipBandTop(view)) return false;
  const { cx, cy } = joystickCenter(view);
  return Math.hypot(x - cx, y - cy) <= JOYSTICK_RADIUS * view.k * JOYSTICK_CAPTURE;
}

export function hudObstacles(view: View, chips = 6): Rect[] {
  const row = chipRow(view, chips);
  const rects: Rect[] = [hudPanel(view), { x: row.left, y: row.top, w: row.step * (chips - 1) + row.size, h: view.h - row.top }];
  if (view.touch) {
    const { cx, cy } = joystickCenter(view);
    const reach = JOYSTICK_RADIUS * view.k;
    rects.push({ x: cx - reach, y: cy - reach, w: reach * 2, h: reach * 2 });
  }
  return rects;
}

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function promptCenterY(view: View, promptW: number, promptH: number): number {
  const x = (view.w - promptW) / 2;
  let centre = bottomEdge(view) - Math.max(PROMPT_BOTTOM_OFFSET * view.k - promptH / 2, 0) - promptH / 2;
  for (;;) {
    const hit = hudObstacles(view).find((rect) => overlaps({ x, y: centre - promptH / 2, w: promptW, h: promptH }, rect));
    if (!hit) return centre;
    centre = hit.y - PROMPT_GAP * view.k - promptH / 2;
  }
}

export function bottomClearance(view: View, x: number, w: number): number {
  const inWay = hudObstacles(view).slice(1).filter((rect) => x < rect.x + rect.w && rect.x < x + w);
  return Math.max(0, ...inWay.map((rect) => view.h - rect.y + PROMPT_GAP * view.k));
}

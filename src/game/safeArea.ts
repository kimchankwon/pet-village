export interface Insets {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const NONE: Insets = { left: 0, right: 0, top: 0, bottom: 0 };
let probe: HTMLElement | null = null;

export function safeArea(): Insets {
  if (typeof document === 'undefined') return NONE;
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;inset:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.append(probe);
  }
  const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(probe);
  return {
    left: parseFloat(paddingLeft) || 0,
    right: parseFloat(paddingRight) || 0,
    top: parseFloat(paddingTop) || 0,
    bottom: parseFloat(paddingBottom) || 0,
  };
}

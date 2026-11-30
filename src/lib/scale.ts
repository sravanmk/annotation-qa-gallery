import type { Box, Size } from './types';

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ScaledBox extends Rect {
  /** True when the source box extends past the natural image bounds. */
  clipped: boolean;
}

/**
 * Map a box given in natural image pixels onto a displayed size.
 * The box is clipped to the image so overlays never spill outside it.
 */
export function scaleBox(box: Box, natural: Size, displayed: Size): ScaledBox {
  if (natural.width <= 0 || natural.height <= 0) {
    return { left: 0, top: 0, width: 0, height: 0, clipped: true };
  }
  const sx = displayed.width / natural.width;
  const sy = displayed.height / natural.height;

  const l = Math.min(Math.max(box.left, 0), natural.width);
  const t = Math.min(Math.max(box.top, 0), natural.height);
  const r = Math.min(Math.max(box.right, 0), natural.width);
  const b = Math.min(Math.max(box.bottom, 0), natural.height);

  return {
    left: l * sx,
    top: t * sy,
    width: (r - l) * sx,
    height: (b - t) * sy,
    clipped: l !== box.left || t !== box.top || r !== box.right || b !== box.bottom,
  };
}

/**
 * Same mapping expressed as percentages of the image, so overlays stay
 * aligned when the displayed image resizes without re-measuring.
 */
export function boxToPercent(box: Box, natural: Size): ScaledBox {
  return scaleBox(box, natural, { width: 100, height: 100 });
}

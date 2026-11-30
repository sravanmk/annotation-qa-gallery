import { describe, expect, it } from 'vitest';
import { boxToPercent, scaleBox } from './scale';

const box = { label: 'x', left: 100, top: 50, right: 300, bottom: 250 };

describe('scaleBox', () => {
  it('is the identity when displayed at natural size', () => {
    expect(scaleBox(box, { width: 400, height: 400 }, { width: 400, height: 400 })).toEqual({
      left: 100,
      top: 50,
      width: 200,
      height: 200,
      clipped: false,
    });
  });

  it('scales uniformly when the image is shrunk', () => {
    expect(scaleBox(box, { width: 400, height: 400 }, { width: 200, height: 200 })).toEqual({
      left: 50,
      top: 25,
      width: 100,
      height: 100,
      clipped: false,
    });
  });

  it('scales each axis independently for non-uniform display', () => {
    const r = scaleBox(box, { width: 400, height: 500 }, { width: 800, height: 250 });
    expect(r).toMatchObject({ left: 200, top: 25, width: 400, height: 100 });
  });

  it('clips boxes that extend past the image and flags them', () => {
    const r = scaleBox(
      { label: 'x', left: 350, top: 0, right: 500, bottom: 100 },
      { width: 400, height: 400 },
      { width: 400, height: 400 },
    );
    expect(r).toEqual({ left: 350, top: 0, width: 50, height: 100, clipped: true });
  });

  it('handles a zero natural size without dividing by zero', () => {
    const r = scaleBox(box, { width: 0, height: 0 }, { width: 100, height: 100 });
    expect(r).toEqual({ left: 0, top: 0, width: 0, height: 0, clipped: true });
  });
});

describe('boxToPercent', () => {
  it('expresses the box as percentages of the natural size', () => {
    expect(boxToPercent(box, { width: 400, height: 500 })).toEqual({
      left: 25,
      top: 10,
      width: 50,
      height: 40,
      clipped: false,
    });
  });
});

import { describe, expect, it } from 'vitest';
import { countStatuses, filterItems, stepIndex } from './review';
import type { ImageItem, Reviews } from './types';

const items: ImageItem[] = ['a', 'b', 'c', 'd'].map((url) => ({ url, boxes: [] }));
const reviews: Reviews = {
  a: { status: 'ok', note: '' },
  b: { status: 'bad', note: 'x' },
  c: { status: 'pending', note: 'draft' },
};

describe('review helpers', () => {
  it('counts statuses, treating unreviewed images as pending', () => {
    expect(countStatuses(items, reviews)).toEqual({ pending: 2, ok: 1, bad: 1, unsure: 0 });
  });

  it('filters by status', () => {
    expect(filterItems(items, reviews, 'all')).toHaveLength(4);
    expect(filterItems(items, reviews, 'pending').map((i) => i.url)).toEqual(['c', 'd']);
    expect(filterItems(items, reviews, 'unsure')).toEqual([]);
  });

  it('steps through a list and clamps at the ends', () => {
    expect(stepIndex(4, 1, 1)).toBe(2);
    expect(stepIndex(4, 3, 1)).toBe(3);
    expect(stepIndex(4, 0, -1)).toBe(0);
    expect(stepIndex(4, -1, 1)).toBe(0);
    expect(stepIndex(4, -1, -1)).toBe(3);
    expect(stepIndex(0, 0, 1)).toBe(-1);
  });
});

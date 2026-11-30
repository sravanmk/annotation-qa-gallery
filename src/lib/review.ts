import { STATUSES, type ImageItem, type Reviews, type Status } from './types';

export type Filter = 'all' | Status;

export const statusOf = (reviews: Reviews, url: string): Status => reviews[url]?.status ?? 'pending';

export function countStatuses(items: ImageItem[], reviews: Reviews): Record<Status, number> {
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  for (const item of items) counts[statusOf(reviews, item.url)]++;
  return counts;
}

export function filterItems(items: ImageItem[], reviews: Reviews, filter: Filter): ImageItem[] {
  return filter === 'all' ? items : items.filter((i) => statusOf(reviews, i.url) === filter);
}

/** Index of the neighbour to select after moving by `delta`, clamped to the list. */
export function stepIndex(length: number, current: number, delta: number): number {
  if (length === 0) return -1;
  if (current < 0) return delta >= 0 ? 0 : length - 1;
  return Math.min(Math.max(current + delta, 0), length - 1);
}

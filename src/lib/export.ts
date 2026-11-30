import type { ImageItem, Reviews } from './types';

export const EXPORT_COLUMNS = [
  'image_url',
  'label',
  'left',
  'top',
  'right',
  'bottom',
  'status',
  'note',
] as const;

/** Quote a CSV field only when needed (comma, quote, newline, edge spaces). */
export function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value) || value !== value.trim()) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function toCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.map(escapeCsvField).join(',')).join('\r\n') + '\r\n';
}

/**
 * One output row per box, carrying the review status and note of its image.
 * Images that were never reviewed are exported with status "pending".
 */
export function exportReviews(items: ImageItem[], reviews: Reviews): string {
  const rows: string[][] = [[...EXPORT_COLUMNS]];
  for (const item of items) {
    const review = reviews[item.url];
    const status = review?.status ?? 'pending';
    const note = review?.note ?? '';
    for (const box of item.boxes) {
      rows.push([
        item.url,
        box.label,
        String(box.left),
        String(box.top),
        String(box.right),
        String(box.bottom),
        status,
        note,
      ]);
    }
  }
  return toCsv(rows);
}

export function exportFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `annotation-review-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.csv`;
}

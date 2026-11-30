import { describe, expect, it } from 'vitest';
import { escapeCsvField, exportFileName, exportReviews } from './export';
import { parseAnnotations, parseCsv } from './csv';
import type { ImageItem } from './types';

const items: ImageItem[] = [
  {
    url: 'https://x/a.jpg',
    boxes: [
      { label: 'cat', left: 1, top: 2, right: 3, bottom: 4 },
      { label: 'dog, big', left: 5, top: 6, right: 7.5, bottom: 8 },
    ],
  },
  { url: 'https://x/b.jpg', boxes: [{ label: 'car', left: 0, top: 0, right: 10, bottom: 10 }] },
];

describe('escapeCsvField', () => {
  it('leaves plain values alone', () => {
    expect(escapeCsvField('hello')).toBe('hello');
  });
  it('quotes commas, quotes, newlines and edge whitespace', () => {
    expect(escapeCsvField('a,b')).toBe('"a,b"');
    expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvField('line1\nline2')).toBe('"line1\nline2"');
    expect(escapeCsvField(' padded')).toBe('" padded"');
  });
});

describe('exportReviews', () => {
  it('writes one row per box with the image status and note', () => {
    const csv = exportReviews(items, {
      'https://x/a.jpg': { status: 'bad', note: 'box too "loose", redo' },
    });
    const lines = csv.trimEnd().split('\r\n');
    expect(lines[0]).toBe('image_url,label,left,top,right,bottom,status,note');
    expect(lines[1]).toBe('https://x/a.jpg,cat,1,2,3,4,bad,"box too ""loose"", redo"');
    expect(lines[2]).toBe('https://x/a.jpg,"dog, big",5,6,7.5,8,bad,"box too ""loose"", redo"');
    expect(lines[3]).toBe('https://x/b.jpg,car,0,0,10,10,pending,');
  });

  it('round-trips through the parser', () => {
    const csv = exportReviews(items, { 'https://x/b.jpg': { status: 'ok', note: 'multi\nline' } });
    const parsed = parseAnnotations(csv);
    expect(parsed.errors).toEqual([]);
    expect(parsed.items).toEqual(items);
    const rows = parseCsv(csv);
    expect(rows[3].slice(6)).toEqual(['ok', 'multi\nline']);
  });

  it('exports just the header for an empty session', () => {
    expect(exportReviews([], {})).toBe('image_url,label,left,top,right,bottom,status,note\r\n');
  });
});

describe('exportFileName', () => {
  it('includes a zero-padded date', () => {
    expect(exportFileName(new Date(2026, 0, 5))).toBe('annotation-review-2026-01-05.csv');
  });
});

import type { Box, ImageItem } from './types';

/**
 * Minimal RFC 4180 CSV tokenizer: quoted fields, escaped quotes (""),
 * commas/newlines inside quotes, CRLF or LF line endings and a leading BOM.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;

  for (; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export const REQUIRED_COLUMNS = ['image_url', 'label', 'left', 'top', 'right', 'bottom'] as const;
type Column = (typeof REQUIRED_COLUMNS)[number];

export interface RowError {
  /** 1-based line number in the source file (header is line 1). */
  line: number;
  message: string;
}

export interface ParseResult {
  items: ImageItem[];
  boxCount: number;
  errors: RowError[];
}

const isBlankRow = (row: string[]) => row.every((cell) => cell.trim() === '');

/**
 * Parse and validate an annotation CSV. Header names are matched
 * case-insensitively in any order; extra columns are ignored. Rows that share
 * an image_url are grouped into one gallery item, preserving first-seen order.
 * Invalid rows are skipped and reported, valid rows are still loaded.
 */
export function parseAnnotations(text: string): ParseResult {
  const rows = parseCsv(text);
  const headerIndex = rows.findIndex((r) => !isBlankRow(r));
  if (headerIndex === -1) {
    return { items: [], boxCount: 0, errors: [{ line: 1, message: 'File is empty.' }] };
  }

  const header = rows[headerIndex].map((h) => h.trim().toLowerCase());
  const index = {} as Record<Column, number>;
  const missing: string[] = [];
  for (const col of REQUIRED_COLUMNS) {
    const at = header.indexOf(col);
    if (at === -1) missing.push(col);
    index[col] = at;
  }
  if (missing.length > 0) {
    return {
      items: [],
      boxCount: 0,
      errors: [{ line: headerIndex + 1, message: `Missing required column(s): ${missing.join(', ')}.` }],
    };
  }

  const byUrl = new Map<string, ImageItem>();
  const errors: RowError[] = [];
  let boxCount = 0;

  for (let r = headerIndex + 1; r < rows.length; r++) {
    const row = rows[r];
    const line = r + 1;
    if (isBlankRow(row)) continue;

    const cell = (col: Column) => (row[index[col]] ?? '').trim();
    const url = cell('image_url');
    if (!url) {
      errors.push({ line, message: 'image_url is empty.' });
      continue;
    }

    const coords: Partial<Record<'left' | 'top' | 'right' | 'bottom', number>> = {};
    let bad: string | null = null;
    for (const key of ['left', 'top', 'right', 'bottom'] as const) {
      const raw = cell(key);
      const n = raw === '' ? NaN : Number(raw);
      if (!Number.isFinite(n)) {
        bad = `${key} must be a number (got "${raw}").`;
        break;
      }
      if (n < 0) {
        bad = `${key} must not be negative (got ${n}).`;
        break;
      }
      coords[key] = n;
    }
    if (bad) {
      errors.push({ line, message: bad });
      continue;
    }

    const box: Box = {
      label: cell('label'),
      left: coords.left!,
      top: coords.top!,
      right: coords.right!,
      bottom: coords.bottom!,
    };
    if (box.right <= box.left) {
      errors.push({ line, message: `right (${box.right}) must be greater than left (${box.left}).` });
      continue;
    }
    if (box.bottom <= box.top) {
      errors.push({ line, message: `bottom (${box.bottom}) must be greater than top (${box.top}).` });
      continue;
    }

    let item = byUrl.get(url);
    if (!item) {
      item = { url, boxes: [] };
      byUrl.set(url, item);
    }
    item.boxes.push(box);
    boxCount++;
  }

  if (byUrl.size === 0 && errors.length === 0) {
    errors.push({ line: headerIndex + 1, message: 'No annotation rows found below the header.' });
  }

  return { items: [...byUrl.values()], boxCount, errors };
}

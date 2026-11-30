# Annotation QA Gallery

[![tests](https://github.com/sravanmk/annotation-qa-gallery/actions/workflows/ci.yml/badge.svg)](https://github.com/sravanmk/annotation-qa-gallery/actions/workflows/ci.yml)

A small browser tool for quality-checking bounding-box annotations. Load a CSV of image URLs and boxes, flip through every image in a gallery with the boxes drawn on top, mark each one **OK**, **bad** or **unsure** with an optional note, filter by status, and export the reviewed results as CSV. There is no backend: the data stays in your browser, and the review session is saved to `localStorage` so a page refresh does not lose your work.

**Live demo:** https://sravanmk.github.io/annotation-qa-gallery/

## Features

- **CSV import** by file picker or drag and drop. Columns `image_url,label,left,top,right,bottom` in any order and any case; extra columns are ignored.
- **Validation with line numbers.** Bad rows (non-numeric or negative coordinates, `right <= left`, missing URL) are skipped and listed; valid rows still load.
- **Multiple boxes per image.** Rows that share an `image_url` are grouped into one gallery card.
- **Accurate overlays.** Boxes are in original image pixels and are scaled to the displayed image using `naturalWidth`/`naturalHeight`. Boxes that run past the image edge are clipped and drawn dashed.
- **Review workflow.** OK / Bad / Unsure per image, a free-text note, a progress bar, and filter chips with live counts.
- **Keyboard first.** `J`/`K` next/previous, `1`/`2`/`3` set OK/bad/unsure and move to the next image, `0` resets, `N` jumps to the note, `B` toggles boxes, `Esc` leaves the note.
- **CSV export.** One row per box with `status` and `note` columns appended. Unreviewed images export as `pending`.
- **Sample data.** One click loads a dozen boxes on OpenCV's sample images, including a few deliberately wrong ones to catch.
- Responsive down to phone width, light and dark themes via `prefers-color-scheme`, and labelled controls for screen readers.

## Tech stack

Vite, React 18, TypeScript (strict), plain CSS, Vitest. Deployed to GitHub Pages with GitHub Actions.

## Getting started

```bash
npm install
npm run dev     # http://localhost:5173/annotation-qa-gallery/
npm test        # unit tests
npm run build   # type-check and production build into dist/
```

## CSV format

```csv
image_url,label,left,top,right,bottom
https://example.com/cat.jpg,cat,34,50,410,388
https://example.com/cat.jpg,collar,180,300,260,340
```

Coordinates are pixels in the original image, with `(0, 0)` at the top-left. The export has the same columns plus `status` (`ok`, `bad`, `unsure` or `pending`) and `note`, so it can be loaded back in.

## How it works

- `src/lib/csv.ts` contains a small RFC 4180 tokenizer (quoted fields, escaped quotes, embedded newlines, CRLF, BOM) and a validator that maps header names to columns, checks each row, and groups boxes by image.
- `src/lib/scale.ts` maps a box from natural image pixels to the displayed size. The UI uses it to produce percentages of the image, so overlays stay aligned as the layout resizes without re-measuring.
- `src/lib/export.ts` writes the reviewed rows back out with proper CSV escaping. Export output parses back through the importer (tested).
- `src/lib/storage.ts` saves and restores the session. Every `localStorage` access is wrapped in `try/catch` and the stored shape is validated, so private mode, a full quota or corrupt data degrade to "not saved" instead of crashing.
- Reviews are per image: every box on an image shares that image's status and note.

## Tests

Vitest covers the CSV tokenizer and validator, the box scaling math, the CSV export (including a round trip through the parser), the review filters and counters, and session storage.

## License

[MIT](LICENSE) © 2026 SravanMK

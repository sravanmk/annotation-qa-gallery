import { describe, expect, it } from 'vitest';
import { parseAnnotations, parseCsv } from './csv';
import { SAMPLE_CSV } from './sample';

describe('parseCsv', () => {
  it('splits simple rows and handles CRLF', () => {
    expect(parseCsv('a,b\r\n1,2\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('handles quoted fields with commas, quotes and newlines', () => {
    expect(parseCsv('x,"a, ""b""\nc"\n')).toEqual([['x', 'a, "b"\nc']]);
  });

  it('strips a UTF-8 BOM and keeps a final row without newline', () => {
    expect(parseCsv('﻿a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('keeps empty trailing fields', () => {
    expect(parseCsv('a,,\n')).toEqual([['a', '', '']]);
  });
});

describe('parseAnnotations', () => {
  it('groups multiple rows for the same image into one item', () => {
    const csv = 'image_url,label,left,top,right,bottom\nhttp://x/a.jpg,cat,1,2,30,40\nhttp://x/b.jpg,dog,0,0,5,5\nhttp://x/a.jpg,cat,10,10,20,20\n';
    const res = parseAnnotations(csv);
    expect(res.errors).toEqual([]);
    expect(res.boxCount).toBe(3);
    expect(res.items.map((i) => i.url)).toEqual(['http://x/a.jpg', 'http://x/b.jpg']);
    expect(res.items[0].boxes).toEqual([
      { label: 'cat', left: 1, top: 2, right: 30, bottom: 40 },
      { label: 'cat', left: 10, top: 10, right: 20, bottom: 20 },
    ]);
  });

  it('accepts headers in any order, any case, with extra columns', () => {
    const csv = 'Bottom, RIGHT ,score,top,left,Label,Image_URL\n40,30,0.9,2,1,cat,u.jpg\n';
    const res = parseAnnotations(csv);
    expect(res.errors).toEqual([]);
    expect(res.items[0]).toEqual({
      url: 'u.jpg',
      boxes: [{ label: 'cat', left: 1, top: 2, right: 30, bottom: 40 }],
    });
  });

  it('reports missing columns', () => {
    const res = parseAnnotations('image_url,label,left,top\nu,a,1,2\n');
    expect(res.items).toEqual([]);
    expect(res.errors[0].message).toMatch(/right, bottom/);
  });

  it('reports an empty file', () => {
    expect(parseAnnotations('\n\n').errors[0].message).toMatch(/empty/);
  });

  it('reports a header with no rows', () => {
    expect(parseAnnotations('image_url,label,left,top,right,bottom\n').errors[0].message).toMatch(
      /No annotation rows/,
    );
  });

  it('skips invalid rows with line numbers but keeps valid ones', () => {
    const csv = [
      'image_url,label,left,top,right,bottom',
      'a.jpg,ok,0,0,10,10',
      ',missing,0,0,10,10',
      'b.jpg,nan,zero,0,10,10',
      'c.jpg,neg,-1,0,10,10',
      'd.jpg,flipx,10,0,5,10',
      'e.jpg,flipy,0,10,10,10',
      '',
      'f.jpg,blank,,0,10,10',
    ].join('\n');
    const res = parseAnnotations(csv);
    expect(res.items.map((i) => i.url)).toEqual(['a.jpg']);
    expect(res.errors.map((e) => e.line)).toEqual([3, 4, 5, 6, 7, 9]);
    expect(res.errors[0].message).toMatch(/image_url/);
    expect(res.errors[1].message).toMatch(/left must be a number/);
    expect(res.errors[2].message).toMatch(/negative/);
    expect(res.errors[3].message).toMatch(/right .* greater than left/);
    expect(res.errors[4].message).toMatch(/bottom .* greater than top/);
  });

  it('accepts decimal coordinates and an empty label', () => {
    const res = parseAnnotations('image_url,label,left,top,right,bottom\nu,,0.5,1.25,2,3\n');
    expect(res.items[0].boxes[0]).toEqual({ label: '', left: 0.5, top: 1.25, right: 2, bottom: 3 });
  });

  it('parses the bundled sample data cleanly', () => {
    const res = parseAnnotations(SAMPLE_CSV);
    expect(res.errors).toEqual([]);
    expect(res.items.length).toBe(5);
    expect(res.boxCount).toBe(12);
  });
});

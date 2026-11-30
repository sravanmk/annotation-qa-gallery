import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, loadSession, saveSession, type Session } from './storage';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

const session: Session = {
  sourceName: 'sample',
  items: [{ url: 'a.jpg', boxes: [{ label: 'x', left: 0, top: 0, right: 1, bottom: 1 }] }],
  reviews: { 'a.jpg': { status: 'ok', note: '' } },
};

describe('storage', () => {
  it('round-trips a session', () => {
    const s = memoryStorage();
    expect(saveSession(session, s)).toBe(true);
    expect(loadSession(s)).toEqual(session);
  });

  it('clears the session when saving null', () => {
    const s = memoryStorage();
    saveSession(session, s);
    saveSession(null, s);
    expect(s.map.has(STORAGE_KEY)).toBe(false);
  });

  it('returns null for corrupt or malformed data', () => {
    const s = memoryStorage();
    s.setItem(STORAGE_KEY, '{not json');
    expect(loadSession(s)).toBeNull();
    s.setItem(STORAGE_KEY, JSON.stringify({ ...session, reviews: { 'a.jpg': { status: 'weird', note: '' } } }));
    expect(loadSession(s)).toBeNull();
  });

  it('survives storage that throws', () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    expect(loadSession(throwing)).toBeNull();
    expect(saveSession(session, throwing)).toBe(false);
  });
});

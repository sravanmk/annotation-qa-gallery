import { STATUSES, type ImageItem, type Reviews } from './types';

export const STORAGE_KEY = 'annotation-qa-gallery:v1';

export interface Session {
  sourceName: string;
  items: ImageItem[];
  reviews: Reviews;
}

function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<Session>;
  return (
    typeof v.sourceName === 'string' &&
    Array.isArray(v.items) &&
    v.items.every((i) => i && typeof i.url === 'string' && Array.isArray(i.boxes)) &&
    !!v.reviews &&
    typeof v.reviews === 'object' &&
    Object.values(v.reviews).every(
      (r) => r && STATUSES.includes(r.status) && typeof r.note === 'string',
    )
  );
}

/** Read the saved session. Any storage or parse failure yields null. */
export function loadSession(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Session | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Persist the session; returns false if storage is unavailable or full. */
export function saveSession(
  session: Session | null,
  storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined = globalThis.localStorage,
): boolean {
  try {
    if (!storage) return false;
    if (session) storage.setItem(STORAGE_KEY, JSON.stringify(session));
    else storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

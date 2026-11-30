import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReviewCard from './ReviewCard';
import { parseAnnotations, type RowError } from './lib/csv';
import { exportFileName, exportReviews } from './lib/export';
import { countStatuses, filterItems, stepIndex, type Filter } from './lib/review';
import { SAMPLE_CSV } from './lib/sample';
import { loadSession, saveSession, type Session } from './lib/storage';
import type { Review, Status } from './lib/types';

const EMPTY_REVIEW: Review = { status: 'pending', note: '' };
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'ok', label: 'OK' },
  { value: 'bad', label: 'Bad' },
  { value: 'unsure', label: 'Unsure' },
];
const KEY_STATUS: Record<string, Status> = { '1': 'ok', '2': 'bad', '3': 'unsure', '0': 'pending' };

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export default function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [showBoxes, setShowBoxes] = useState(true);
  const [errors, setErrors] = useState<RowError[]>([]);
  const [message, setMessage] = useState(() =>
    session ? `Restored your previous session (${session.sourceName}).` : '',
  );
  const [dragging, setDragging] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null);
  const cardRefs = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    setStorageOk(saveSession(session));
  }, [session]);

  const items = useMemo(() => session?.items ?? [], [session]);
  const reviews = useMemo(() => session?.reviews ?? {}, [session]);
  const counts = useMemo(() => countStatuses(items, reviews), [items, reviews]);
  const visible = useMemo(() => filterItems(items, reviews, filter), [items, reviews, filter]);
  const reviewed = items.length - counts.pending;
  const boxCount = useMemo(() => items.reduce((n, i) => n + i.boxes.length, 0), [items]);

  const hasWork = useCallback(
    () => Object.values(session?.reviews ?? {}).some((r) => r.status !== 'pending' || r.note.trim() !== ''),
    [session],
  );

  const loadCsv = useCallback(
    (text: string, sourceName: string) => {
      const result = parseAnnotations(text);
      setErrors(result.errors);
      if (result.items.length === 0) {
        setMessage(`Could not load ${sourceName}: no valid annotation rows.`);
        return;
      }
      if (hasWork() && !window.confirm('Replace the current review session? Unexported reviews will be lost.')) {
        return;
      }
      setSession({ sourceName, items: result.items, reviews: {} });
      setFilter('all');
      setSelected(result.items[0].url);
      const skipped = result.errors.length;
      setMessage(
        `Loaded ${result.boxCount} box${result.boxCount === 1 ? '' : 'es'} on ${result.items.length} image${
          result.items.length === 1 ? '' : 's'
        } from ${sourceName}.${skipped ? ` Skipped ${skipped} invalid row${skipped === 1 ? '' : 's'}.` : ''}`,
      );
    },
    [hasWork],
  );

  const readFile = useCallback(
    (file: File) => {
      file
        .text()
        .then((text) => loadCsv(text, file.name))
        .catch(() => setMessage(`Could not read ${file.name}.`));
    },
    [loadCsv],
  );

  const setReview = useCallback((url: string, patch: Partial<Review>) => {
    setSession((s) =>
      s ? { ...s, reviews: { ...s.reviews, [url]: { ...(s.reviews[url] ?? EMPTY_REVIEW), ...patch } } } : s,
    );
  }, []);
  const onStatus = useCallback((url: string, status: Status) => setReview(url, { status }), [setReview]);
  const onNote = useCallback((url: string, note: string) => setReview(url, { note }), [setReview]);

  const select = useCallback((url: string | null, scroll = false) => {
    setSelected(url);
    if (scroll && url) {
      const el = cardRefs.current.get(url);
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isTypingTarget(e.target)) {
        (e.target as HTMLElement).blur();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || visible.length === 0) return;
      const current = visible.findIndex((i) => i.url === selected);
      const key = e.key.toLowerCase();

      if (key === 'j' || key === 'k') {
        e.preventDefault();
        select(visible[stepIndex(visible.length, current, key === 'j' ? 1 : -1)].url, true);
      } else if (key in KEY_STATUS && current >= 0) {
        e.preventDefault();
        const url = visible[current].url;
        onStatus(url, KEY_STATUS[key]);
        // Advance to the next card so a reviewer can work through the list with one hand.
        const next = visible[current + 1] ?? visible[current - 1];
        if (key !== '0' && next) select(next.url, true);
      } else if (key === 'b') {
        setShowBoxes((v) => !v);
      } else if (key === 'n' && current >= 0) {
        e.preventDefault();
        cardRefs.current.get(visible[current].url)?.querySelector('textarea')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, selected, select, onStatus]);

  const download = () => {
    if (!session) return;
    const blob = new Blob([exportReviews(session.items, session.reviews)], { type: 'text/csv;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = exportFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 0);
    setMessage(`Exported ${boxCount} rows.`);
  };

  const clear = () => {
    if (hasWork() && !window.confirm('Clear this session? Unexported reviews will be lost.')) return;
    setSession(null);
    setErrors([]);
    setSelected(null);
    setMessage('Session cleared.');
  };

  const setRef = useCallback((url: string) => (el: HTMLElement | null) => {
    if (el) cardRefs.current.set(url, el);
    else cardRefs.current.delete(url);
  }, []);

  return (
    <div
      className={`app${dragging ? ' app--dragging' : ''}`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) readFile(file);
      }}
    >
      <header className="topbar">
        <div className="brand">
          <h1>Annotation QA Gallery</h1>
          {session && (
            <p className="brand__sub">
              {session.sourceName} · {items.length} images · {boxCount} boxes
            </p>
          )}
        </div>
        <div className="actions">
          <input
            ref={fileInput}
            type="file"
            accept=".csv,text/csv"
            className="visually-hidden"
            id="csv-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) readFile(file);
              e.target.value = '';
            }}
          />
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            Load CSV
          </button>
          <button type="button" className="btn" onClick={() => loadCsv(SAMPLE_CSV, 'sample data')}>
            Load sample data
          </button>
          <button type="button" className="btn btn--primary" onClick={download} disabled={!session}>
            Export CSV
          </button>
          {session && (
            <button type="button" className="btn btn--ghost" onClick={clear}>
              Clear
            </button>
          )}
        </div>
      </header>

      <p className="live" role="status" aria-live="polite">
        {message}
        {!storageOk && session && ' (Browser storage is unavailable, so this session will not be saved.)'}
      </p>

      {errors.length > 0 && (
        <details className="errors" open={errors.length <= 5}>
          <summary>
            {errors.length} row{errors.length === 1 ? '' : 's'} could not be loaded
          </summary>
          <ul>
            {errors.slice(0, 100).map((err, i) => (
              <li key={i}>
                <strong>Line {err.line}:</strong> {err.message}
              </li>
            ))}
            {errors.length > 100 && <li>…and {errors.length - 100} more.</li>}
          </ul>
        </details>
      )}

      {session ? (
        <>
          <section className="toolbar" aria-label="Progress and filters">
            <div className="progress">
              <div className="progress__text">
                <strong>{reviewed}</strong> of {items.length} reviewed
              </div>
              <div
                className="progress__bar"
                role="progressbar"
                aria-label="Review progress"
                aria-valuemin={0}
                aria-valuemax={items.length}
                aria-valuenow={reviewed}
              >
                {(['ok', 'bad', 'unsure'] as const).map((s) => (
                  <span
                    key={s}
                    className={`progress__seg progress__seg--${s}`}
                    style={{ width: `${(counts[s] / items.length) * 100}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="filters" role="group" aria-label="Filter by status">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  className={`chip chip--${f.value}`}
                  aria-pressed={filter === f.value}
                  onClick={() => setFilter(f.value)}
                >
                  {f.label} <span className="chip__count">{f.value === 'all' ? items.length : counts[f.value]}</span>
                </button>
              ))}
            </div>
            <label className="toggle">
              <input type="checkbox" checked={showBoxes} onChange={(e) => setShowBoxes(e.target.checked)} />
              Show boxes
            </label>
          </section>

          {visible.length === 0 ? (
            <p className="empty-filter">No images with this status.</p>
          ) : (
            <main className="grid">
              {visible.map((item) => (
                <ReviewCard
                  key={item.url}
                  ref={setRef(item.url)}
                  item={item}
                  index={items.indexOf(item)}
                  review={reviews[item.url] ?? EMPTY_REVIEW}
                  selected={selected === item.url}
                  showBoxes={showBoxes}
                  onSelect={select}
                  onStatus={onStatus}
                  onNote={onNote}
                />
              ))}
            </main>
          )}
        </>
      ) : (
        <main className="welcome">
          <h2>Review bounding-box annotations, fast.</h2>
          <p>
            Load a CSV with one row per box, mark each image as OK, bad or unsure, then export the results. Everything
            stays in your browser.
          </p>
          <pre className="welcome__csv" aria-label="Example CSV">
            {`image_url,label,left,top,right,bottom
https://example.com/cat.jpg,cat,34,50,410,388
https://example.com/cat.jpg,collar,180,300,260,340`}
          </pre>
          <p className="welcome__hint">
            Columns can be in any order. Coordinates are pixels in the original image. Drop a CSV anywhere on the page,
            or try the sample data.
          </p>
          <div className="actions actions--center">
            <button type="button" className="btn btn--primary" onClick={() => loadCsv(SAMPLE_CSV, 'sample data')}>
              Load sample data
            </button>
            <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
              Choose a CSV…
            </button>
          </div>
        </main>
      )}

      <footer className="shortcuts" aria-label="Keyboard shortcuts">
        <span><kbd>J</kbd>/<kbd>K</kbd> next/prev</span>
        <span><kbd>1</kbd> OK</span>
        <span><kbd>2</kbd> bad</span>
        <span><kbd>3</kbd> unsure</span>
        <span><kbd>0</kbd> reset</span>
        <span><kbd>N</kbd> note</span>
        <span><kbd>B</kbd> toggle boxes</span>
        <span><kbd>Esc</kbd> leave note</span>
      </footer>
    </div>
  );
}

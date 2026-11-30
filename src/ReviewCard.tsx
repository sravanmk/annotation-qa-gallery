import { forwardRef, memo } from 'react';
import AnnotatedImage from './AnnotatedImage';
import type { ImageItem, Review, Status } from './lib/types';

export const STATUS_META: Record<Exclude<Status, 'pending'>, { label: string; key: string }> = {
  ok: { label: 'OK', key: '1' },
  bad: { label: 'Bad', key: '2' },
  unsure: { label: 'Unsure', key: '3' },
};

interface Props {
  item: ImageItem;
  index: number;
  review: Review;
  selected: boolean;
  showBoxes: boolean;
  onSelect: (url: string) => void;
  onStatus: (url: string, status: Status) => void;
  onNote: (url: string, note: string) => void;
}

function fileName(url: string): string {
  try {
    const path = new URL(url, 'https://x.invalid/').pathname;
    return decodeURIComponent(path.split('/').filter(Boolean).pop() ?? url);
  } catch {
    return url;
  }
}

const ReviewCard = forwardRef<HTMLElement, Props>(function ReviewCard(
  { item, index, review, selected, showBoxes, onSelect, onStatus, onNote },
  ref,
) {
  const titleId = `card-title-${index}`;
  return (
    <article
      ref={ref}
      className={`card card--${review.status}${selected ? ' card--selected' : ''}`}
      aria-labelledby={titleId}
      aria-current={selected ? 'true' : undefined}
      onClick={() => onSelect(item.url)}
    >
      <AnnotatedImage url={item.url} boxes={item.boxes} showBoxes={showBoxes} />
      <div className="card__body">
        <div className="card__head">
          <h2 id={titleId} className="card__title" title={item.url}>
            <span className="card__index">#{index + 1}</span> {fileName(item.url)}
          </h2>
          <span className={`badge badge--${review.status}`}>{review.status}</span>
        </div>
        <p className="card__meta">
          {item.boxes.length} box{item.boxes.length === 1 ? '' : 'es'}
        </p>
        <div className="status-group" role="group" aria-label={`Review status for image ${index + 1}`}>
          {(Object.keys(STATUS_META) as (keyof typeof STATUS_META)[]).map((s) => (
            <button
              key={s}
              type="button"
              className={`status-btn status-btn--${s}`}
              aria-pressed={review.status === s}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(item.url);
                onStatus(item.url, review.status === s ? 'pending' : s);
              }}
            >
              {STATUS_META[s].label}
              <kbd aria-hidden="true">{STATUS_META[s].key}</kbd>
            </button>
          ))}
        </div>
        <label className="note">
          <span className="visually-hidden">Note for image {index + 1}</span>
          <textarea
            rows={2}
            placeholder="Optional note…"
            value={review.note}
            onFocus={() => onSelect(item.url)}
            onChange={(e) => onNote(item.url, e.target.value)}
          />
        </label>
      </div>
    </article>
  );
});

export default memo(ReviewCard);

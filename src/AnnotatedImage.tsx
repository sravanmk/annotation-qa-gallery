import { useEffect, useRef, useState } from 'react';
import { boxToPercent } from './lib/scale';
import type { Box, Size } from './lib/types';

interface Props {
  url: string;
  boxes: Box[];
  showBoxes: boolean;
}

/** Stable colour per label so the same class looks the same everywhere. */
export function labelHue(label: string): number {
  let h = 0;
  for (let i = 0; i < label.length; i++) h = (h * 31 + label.charCodeAt(i)) >>> 0;
  return h % 360;
}

export default function AnnotatedImage({ url, boxes, showBoxes }: Props) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [natural, setNatural] = useState<Size | null>(null);
  const [failed, setFailed] = useState(false);

  const measure = () => {
    const img = imgRef.current;
    if (img && img.naturalWidth > 0) setNatural({ width: img.naturalWidth, height: img.naturalHeight });
  };

  useEffect(() => {
    setNatural(null);
    setFailed(false);
    // Cached images may already be complete before React attaches onLoad.
    if (imgRef.current?.complete) measure();
  }, [url]);

  const labels = [...new Set(boxes.map((b) => b.label || 'unlabeled'))].join(', ');

  if (failed) {
    return (
      <div className="stage stage--error" role="img" aria-label={`Image failed to load: ${url}`}>
        <span>Image failed to load</span>
        <code>{url}</code>
      </div>
    );
  }

  return (
    <div className="stage">
      <div className="frame">
        <img
          ref={imgRef}
          src={url}
          alt={`Annotated image with ${boxes.length} box${boxes.length === 1 ? '' : 'es'}: ${labels}`}
          loading="lazy"
          decoding="async"
          onLoad={measure}
          onError={() => setFailed(true)}
        />
        {showBoxes &&
          natural &&
          boxes.map((box, i) => {
            const r = boxToPercent(box, natural);
            const hue = labelHue(box.label);
            return (
              <div
                key={i}
                className={`bbox${r.clipped ? ' bbox--clipped' : ''}${r.top < 8 ? ' bbox--top' : ''}`}
                style={{
                  left: `${r.left}%`,
                  top: `${r.top}%`,
                  width: `${r.width}%`,
                  height: `${r.height}%`,
                  ['--hue' as string]: hue,
                }}
                title={`${box.label || 'unlabeled'} [${box.left}, ${box.top}, ${box.right}, ${box.bottom}]${r.clipped ? ' (extends past image)' : ''}`}
                aria-hidden="true"
              >
                <span className="bbox__label">{box.label || 'unlabeled'}</span>
              </div>
            );
          })}
      </div>
    </div>
  );
}

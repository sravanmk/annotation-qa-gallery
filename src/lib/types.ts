export interface Box {
  label: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** One gallery entry: an image and every box annotated on it. */
export interface ImageItem {
  url: string;
  boxes: Box[];
}

export type Status = 'pending' | 'ok' | 'bad' | 'unsure';

export const STATUSES: readonly Status[] = ['pending', 'ok', 'bad', 'unsure'];

export interface Review {
  status: Status;
  note: string;
}

export type Reviews = Record<string, Review>;

export interface Size {
  width: number;
  height: number;
}

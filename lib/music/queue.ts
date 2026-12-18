export type Queue<T> = { tracks: readonly T[]; index: number };

/** Broken tracks in a row before giving up: by then it is probably the connection. */
export const MAX_FAILURES = 3;

/** The queue moved by one. Null after the last track. */
export function step<T>(queue: Queue<T>, by: 1 | -1): Queue<T> | null {
  const index = Math.max(0, queue.index + by);
  return index < queue.tracks.length ? { ...queue, index } : null;
}

/** Where to go when a track cannot play. Null to stop trying. */
export function afterFailure<T>(queue: Queue<T>, failuresInARow: number): Queue<T> | null {
  return failuresInARow < MAX_FAILURES ? step(queue, 1) : null;
}

// Several loads of the same part of a page can be in flight at once: clicking
// "30 Hari Terakhir" and then "Bulan Ini" quickly, or the assistant saving a
// deal meanwhile. Their answers may arrive in any order, so only the newest
// load of a part may write its figures and end its spinner; an older answer
// that comes in later is dropped.
export interface LatestRequest {
  /** Starts a load and returns its ticket. Every older ticket is now stale. */
  start(): number;
  /** Whether the load with this ticket is still the newest one. */
  isLatest(ticket: number): boolean;
}

export function latestRequest(): LatestRequest {
  let newest = 0;
  return {
    start: () => {
      newest += 1;
      return newest;
    },
    isLatest: (ticket) => ticket === newest,
  };
}

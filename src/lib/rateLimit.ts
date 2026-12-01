/** How long tag lookups stand back after the API answered 429. */
export const RATE_LIMIT_PAUSE_MS = 60_000;

/** Thrown so callers can say "slow down" rather than "the API is down". */
export class RateLimited extends Error {
  constructor() {
    super("rate limited");
  }
}

let pausedUntil = 0;

/** A 429 counts against the whole IP, whichever request happened to hit it. */
export function noteRateLimit() {
  pausedUntil = Date.now() + RATE_LIMIT_PAUSE_MS;
}

/** Optional requests (tag lookups) are skipped while this holds. */
export function isRateLimited(): boolean {
  return Date.now() < pausedUntil;
}

export function resetRateLimit() {
  pausedUntil = 0;
}

/** One retry, but never of a 429: that only spends more of the limit. */
export function shouldRetry(failureCount: number, error: Error): boolean {
  return failureCount < 1 && !(error instanceof RateLimited);
}

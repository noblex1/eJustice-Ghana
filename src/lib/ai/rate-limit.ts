/**
 * Tiny in-memory rate limiter for the public assistant endpoint.
 *
 * Chat turns cost real provider credit, so the route throttles per client
 * address. It is intentionally per-instance (no shared store): the goal is
 * to stop a single tab or script hammering the endpoint, not to be a
 * billing-grade quota. Serverless instances each keep their own window.
 */

export interface RateLimitResult {
  allowed: boolean;
  /** Milliseconds until a slot frees up (0 when allowed). */
  retryAfterMs: number;
  /** Requests still available in the current window. */
  remaining: number;
}

export interface RateLimiter {
  check(key: string, now?: number): RateLimitResult;
}

export function createRateLimiter(options: {
  limit: number;
  windowMs: number;
  /** Cap on tracked keys, so unique-address traffic cannot grow memory. */
  maxKeys?: number;
}): RateLimiter {
  const { limit, windowMs } = options;
  const maxKeys = options.maxKeys ?? 5_000;
  const hits = new Map<string, number[]>();

  const prune = (timestamps: number[], now: number): number[] =>
    timestamps.filter((at) => now - at < windowMs);

  const evictIfNeeded = (now: number) => {
    if (hits.size <= maxKeys) return;
    for (const [key, timestamps] of hits) {
      if (prune(timestamps, now).length === 0) hits.delete(key);
      if (hits.size <= maxKeys) return;
    }
    // Still full: drop the oldest-inserted entry.
    const oldest = hits.keys().next();
    if (!oldest.done) hits.delete(oldest.value);
  };

  return {
    check(key, now = Date.now()) {
      const recent = prune(hits.get(key) ?? [], now);
      if (recent.length >= limit) {
        hits.set(key, recent);
        const oldest = recent[0] ?? now;
        return {
          allowed: false,
          retryAfterMs: Math.max(0, oldest + windowMs - now),
          remaining: 0,
        };
      }
      recent.push(now);
      // Re-insert so Map order reflects recency for eviction.
      hits.delete(key);
      hits.set(key, recent);
      evictIfNeeded(now);
      return {
        allowed: true,
        retryAfterMs: 0,
        remaining: Math.max(0, limit - recent.length),
      };
    },
  };
}

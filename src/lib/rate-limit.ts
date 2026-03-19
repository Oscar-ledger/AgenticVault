/**
 * In-memory rate limiter. Per-key (e.g. API key or IP) sliding window.
 * Resets on server restart.
 */
const windowMs = 60 * 1000; // 1 minute
const maxRequests = 60;

const hits = new Map<string, number[]>();

function prune(key: string): void {
  const now = Date.now();
  const list = hits.get(key) ?? [];
  const kept = list.filter((t) => now - t < windowMs);
  if (kept.length === 0) hits.delete(key);
  else hits.set(key, kept);
}

export function isRateLimited(key: string): boolean {
  prune(key);
  const list = hits.get(key) ?? [];
  return list.length >= maxRequests;
}

export function recordHit(key: string): void {
  const list = hits.get(key) ?? [];
  list.push(Date.now());
  hits.set(key, list);
}

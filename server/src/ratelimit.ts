// Small in-memory rate limiter (one Node process serves the site).
// Keys are e-mail addresses where possible: client IPs behind the hosting proxy are not
// reliable enough to lock anyone out by IP.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
}, 60_000).unref();

/** Counts one hit; returns the seconds to wait when the limit is exceeded, otherwise 0. */
export function hit(key: string, max: number, windowMs: number): number {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count++;
  return b.count > max ? Math.ceil((b.resetAt - now) / 1000) : 0;
}

/** Whether the limit is already exceeded, without counting a hit. */
export function blocked(key: string, max: number): number {
  const b = buckets.get(key);
  if (!b || b.resetAt <= Date.now()) return 0;
  return b.count >= max ? Math.ceil((b.resetAt - Date.now()) / 1000) : 0;
}

export function reset(key: string) {
  buckets.delete(key);
}

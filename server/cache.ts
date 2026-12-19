/** Tiny in-memory TTL cache to save API quota on repeated lookups. */
export class TTLCache<V> {
  private store = new Map<string, { value: V; expires: number }>()
  constructor(
    private ttlMs: number,
    private maxEntries = 500,
  ) {}

  get(key: string): V | undefined {
    const hit = this.store.get(key)
    if (!hit) return undefined
    if (hit.expires < Date.now()) {
      this.store.delete(key)
      return undefined
    }
    return hit.value
  }

  set(key: string, value: V) {
    if (this.store.size >= this.maxEntries) {
      // Map preserves insertion order: drop the oldest entry.
      const oldest = this.store.keys().next().value
      if (oldest !== undefined) this.store.delete(oldest)
    }
    this.store.set(key, { value, expires: Date.now() + this.ttlMs })
  }
}

/** Fixed-window per-key rate limiter. */
export class RateLimiter {
  private hits = new Map<string, { count: number; reset: number }>()
  constructor(
    private limit: number,
    private windowMs: number,
  ) {}

  allow(key: string): boolean {
    const now = Date.now()
    const entry = this.hits.get(key)
    if (!entry || entry.reset < now) {
      this.hits.set(key, { count: 1, reset: now + this.windowMs })
      if (this.hits.size > 5000) this.hits.clear()
      return true
    }
    entry.count++
    return entry.count <= this.limit
  }
}

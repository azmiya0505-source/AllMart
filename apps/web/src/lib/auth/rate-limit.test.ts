import { describe, it, expect, beforeEach } from 'vitest';
import { checkRateLimit, rateLimitKey, type RedisEval } from './rate-limit';

class FakeRedis implements RedisEval {
  private store = new Map<string, { value: string; expiry?: number }>();

  async eval(
    _script: string,
    _numkeys: number,
    key: string,
    limit: string,
    ttl: string,
  ): Promise<[number, number]> {
    const now = Date.now();
    const entry = this.store.get(key);
    let current = entry ? Number(entry.value) : 0;

    if (entry && entry.expiry && now > entry.expiry) {
      this.store.delete(key);
      current = 0;
    }

    const limitNum = Number(limit);
    const ttlNum = Number(ttl);

    if (current >= limitNum) {
      const ttlRemaining = entry && entry.expiry ? Math.max(0, Math.ceil((entry.expiry - now) / 1000)) : ttlNum;
      return [0, ttlRemaining > 0 ? ttlRemaining : ttlNum];
    }

    current += 1;
    const expiry = entry?.expiry ?? now + ttlNum * 1000;
    this.store.set(key, { value: String(current), expiry });
    return [1, 0];
  }

  async get(key: string): Promise<string | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    const now = Date.now();
    if (entry.expiry && now > entry.expiry) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, _mode: string, ttl: number): Promise<'OK'> {
    const now = Date.now();
    this.store.set(key, { value: String(value), expiry: now + ttl * 1000 });
    return 'OK';
  }

  async del(...keys: string[]): Promise<number> {
    let count = 0;
    for (const key of keys) {
      if (this.store.delete(key)) count += 1;
    }
    return count;
  }

  async exists(key: string): Promise<number> {
    const entry = this.store.get(key);
    if (!entry) return 0;
    const now = Date.now();
    if (entry.expiry && now > entry.expiry) {
      this.store.delete(key);
      return 0;
    }
    return 1;
  }

  async ttl(key: string): Promise<number> {
    const entry = this.store.get(key);
    if (!entry) return -1;
    const now = Date.now();
    if (entry.expiry && now > entry.expiry) {
      this.store.delete(key);
      return -1;
    }
    const expiry = entry.expiry ?? 0;
    return Math.max(0, Math.ceil((expiry - now) / 1000));
  }

  async incr(key: string): Promise<number> {
    const now = Date.now();
    const entry = this.store.get(key);
    let current = entry ? Number(entry.value) : 0;
    current += 1;
    const expiry = entry?.expiry ?? now + 3600 * 1000;
    this.store.set(key, { value: String(current), expiry });
    return current;
  }

  async expire(key: string, ttl: number): Promise<number> {
    const entry = this.store.get(key);
    if (!entry) return 0;
    const now = Date.now();
    this.store.set(key, { value: entry.value, expiry: now + ttl * 1000 });
    return 1;
  }
}

describe('rate limiting', () => {
  let redis: FakeRedis;

  beforeEach(() => {
    redis = new FakeRedis();
  });

  it('allows requests under the limit', async () => {
    const key = rateLimitKey('start', 'ip:127.0.0.1');
    for (let i = 0; i < 10; i += 1) {
      const result = await checkRateLimit(redis, key, 10, 3600);
      expect(result.allowed).toBe(true);
    }
  });

  it('blocks requests over the limit', async () => {
    const key = rateLimitKey('start', 'ip:127.0.0.1');
    for (let i = 0; i < 10; i += 1) {
      await checkRateLimit(redis, key, 10, 3600);
    }
    const result = await checkRateLimit(redis, key, 10, 3600);
    expect(result.allowed).toBe(false);
    expect(result.retryAfter).toBeGreaterThan(0);
  });

  it('uses separate counters for different keys', async () => {
    const key1 = rateLimitKey('start', 'ip:1.1.1.1');
    const key2 = rateLimitKey('start', 'ip:2.2.2.2');
    for (let i = 0; i < 10; i += 1) {
      await checkRateLimit(redis, key1, 10, 3600);
    }
    expect((await checkRateLimit(redis, key1, 10, 3600)).allowed).toBe(false);
    expect((await checkRateLimit(redis, key2, 10, 3600)).allowed).toBe(true);
  });

  it('sets a TTL on the counter key', async () => {
    const key = rateLimitKey('start', 'ip:127.0.0.1');
    await checkRateLimit(redis, key, 1, 1);
    expect((await checkRateLimit(redis, key, 1, 1)).allowed).toBe(false);
    const ttl = await redis.ttl(key);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(1);
  });
});

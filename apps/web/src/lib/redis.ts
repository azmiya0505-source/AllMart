import Redis from 'ioredis';
import type { Redis as RedisClientType } from 'ioredis';

let redis: RedisClientType | null = null;

export function getRedis(): RedisClientType {
  if (redis) {
    return redis;
  }

  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error('REDIS_URL is not set');
  }

  redis = new Redis(url, {
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });

  return redis;
}

export async function redisDisconnect(): Promise<void> {
  if (redis) {
    await redis.quit().catch(() => {});
    redis = null;
  }
}

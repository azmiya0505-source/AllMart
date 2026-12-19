import { Redis } from '@upstash/redis';

let redisClient: Redis | null = null;

/**
 * Returns a singleton @upstash/redis REST client configured from
 * UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (with KV_REST_API_* fallback).
 */
export function getRedis(): Redis {
  if (redisClient !== null) {
    return redisClient;
  }

  const url = process.env['UPSTASH_REDIS_REST_URL'] ?? process.env['KV_REST_API_URL'];
  const token = process.env['UPSTASH_REDIS_REST_TOKEN'] ?? process.env['KV_REST_API_TOKEN'];

  if (!url || !token) {
    throw new Error('UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set');
  }

  redisClient = Redis.fromEnv();
  return redisClient;
}

export async function redisDisconnect(): Promise<void> {
  // Upstash Redis uses stateless HTTP/REST requests; no persistent connection to close.
  redisClient = null;
}

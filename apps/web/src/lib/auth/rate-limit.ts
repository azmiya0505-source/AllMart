export interface RateLimitResult {
  allowed: boolean;
  retryAfter: number | undefined;
}

export interface RedisEval {
  eval(script: string, numkeys: number, ...args: string[]): Promise<[number, number]>;
}

const SCRIPT = `
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local ttl = tonumber(ARGV[2])
local current = tonumber(redis.call('GET', key) or '0')
if current >= limit then
  local ttlRemaining = tonumber(redis.call('TTL', key))
  return { 0, ttlRemaining > 0 ? ttlRemaining : ttl }
end
redis.call('INCR', key)
if current == 0 then
  redis.call('EXPIRE', key, ttl)
end
return { 1, 0 }
`;

export async function checkRateLimit(
  redis: RedisEval,
  key: string,
  limit: number,
  ttlSeconds: number,
): Promise<RateLimitResult> {
  const result = await redis.eval(SCRIPT, 1, key, String(limit), String(ttlSeconds));

  const arr = result as unknown as [number, number];
  const allowed = arr[0] === 1;
  const retryAfter = arr[1] > 0 ? arr[1] : undefined;

  return { allowed, retryAfter };
}

export function rateLimitKey(prefix: string, identifier: string): string {
  return `rl:${prefix}:${identifier}`;
}

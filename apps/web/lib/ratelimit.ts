import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

/**
 * Best-effort rate limit for public/agent endpoints.
 * If Upstash env vars are not set, this returns `null` and callers should skip limiting.
 */
export function getRateLimiter() {
  const redis = getRedis();
  if (!redis) return null;

  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(30, "60 s"), // 30 requests / minute
    analytics: true,
    prefix: "taskwise:rl",
  });
}


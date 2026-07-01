// @ts-nocheck
/**
 * Server-side sliding-window rate limiter for Supabase Edge Functions (Deno)
 *
 * Uses Upstash Redis sorted sets — handles millions of concurrent users
 * because each check is a single atomic Redis pipeline (~1 ms round-trip).
 *
 * Required env vars (Supabase Dashboard → Edge Functions → Secrets):
 *   UPSTASH_REDIS_REST_URL
 *   UPSTASH_REDIS_REST_TOKEN
 *
 * Usage:
 *   import { checkRateLimit } from '../_shared/rateLimiter.ts';
 *
 *   const { allowed, remaining } = await checkRateLimit(
 *     `notify:${userId}`,   // unique identifier per user/action
 *     10,                   // max 10 requests
 *     60                    // per 60 seconds
 *   );
 *   if (!allowed) {
 *     return new Response('Too Many Requests', { status: 429 });
 *   }
 */

const REDIS_URL = Deno.env.get('UPSTASH_REDIS_REST_URL') ?? '';
const REDIS_TOKEN = Deno.env.get('UPSTASH_REDIS_REST_TOKEN') ?? '';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInSeconds: number;
}

/**
 * Sliding-window rate limit check.
 *
 * @param identifier    Unique key, e.g. `search:${userId}` or `notify:${ip}`
 * @param limit         Max requests allowed in the window
 * @param windowSeconds Length of the sliding window in seconds
 */
export async function checkRateLimit(
  identifier: string,
  limit = 100,
  windowSeconds = 60
): Promise<RateLimitResult> {
  // Fail open if Redis is not configured (so the app still works without it)
  if (!REDIS_URL || !REDIS_TOKEN) {
    return { allowed: true, remaining: limit, resetInSeconds: windowSeconds };
  }

  const now = Date.now(); // ms
  const windowStart = now - windowSeconds * 1000;
  const key = `rl:${identifier}`;
  const member = `${now}:${crypto.randomUUID()}`;

  // Atomic pipeline:
  // 1. Remove expired members
  // 2. Add current request
  // 3. Count members in window
  // 4. Set key expiry
  const pipeline = [
    ['zremrangebyscore', key, '-inf', windowStart.toString()],
    ['zadd', key, now.toString(), member],
    ['zcard', key],
    ['expire', key, windowSeconds.toString()],
  ];

  try {
    const res = await fetch(`${REDIS_URL}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pipeline),
    });

    if (!res.ok) return { allowed: true, remaining: limit, resetInSeconds: windowSeconds };

    const results = await res.json();
    const count: number = results[2]?.result ?? 0;

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetInSeconds: windowSeconds,
    };
  } catch {
    // Network failure — fail open to avoid blocking legitimate traffic
    return { allowed: true, remaining: limit, resetInSeconds: windowSeconds };
  }
}

/**
 * Extract the caller's IP address from the request, falling back to 'unknown'.
 * Use as the identifier when you want per-IP limiting instead of per-user.
 */
export function getClientIp(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  );
}

/** Build standard 429 rate-limit response headers. */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': result.resetInSeconds.toString(),
    'Retry-After': result.resetInSeconds.toString(),
  };
}

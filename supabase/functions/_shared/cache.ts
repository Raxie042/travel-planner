// @ts-nocheck
/**
 * Server-side Redis cache for Supabase Edge Functions (Deno)
 *
 * Uses Upstash Redis REST API — works in Deno without native modules.
 *
 * Required env vars (set in Supabase Dashboard → Edge Functions → Secrets):
 *   UPSTASH_REDIS_REST_URL   — e.g. https://xxx.upstash.io
 *   UPSTASH_REDIS_REST_TOKEN — your Upstash token
 *
 * Usage:
 *   import { edgeCache } from '../_shared/cache.ts';
 *
 *   const data = await edgeCache.getOrFetch(
 *     'properties:nyc',
 *     async () => { ... fetch from DB ... },
 *     300   // 5-min TTL
 *   );
 */

const REDIS_URL = Deno.env.get('UPSTASH_REDIS_REST_URL') ?? '';
const REDIS_TOKEN = Deno.env.get('UPSTASH_REDIS_REST_TOKEN') ?? '';

const redisAvailable = !!REDIS_URL && !!REDIS_TOKEN;

async function redisCommand<T = unknown>(...args: (string | number)[]): Promise<T | null> {
  if (!redisAvailable) return null;
  try {
    const res = await fetch(`${REDIS_URL}/${args.map(encodeURIComponent).join('/')}`, {
      headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.result as T;
  } catch {
    return null;
  }
}

async function get<T>(key: string): Promise<T | null> {
  const raw = await redisCommand<string>('GET', key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function set<T>(key: string, data: T, ttlSeconds = 300): Promise<void> {
  if (!redisAvailable) return;
  try {
    await fetch(`${REDIS_URL}/set/${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        value: JSON.stringify(data),
        ex: ttlSeconds,
      }),
    });
  } catch {}
}

async function invalidate(key: string): Promise<void> {
  await redisCommand('DEL', key);
}

async function getOrFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlSeconds = 300
): Promise<T> {
  const cached = await get<T>(key);
  if (cached !== null) return cached;
  const fresh = await fetcher();
  await set(key, fresh, ttlSeconds);
  return fresh;
}

export const edgeCache = { get, set, invalidate, getOrFetch };

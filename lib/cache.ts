/**
 * Two-level cache for React Native
 *
 * Level 1 — In-memory Map:  zero latency, lost on app restart
 * Level 2 — AsyncStorage:   survives restarts, ~1-2 ms reads
 *
 * Both levels respect TTL so stale data is never returned.
 *
 * Usage:
 *   import { cache } from '../lib/cache';
 *
 *   // Manual get/set
 *   await cache.set('properties:nyc', data, 300);       // 5-min TTL
 *   const data = await cache.get<Property[]>('properties:nyc');
 *
 *   // Recommended: getOrFetch (cache-aside pattern)
 *   const properties = await cache.getOrFetch(
 *     'properties:nyc',
 *     () => supabaseRead.from('properties').select('*').eq('city', 'NYC'),
 *     300
 *   );
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = '@tp_cache:';

interface CacheEntry<T> {
  data: T;
  expiresAt: number; // Unix ms
}

// ─── Level 1: in-memory store ─────────────────────────────────────────────────
const memStore = new Map<string, CacheEntry<unknown>>();

function memGet<T>(key: string): T | null {
  const entry = memStore.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memStore.delete(key);
    return null;
  }
  return entry.data;
}

function memSet<T>(key: string, data: T, ttlMs: number): void {
  memStore.set(key, { data, expiresAt: Date.now() + ttlMs });
}

// ─── Level 2: AsyncStorage ────────────────────────────────────────────────────
async function diskGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (Date.now() > entry.expiresAt) {
      // Expired — clean up in background, don't await
      AsyncStorage.removeItem(CACHE_PREFIX + key).catch(() => {});
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

async function diskSet<T>(key: string, data: T, ttlMs: number): Promise<void> {
  try {
    const entry: CacheEntry<T> = { data, expiresAt: Date.now() + ttlMs };
    await AsyncStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Storage quota reached — memory cache still serves the request
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Read from cache. Returns null on miss or expiry.
 */
async function get<T>(key: string): Promise<T | null> {
  const mem = memGet<T>(key);
  if (mem !== null) return mem;

  const disk = await diskGet<T>(key);
  if (disk !== null) {
    // Warm memory cache so next read is instant
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + key).catch(() => null);
    if (raw) {
      const entry: CacheEntry<T> = JSON.parse(raw);
      memSet(key, disk, entry.expiresAt - Date.now());
    }
    return disk;
  }

  return null;
}

/**
 * Write to both cache levels.
 * @param ttlSeconds  Time-to-live in seconds (default 5 minutes)
 */
async function set<T>(key: string, data: T, ttlSeconds = 300): Promise<void> {
  const ttlMs = ttlSeconds * 1000;
  memSet(key, data, ttlMs);
  await diskSet(key, data, ttlMs);
}

/**
 * Remove a key from both levels (call after a write/mutation).
 */
async function invalidate(key: string): Promise<void> {
  memStore.delete(key);
  await AsyncStorage.removeItem(CACHE_PREFIX + key).catch(() => {});
}

/**
 * Remove all keys matching a prefix (e.g. 'properties:' to bust all property caches).
 */
async function invalidatePrefix(prefix: string): Promise<void> {
  // Memory
  for (const key of memStore.keys()) {
    if (key.startsWith(prefix)) memStore.delete(key);
  }
  // AsyncStorage
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const matching = allKeys.filter(k => k.startsWith(CACHE_PREFIX + prefix));
    if (matching.length > 0) await AsyncStorage.multiRemove(matching);
  } catch {}
}

/**
 * Cache-aside: return cached value if fresh, otherwise fetch, cache, and return.
 *
 * @param key         Cache key
 * @param fetcher     Async function that returns fresh data
 * @param ttlSeconds  TTL in seconds (default 5 minutes)
 */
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

export const cache = { get, set, invalidate, invalidatePrefix, getOrFetch };

// ─── Cache key helpers ────────────────────────────────────────────────────────
// Centralised key builders keep naming consistent across the app.

export const CacheKeys = {
  properties: (filters: string) => `properties:${filters}`,
  propertyDetail: (id: string) => `property:${id}`,
  recommendations: (userId: string) => `recommendations:${userId}`,
  userProfile: (userId: string) => `profile:${userId}`,
  tripPlans: (userId: string) => `trips:${userId}`,
  priceAlerts: (userId: string) => `price_alerts:${userId}`,
  destinations: () => `destinations:all`,
} as const;

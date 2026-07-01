/**
 * Client-side rate limiter (sliding window, in-memory)
 *
 * Prevents the app from hammering the server if the user triggers rapid
 * repeated actions (e.g. spam-tapping search).  This is a first line of
 * defence — the real protection lives in the edge functions.
 *
 * Usage:
 *   import { searchRateLimiter } from '../lib/rateLimiter';
 *
 *   if (!searchRateLimiter.isAllowed()) {
 *     Alert.alert('Too many searches', 'Please wait a moment.');
 *     return;
 *   }
 *
 *   // Or use throttle() to auto-wait:
 *   await apiRateLimiter.throttle();
 *   const result = await fetchSomething();
 */

class SlidingWindowRateLimiter {
  private timestamps: number[] = [];
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  /** Returns true if the request is allowed, false if rate-limited. */
  isAllowed(): boolean {
    const now = Date.now();
    // Drop timestamps outside the window
    this.timestamps = this.timestamps.filter(t => now - t < this.windowMs);

    if (this.timestamps.length >= this.maxRequests) return false;

    this.timestamps.push(now);
    return true;
  }

  /** How many requests remain in the current window. */
  remaining(): number {
    const now = Date.now();
    this.timestamps = this.timestamps.filter(t => now - t < this.windowMs);
    return Math.max(0, this.maxRequests - this.timestamps.length);
  }

  /**
   * Resolves immediately if allowed, otherwise waits until the oldest
   * request in the window expires (making room for a new one).
   */
  async throttle(): Promise<void> {
    if (this.isAllowed()) return;

    const now = Date.now();
    const oldest = this.timestamps[0];
    const waitMs = this.windowMs - (now - oldest) + 10; // +10 ms buffer
    await new Promise<void>(resolve => setTimeout(resolve, waitMs));
    return this.throttle(); // Re-check after waiting
  }
}

// ─── Pre-configured limiters ──────────────────────────────────────────────────

/** General API calls: 60 requests per minute */
export const apiRateLimiter = new SlidingWindowRateLimiter(60, 60_000);

/** Search/filter requests: 20 per minute (more expensive) */
export const searchRateLimiter = new SlidingWindowRateLimiter(20, 60_000);

/** Auth actions (login, register, password reset): 5 per minute */
export const authRateLimiter = new SlidingWindowRateLimiter(5, 60_000);

/** Booking actions: 10 per minute */
export const bookingRateLimiter = new SlidingWindowRateLimiter(10, 60_000);

/** AI trip planning requests: 5 per minute (high-cost operations) */
export const aiRateLimiter = new SlidingWindowRateLimiter(5, 60_000);

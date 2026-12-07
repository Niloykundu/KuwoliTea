import type { NextRequest } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

declare global {
  var __kuwoliRateLimitStore: Map<string, Bucket> | undefined;
}

function getStore() {
  if (!globalThis.__kuwoliRateLimitStore) {
    globalThis.__kuwoliRateLimitStore = new Map();
  }
  return globalThis.__kuwoliRateLimitStore;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim() || "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Simple in-memory fixed-window rate limiter.
 * Returns { allowed: true } when under limit, or { allowed: false, retryAfterSeconds } when exceeded.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const store = getStore();
  const now = Date.now();

  // Periodic cleanup to keep memory bounded
  if (store.size > 2000) {
    for (const [k, v] of store.entries()) {
      if (v.resetAt <= now) {
        store.delete(k);
      }
    }
  }

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

import { NextRequest, NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Shared rate limiter.
 * - Production: Upstash Redis (set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).
 *   Works across serverless instances.
 * - No env vars (local dev): in-memory fallback, with cleanup so it can't grow forever.
 */

const hasRedis = !!process.env.UPSTASH_REDIS_REST_URL && !!process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = hasRedis ? Redis.fromEnv() : null;

const limiters = new Map<string, Ratelimit>();
function getLimiter(name: string, max: number, windowSec: number) {
  const key = `${name}:${max}:${windowSec}`;
  let l = limiters.get(key);
  if (!l) {
    l = new Ratelimit({
      redis: redis!,
      limiter: Ratelimit.slidingWindow(max, `${windowSec} s`),
      prefix: `rl:${name}`,
    });
    limiters.set(key, l);
  }
  return l;
}

// ---- in-memory fallback (dev only) ----
const MAX_KEYS = 10_000;
const mem = new Map<string, number[]>();
function memLimit(id: string, max: number, windowMs: number) {
  const now = Date.now();
  if (mem.size > MAX_KEYS) {
    for (const [k, v] of mem) {
      if (!v.length || now - v[v.length - 1] > windowMs) mem.delete(k);
    }
    if (mem.size > MAX_KEYS) mem.clear(); // hard cap: never grow unbounded
  }
  const stamps = (mem.get(id) ?? []).filter((t) => now - t < windowMs);
  if (stamps.length >= max) {
    const retryAfter = Math.ceil((windowMs - (now - stamps[0])) / 1000);
    mem.set(id, stamps);
    return { ok: false, retryAfter };
  }
  stamps.push(now);
  mem.set(id, stamps);
  return { ok: true, retryAfter: 0 };
}

/**
 * @param name   bucket name, e.g. "contact"
 * @param id     who is being limited: client IP, or user.id for logged-in users
 * @param max    allowed requests per window
 * @param windowSec window length in seconds
 */
export async function rateLimit(name: string, id: string, max: number, windowSec: number) {
  if (!redis) return memLimit(`${name}:${id}`, max, windowSec * 1000);
  try {
    const res = await getLimiter(name, max, windowSec).limit(id);
    return {
      ok: res.success,
      retryAfter: res.success ? 0 : Math.max(1, Math.ceil((res.reset - Date.now()) / 1000)),
    };
  } catch (err) {
    // Redis outage must not take the site down: fail open, but log it.
    console.error("Rate limiter unavailable, failing open:", err);
    return { ok: true, retryAfter: 0 };
  }
}

/**
 * Client IP. Do NOT blindly trust the first X-Forwarded-For value: clients can set it.
 * Pick the header your host overwrites/sets itself:
 *   Vercel -> "x-real-ip" (default)   Cloudflare -> "cf-connecting-ip"
 * Set CLIENT_IP_HEADER in env if you use something else.
 */
export function getClientIp(req: NextRequest): string {
  const header = (process.env.CLIENT_IP_HEADER || "x-real-ip").toLowerCase();
  const v = req.headers.get(header)?.split(",")[0]?.trim();
  return v || "unknown";
}

export function tooMany(retryAfter: number, message = "Too many requests. Please try again later.") {
  return NextResponse.json(
    { error: message },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  );
}

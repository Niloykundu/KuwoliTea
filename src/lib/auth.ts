import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { ensureDb } from "./db";

export const SESSION_COOKIE = "kuwoli_session";
export const CART_COOKIE = "kuwoli_cart_token";

export function getSessionCookieOptions(req: NextRequest) {
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol;
  const isHttps = proto.startsWith("https");
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  };
}

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: "customer" | "admin";
  verified: boolean;
}

interface CachedSession {
  user: SessionUser;
  expiresAtMs: number;
  cachedUntilMs: number;
}

declare global {
  var __kuwoliSessionCache: Map<string, CachedSession> | undefined;
}

const SESSION_CACHE_TTL_MS = 60 * 1000;

function getSessionCache() {
  if (!globalThis.__kuwoliSessionCache) {
    globalThis.__kuwoliSessionCache = new Map();
  }
  return globalThis.__kuwoliSessionCache;
}

export function invalidateSessionCache(tokenOrUserId?: string | number) {
  const cache = getSessionCache();
  if (tokenOrUserId === undefined) {
    cache.clear();
    return;
  }
  if (typeof tokenOrUserId === "string") {
    cache.delete(tokenOrUserId);
    return;
  }
  for (const [key, val] of cache.entries()) {
    if (val.user.id === tokenOrUserId) {
      cache.delete(key);
    }
  }
}

export async function createSession(userId: number, user?: SessionUser): Promise<string> {
  const pool = await ensureDb();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAtMs = Date.now() + 1000 * 60 * 60 * 24 * 14;
  const expiresAt = new Date(expiresAtMs).toISOString();
  await pool.query(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)",
    [token, userId, expiresAt]
  );
  if (user) {
    getSessionCache().set(token, {
      user,
      expiresAtMs,
      cachedUntilMs: Date.now() + SESSION_CACHE_TTL_MS,
    });
  }
  return token;
}

export async function deleteSession(token: string) {
  invalidateSessionCache(token);
  const pool = await ensureDb();
  await pool.query("DELETE FROM sessions WHERE id = $1", [token]);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const cache = getSessionCache();
  const cached = cache.get(token);
  const now = Date.now();
  if (cached && cached.cachedUntilMs > now && cached.expiresAtMs > now) {
    return cached.user;
  }

  const pool = await ensureDb();
  const res = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.address, u.role, u.verified, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.id = $1`,
    [token]
  );

  const row = res.rows[0];
  if (!row) {
    cache.delete(token);
    return null;
  }

  const expiresAtMs = new Date(row.expires_at).getTime();
  if (expiresAtMs < now) {
    await deleteSession(token);
    return null;
  }

  const user: SessionUser = {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    role: row.role,
    verified: Boolean(row.verified),
  };

  cache.set(token, {
    user,
    expiresAtMs,
    cachedUntilMs: now + SESSION_CACHE_TTL_MS,
  });

  return user;
}

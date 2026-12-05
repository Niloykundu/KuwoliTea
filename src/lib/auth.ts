import crypto from "node:crypto";
import { cookies } from "next/headers";
import { ensureDb } from "./db";

export const SESSION_COOKIE = "kuwoli_session";
export const CART_COOKIE = "kuwoli_cart_token";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: "customer" | "admin";
  verified: boolean;
}

export async function createSession(userId: number): Promise<string> {
  const pool = await ensureDb();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString();
  await pool.query(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)",
    [token, userId, expiresAt]
  );
  return token;
}

export async function deleteSession(token: string) {
  const pool = await ensureDb();
  await pool.query("DELETE FROM sessions WHERE id = $1", [token]);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const pool = await ensureDb();
  const res = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.address, u.role, u.verified, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.id = $1`,
    [token]
  );

  const row = res.rows[0];
  if (!row) return null;

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await deleteSession(token);
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    role: row.role,
    verified: Boolean(row.verified),
  };
}

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ensureDb } from "@/lib/db";
import { createSession, getSessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`register:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many registration attempts. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { name, email, password, phone, address } = await req.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
  }
  if (String(password).length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters long" },
      { status: 400 }
    );
  }

  const pool = await ensureDb();
  const existing = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
    [normalizedEmail]
  );
  if (existing.rows[0]) {
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  const hash = await bcrypt.hash(String(password), 10);
  const inserted = await pool.query(
    `INSERT INTO users (name, email, password_hash, phone, address, role, verified)
     VALUES ($1, $2, $3, $4, $5, 'customer', TRUE)
     RETURNING id, name, email, phone, address, role, verified`,
    [
      String(name).trim().slice(0, 120),
      normalizedEmail,
      hash,
      String(phone || "").trim().slice(0, 30),
      String(address || "").trim().slice(0, 500),
    ]
  );

  const user = inserted.rows[0];
  const token = await createSession(user.id, user);

  const res = NextResponse.json({ user }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, token, getSessionCookieOptions(req));

  return res;
}

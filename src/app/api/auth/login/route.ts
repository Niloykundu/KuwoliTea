import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ensureDb } from "@/lib/db";
import { createSession, getSessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const ip = getClientIp(req);
  const limit = checkRateLimit(`login:${ip}:${normalizedEmail}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const pool = await ensureDb();
  const resUser = await pool.query(
    "SELECT * FROM users WHERE LOWER(email) = LOWER($1)",
    [normalizedEmail]
  );
  const user = resUser.rows[0];

  const validPassword = user ? await bcrypt.compare(String(password), user.password_hash) : false;
  if (!user || !validPassword) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const sessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: user.role,
    verified: Boolean(user.verified),
  };

  const token = await createSession(user.id, sessionUser);
  const res = NextResponse.json({ user: sessionUser });

  res.cookies.set(SESSION_COOKIE, token, getSessionCookieOptions(req));

  return res;
}

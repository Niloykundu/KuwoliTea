import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ensureDb } from "@/lib/db";
import { createSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { name, email, password, phone, address } = await req.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
  }

  const pool = await ensureDb();
  const existing = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
    [String(email).trim()]
  );
  if (existing.rows[0]) {
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  const hash = bcrypt.hashSync(String(password), 10);
  const inserted = await pool.query(
    `INSERT INTO users (name, email, password_hash, phone, address, role, verified)
     VALUES ($1, $2, $3, $4, $5, 'customer', TRUE)
     RETURNING id, name, email, phone, address, role, verified`,
    [
      String(name).trim(),
      String(email).trim().toLowerCase(),
      hash,
      String(phone || "").trim(),
      String(address || "").trim(),
    ]
  );

  const user = inserted.rows[0];
  const token = await createSession(user.id);

  const res = NextResponse.json({ user }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });

  return res;
}

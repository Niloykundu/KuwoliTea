import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search")?.trim();
  const role = searchParams.get("role");

  const pool = await ensureDb();
  const conditions: string[] = [];
  const params: string[] = [];

  if (role && role !== "ALL") {
    params.push(role.toLowerCase());
    conditions.push(`LOWER(u.role) = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(
      `(LOWER(u.name) LIKE LOWER($${idx}) OR LOWER(u.email) LIKE LOWER($${idx}) OR LOWER(u.phone) LIKE LOWER($${idx}))`
    );
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const res = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.address, u.role, u.verified, u.google_id, u.created_at,
            COUNT(o.id) FILTER (WHERE o.status <> 'CANCELLED')::int AS order_count,
            COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'CANCELLED'), 0)::float AS total_spent
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id
     ${where}
     GROUP BY u.id
     ORDER BY u.created_at DESC, u.id DESC`,
    params
  );

  return NextResponse.json({ users: res.rows });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { id, role, verified } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "User id is required" }, { status: 400 });
  }

  const pool = await ensureDb();
  const existing = await pool.query("SELECT * FROM users WHERE id = $1", [Number(id)]);
  if (!existing.rows[0]) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const nextRole = role === "admin" ? "admin" : role === "customer" ? "customer" : existing.rows[0].role;
  const nextVerified = verified !== undefined ? Boolean(verified) : existing.rows[0].verified;

  const updated = await pool.query(
    `UPDATE users SET role = $1, verified = $2 WHERE id = $3
     RETURNING id, name, email, phone, address, role, verified, google_id, created_at`,
    [nextRole, nextVerified, Number(id)]
  );

  return NextResponse.json({ user: updated.rows[0] });
}

export async function POST(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { name, email, password, phone, address, role } = await req.json();
  if (!name || !email || !password) {
    return NextResponse.json(
      { error: "Name, email, and password are required" },
      { status: 400 }
    );
  }

  const pool = await ensureDb();
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
    [normalizedEmail]
  );
  if (existing.rows[0]) {
    return NextResponse.json(
      { error: "A user with this email already exists" },
      { status: 409 }
    );
  }

  const hash = await bcrypt.hash(String(password), 10);
  const nextRole = role === "admin" ? "admin" : "customer";
  let firebaseUid: string | null = null;

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (apiKey) {
    try {
      const fbRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: normalizedEmail,
            password: String(password),
            displayName: String(name).trim(),
            returnSecureToken: true,
          }),
        }
      );
      const fbData = await fbRes.json();
      if (fbRes.ok && fbData.localId) {
        firebaseUid = String(fbData.localId);
      }
    } catch {
      // Proceed with Postgres creation even if Firebase sync is skipped
    }
  }

  const inserted = await pool.query(
    `INSERT INTO users (name, email, password_hash, phone, address, role, verified, google_id)
     VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7)
     RETURNING id, name, email, phone, address, role, verified, google_id, created_at`,
    [
      String(name).trim(),
      normalizedEmail,
      hash,
      String(phone || "").trim(),
      String(address || "").trim(),
      nextRole,
      firebaseUid,
    ]
  );

  return NextResponse.json({ user: inserted.rows[0] }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "User id is required" }, { status: 400 });
  }

  if (id === admin.id) {
    return NextResponse.json(
      { error: "You cannot delete your own active admin account" },
      { status: 400 }
    );
  }

  const pool = await ensureDb();
  await pool.query("DELETE FROM users WHERE id = $1", [id]);
  return NextResponse.json({ ok: true });
}

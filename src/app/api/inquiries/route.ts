import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const pool = await ensureDb();
  const res = await pool.query(
    "SELECT * FROM inquiries ORDER BY created_at DESC, id DESC LIMIT 50"
  );
  return NextResponse.json({ inquiries: res.rows });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`inquiries:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many inquiries submitted. Please wait ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { name, email, topic, estimated_quantity, message, source } = await req.json();

  if (!name || !email || !message) {
    return NextResponse.json(
      { error: "Name, email, and message are required" },
      { status: 400 }
    );
  }

  const cleanEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
  }

  const pool = await ensureDb();
  const res = await pool.query(
    `INSERT INTO inquiries (name, email, topic, estimated_quantity, message, source)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      String(name).trim().slice(0, 120),
      cleanEmail.slice(0, 160),
      String(topic || "Packet Tea Order").trim().slice(0, 120),
      String(estimated_quantity || "").trim().slice(0, 120),
      String(message).trim().slice(0, 3000),
      String(source || "contact").trim().slice(0, 40),
    ]
  );

  return NextResponse.json({ inquiry: res.rows[0] }, { status: 201 });
}

import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";

export async function GET() {
  const pool = await ensureDb();
  const res = await pool.query(
    "SELECT * FROM inquiries ORDER BY created_at DESC, id DESC LIMIT 50"
  );
  return NextResponse.json({ inquiries: res.rows });
}

export async function POST(req: NextRequest) {
  const { name, email, topic, estimated_quantity, message, source } = await req.json();

  if (!name || !email || !message) {
    return NextResponse.json(
      { error: "Name, email, and message are required" },
      { status: 400 }
    );
  }

  const pool = await ensureDb();
  const res = await pool.query(
    `INSERT INTO inquiries (name, email, topic, estimated_quantity, message, source)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      String(name).trim(),
      String(email).trim(),
      String(topic || "Packet Tea Order").trim(),
      String(estimated_quantity || "").trim(),
      String(message).trim(),
      String(source || "contact").trim(),
    ]
  );

  return NextResponse.json({ inquiry: res.rows[0] }, { status: 201 });
}

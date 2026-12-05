import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { DEFAULT_SITE_CONTENT } from "@/lib/default-content";

export async function GET() {
  const pool = await ensureDb();
  const res = await pool.query("SELECT key, value FROM site_content");
  const content: Record<string, unknown> = { ...DEFAULT_SITE_CONTENT };
  for (const row of res.rows) {
    content[row.key] = row.value;
  }
  return NextResponse.json({ content });
}

export async function PUT(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { key, value } = await req.json();
  if (!key || !value || typeof value !== "object") {
    return NextResponse.json({ error: "key and value object are required" }, { status: 400 });
  }

  const pool = await ensureDb();
  await pool.query(
    `INSERT INTO site_content (key, value, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key)
     DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [String(key), JSON.stringify(value)]
  );

  return NextResponse.json({ ok: true, key, value });
}

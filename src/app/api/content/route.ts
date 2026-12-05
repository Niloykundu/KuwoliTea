import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getSiteContent, invalidateDataCache } from "@/lib/data-cache";

export async function GET() {
  const content = await getSiteContent();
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

  invalidateDataCache("content");
  return NextResponse.json({ ok: true, key, value });
}

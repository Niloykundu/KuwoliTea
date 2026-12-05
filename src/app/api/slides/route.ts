import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const pool = await ensureDb();
  const res = await pool.query("SELECT * FROM hero_slides ORDER BY sort_order ASC, id ASC");
  return NextResponse.json({ slides: res.rows });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const {
    id,
    slide_tag,
    origin_tag,
    title,
    description,
    sku,
    batch_label,
    image_url,
    tab_label,
  } = body;

  if (!id) {
    return NextResponse.json({ error: "Slide id is required" }, { status: 400 });
  }

  const pool = await ensureDb();
  const res = await pool.query(
    `UPDATE hero_slides
     SET slide_tag = $1,
         origin_tag = $2,
         title = $3,
         description = $4,
         sku = $5,
         batch_label = $6,
         image_url = $7,
         tab_label = $8
     WHERE id = $9
     RETURNING *`,
    [
      slide_tag,
      origin_tag,
      title,
      description,
      sku,
      batch_label,
      image_url,
      tab_label,
      Number(id),
    ]
  );

  if (!res.rows[0]) {
    return NextResponse.json({ error: "Slide not found" }, { status: 404 });
  }

  return NextResponse.json({ slide: res.rows[0] });
}

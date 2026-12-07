import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getHeroSlides, invalidateDataCache } from "@/lib/data-cache";

export async function GET() {
  const slides = await getHeroSlides();
  return NextResponse.json({ slides });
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

  invalidateDataCache("slides");
  return NextResponse.json({ slide: res.rows[0] });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const pool = await ensureDb();
  const maxRes = await pool.query("SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM hero_slides");
  const nextOrder = Number(maxRes.rows[0]?.max_order || 0) + 1;

  const res = await pool.query(
    `INSERT INTO hero_slides (sort_order, slide_tag, origin_tag, title, description, sku, batch_label, image_url, tab_label)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     RETURNING *`,
    [
      nextOrder,
      String(body.slide_tag || `SLIDE 0${nextOrder} · FEATURED`).trim(),
      String(body.origin_tag || "UPPER ASSAM").trim(),
      String(body.title || "New Kuwoli Tea Slide").trim(),
      String(body.description || "Single-origin Upper Assam tea packed fresh at Jagritee Production.").trim(),
      String(body.sku || "KW-TEA-250").trim(),
      String(body.batch_label || "250g · 100% Assam").trim(),
      String(body.image_url || "/api/uploads/packets/kuwoli-tea-packet.jpg").trim(),
      String(body.tab_label || `Slide ${nextOrder}`).trim(),
    ]
  );

  invalidateDataCache("slides");
  return NextResponse.json({ slide: res.rows[0] }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "Slide id is required" }, { status: 400 });
  }

  const pool = await ensureDb();
  await pool.query("DELETE FROM hero_slides WHERE id = $1", [id]);
  invalidateDataCache("slides");
  return NextResponse.json({ ok: true });
}

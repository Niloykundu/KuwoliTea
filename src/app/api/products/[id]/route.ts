import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const pool = await ensureDb();
  const res = await pool.query(
    "SELECT * FROM products WHERE id = $1 OR slug = $2",
    [Number(id) || -1, id]
  );

  if (!res.rows[0]) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json({ product: res.rows[0] });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const pool = await ensureDb();

  const existingRes = await pool.query("SELECT * FROM products WHERE id = $1", [Number(id)]);
  const existing = existingRes.rows[0];
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const nextPrice =
    body.priceDelta !== undefined
      ? Number(existing.price) + Number(body.priceDelta)
      : body.price !== undefined
      ? Number(body.price)
      : Number(existing.price);

  const nextStock =
    body.stockDelta !== undefined
      ? Math.max(0, Number(existing.stock) + Number(body.stockDelta))
      : body.stock !== undefined
      ? Math.max(0, Number(body.stock))
      : Number(existing.stock);

  const updated = await pool.query(
    `UPDATE products
     SET name = $1,
         sku = $2,
         subtitle = $3,
         category = $4,
         badge = $5,
         origin = $6,
         weight = $7,
         price = $8,
         stock = $9,
         low_stock_threshold = $10,
         lot_code = $11,
         tasting_notes = $12,
         water_temp = $13,
         steep_time = $14,
         brew_profile = $15,
         image_url = $16,
         status = $17
     WHERE id = $18
     RETURNING *`,
    [
      body.name ?? existing.name,
      body.sku ?? existing.sku,
      body.subtitle ?? existing.subtitle,
      body.category ?? existing.category,
      body.badge ?? existing.badge,
      body.origin ?? existing.origin,
      body.weight ?? existing.weight,
      nextPrice,
      nextStock,
      body.low_stock_threshold !== undefined
        ? Number(body.low_stock_threshold)
        : Number(existing.low_stock_threshold),
      body.lot_code ?? existing.lot_code,
      body.tasting_notes ?? existing.tasting_notes,
      body.water_temp ?? existing.water_temp,
      body.steep_time ?? existing.steep_time,
      body.brew_profile ?? existing.brew_profile,
      body.image_url ?? existing.image_url,
      body.status ?? existing.status,
      Number(id),
    ]
  );

  return NextResponse.json({ product: updated.rows[0] });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }
  const { id } = await context.params;
  const pool = await ensureDb();
  await pool.query("DELETE FROM products WHERE id = $1", [Number(id)]);
  return NextResponse.json({ ok: true });
}

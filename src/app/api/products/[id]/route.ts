import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { invalidateDataCache } from "@/lib/data-cache";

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

  const nextImages: string[] = Array.isArray(body.images)
    ? body.images.map((u: unknown) => String(u).trim()).filter(Boolean)
    : Array.isArray(existing.images)
    ? existing.images
    : [];
  const nextPrimaryImage =
    nextImages[0] ?? body.image_url ?? existing.image_url;
  const finalImages =
    nextImages.length > 0 ? nextImages : [nextPrimaryImage].filter(Boolean);

  const nextQuantityOptions = Array.isArray(body.quantity_options)
    ? body.quantity_options
        .map((o: { label?: string; price?: number; pack_count?: number; badge?: string; image_url?: string; images?: string[] }) => {
          const optImgs = Array.isArray(o?.images)
            ? Array.from(new Set(o.images.map((u) => String(u || "").trim()).filter(Boolean)))
            : o?.image_url
            ? [String(o.image_url).trim()]
            : [];
          const primaryOptImg = optImgs[0] || (o?.image_url ? String(o.image_url).trim() : "");
          return {
            label: String(o?.label || "").trim(),
            price: Number(o?.price),
            ...(o?.pack_count ? { pack_count: Math.max(1, Number(o.pack_count) || 1) } : {}),
            ...(o?.badge ? { badge: String(o.badge).trim() } : {}),
            ...(primaryOptImg ? { image_url: primaryOptImg } : {}),
            ...(optImgs.length > 0 ? { images: optImgs } : {}),
          };
        })
        .filter((o: { label: string; price: number }) => o.label && Number.isFinite(o.price) && o.price >= 0)
    : Array.isArray(existing.quantity_options)
    ? existing.quantity_options
    : [];

  const nextIsCombo =
    body.is_combo !== undefined ? Boolean(body.is_combo) : Boolean(existing.is_combo);

  const nextComboItems = Array.isArray(body.combo_items)
    ? body.combo_items
        .map((c: { name?: string; weight?: string; qty?: number }) => ({
          name: String(c?.name || "").trim(),
          weight: String(c?.weight || "").trim(),
          qty: Math.max(1, Number(c?.qty) || 1),
        }))
        .filter((c: { name: string }) => c.name)
    : Array.isArray(existing.combo_items)
    ? existing.combo_items
    : [];

  const nextDiscountPercent =
    body.discount_percent !== undefined
      ? Math.min(90, Math.max(0, Math.round(Number(body.discount_percent) || 0)))
      : Number(existing.discount_percent || 0);

  const nextIsSeasonal =
    body.is_seasonal !== undefined
      ? Boolean(body.is_seasonal)
      : Boolean(existing.is_seasonal);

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
         description = $13,
         water_temp = $14,
         steep_time = $15,
         brew_profile = $16,
         image_url = $17,
         images = $18::jsonb,
         quantity_options = $19::jsonb,
         is_combo = $20,
         combo_items = $21::jsonb,
         discount_percent = $22,
         is_seasonal = $23,
         status = $24
     WHERE id = $25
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
      body.description ?? existing.description ?? existing.tasting_notes,
      body.water_temp ?? existing.water_temp,
      body.steep_time ?? existing.steep_time,
      body.brew_profile ?? existing.brew_profile,
      nextPrimaryImage,
      JSON.stringify(finalImages),
      JSON.stringify(nextQuantityOptions),
      nextIsCombo,
      JSON.stringify(nextComboItems),
      nextDiscountPercent,
      nextIsSeasonal,
      body.status ?? existing.status,
      Number(id),
    ]
  );

  invalidateDataCache("products");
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
  invalidateDataCache("products");
  return NextResponse.json({ ok: true });
}

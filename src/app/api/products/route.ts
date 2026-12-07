import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getPublishedProducts, invalidateDataCache } from "@/lib/data-cache";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search")?.trim();
  const status = searchParams.get("status");
  const sort = searchParams.get("sort") || "featured";
  const includeDrafts = searchParams.get("includeDrafts") === "true";

  if (!includeDrafts && !status) {
    let rows = await getPublishedProducts();
    if (category && category !== "ALL BLENDS" && category !== "All Blends") {
      const catLower = category.toLowerCase();
      rows = rows.filter((p) => p.category.toLowerCase() === catLower);
    }
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.tasting_notes.toLowerCase().includes(q)
      );
    }
    if (sort === "price-asc") {
      rows = [...rows].sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      rows = [...rows].sort((a, b) => b.price - a.price);
    } else if (sort === "newest") {
      rows = [...rows].sort((a, b) => b.id - a.id);
    }
    return NextResponse.json({ products: rows });
  }

  const pool = await ensureDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (status && status !== "ALL") {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  if (category && category !== "ALL BLENDS" && category !== "All Blends") {
    params.push(category);
    conditions.push(`LOWER(category) = LOWER($${params.length})`);
  }

  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(
      `(LOWER(name) LIKE LOWER($${idx}) OR LOWER(sku) LIKE LOWER($${idx}) OR LOWER(tasting_notes) LIKE LOWER($${idx}))`
    );
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  let orderBy = "ORDER BY featured_order ASC, id ASC";
  if (sort === "price-asc") orderBy = "ORDER BY price ASC";
  if (sort === "price-desc") orderBy = "ORDER BY price DESC";
  if (sort === "newest") orderBy = "ORDER BY created_at DESC, id DESC";

  const res = await pool.query(`SELECT * FROM products ${where} ${orderBy}`, params);
  return NextResponse.json({ products: res.rows });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const {
    name,
    sku,
    category,
    origin,
    weight,
    price,
    stock,
    low_stock_threshold,
    tasting_notes,
    description,
    water_temp,
    steep_time,
    image_url,
    images,
    quantity_options,
    is_combo,
    combo_items,
    discount_percent,
    is_seasonal,
    status,
    lot_code,
    badge,
  } = body;

  if (!name || !sku || !category || !weight || price === undefined) {
    return NextResponse.json({ error: "Missing required blend fields" }, { status: 400 });
  }

  const normalizedImages: string[] = Array.isArray(images)
    ? images.map((u: unknown) => String(u).trim()).filter(Boolean)
    : [];
  const primaryImage =
    normalizedImages[0] || image_url || "/api/uploads/packets/kuwoli-classic.jpg";
  if (normalizedImages.length === 0) {
    normalizedImages.push(primaryImage);
  }

  const normalizedOptions = Array.isArray(quantity_options)
    ? quantity_options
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
        .filter((o) => o.label && Number.isFinite(o.price) && o.price >= 0)
    : [];

  const normalizedComboItems = Array.isArray(combo_items)
    ? combo_items
        .map((c: { name?: string; weight?: string; qty?: number }) => ({
          name: String(c?.name || "").trim(),
          weight: String(c?.weight || "").trim(),
          qty: Math.max(1, Number(c?.qty) || 1),
        }))
        .filter((c) => c.name)
    : [];

  const pool = await ensureDb();
  const slug = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  try {
    const res = await pool.query(
      `INSERT INTO products (
        slug, sku, name, subtitle, category, badge, origin, weight, price,
        stock, low_stock_threshold, lot_code, tasting_notes, description, water_temp, steep_time,
        brew_profile, image_url, images, quantity_options, is_combo, combo_items, discount_percent, is_seasonal, status, featured_order
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb,$20::jsonb,$21,$22::jsonb,$23,$24,$25,50)
      RETURNING *`,
      [
        `${slug}-${Date.now().toString().slice(-4)}`,
        String(sku).toUpperCase().trim(),
        String(name).trim(),
        String(category).trim(),
        String(category).trim(),
        badge || (is_combo ? "COMBO PACK" : String(category).toUpperCase()),
        origin || "Upper Assam · Dibrugarh",
        String(weight).trim(),
        Number(price),
        Number(stock ?? 100),
        Number(low_stock_threshold ?? 35),
        lot_code || "#AS-26",
        tasting_notes || "Single-origin Upper Assam leaf packed fresh within 48 hours.",
        description || tasting_notes || "Single-origin Upper Assam leaf packed fresh within 48 hours.",
        water_temp || "95°C / 203°F",
        steep_time || "3–4 minutes",
        `${steep_time || "3–4 Min"} Steep`,
        primaryImage,
        JSON.stringify(normalizedImages),
        JSON.stringify(normalizedOptions),
        Boolean(is_combo),
        JSON.stringify(normalizedComboItems),
        Math.min(90, Math.max(0, Math.round(Number(discount_percent) || 0))),
        Boolean(is_seasonal),
        status === "DRAFT" ? "DRAFT" : "PUBLISHED",
      ]
    );

    invalidateDataCache("products");
    return NextResponse.json({ product: res.rows[0] }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create blend" },
      { status: 400 }
    );
  }
}

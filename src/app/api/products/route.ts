import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search")?.trim();
  const status = searchParams.get("status");
  const sort = searchParams.get("sort") || "featured";
  const includeDrafts = searchParams.get("includeDrafts") === "true";

  const pool = await ensureDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (!includeDrafts && !status) {
    conditions.push("status = 'PUBLISHED'");
  } else if (status && status !== "ALL") {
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
    water_temp,
    steep_time,
    image_url,
    status,
    lot_code,
    badge,
  } = body;

  if (!name || !sku || !category || !weight || price === undefined) {
    return NextResponse.json({ error: "Missing required blend fields" }, { status: 400 });
  }

  const pool = await ensureDb();
  const slug = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  try {
    const res = await pool.query(
      `INSERT INTO products (
        slug, sku, name, subtitle, category, badge, origin, weight, price,
        stock, low_stock_threshold, lot_code, tasting_notes, water_temp, steep_time,
        brew_profile, image_url, status, featured_order
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,50)
      RETURNING *`,
      [
        `${slug}-${Date.now().toString().slice(-4)}`,
        String(sku).toUpperCase().trim(),
        String(name).trim(),
        String(category).trim(),
        String(category).trim(),
        badge || String(category).toUpperCase(),
        origin || "Upper Assam · Dibrugarh",
        String(weight).trim(),
        Number(price),
        Number(stock ?? 100),
        Number(low_stock_threshold ?? 35),
        lot_code || "#AS-26",
        tasting_notes || "Single-origin Upper Assam leaf packed fresh within 48 hours.",
        water_temp || "95°C / 203°F",
        steep_time || "3–4 minutes",
        `${steep_time || "3–4 Min"} Steep`,
        image_url || "/api/uploads/packets/kuwoli-classic.jpg",
        status === "DRAFT" ? "DRAFT" : "PUBLISHED",
      ]
    );

    return NextResponse.json({ product: res.rows[0] }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create blend" },
      { status: 400 }
    );
  }
}

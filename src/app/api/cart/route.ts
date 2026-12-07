import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { CART_COOKIE } from "@/lib/auth";

declare global {
  var __kuwoliCartCache: Map<string, { items: unknown[]; cachedUntilMs: number }> | undefined;
}

const CART_CACHE_TTL_MS = 30 * 1000;

function getCartCache() {
  if (!globalThis.__kuwoliCartCache) {
    globalThis.__kuwoliCartCache = new Map();
  }
  return globalThis.__kuwoliCartCache;
}

async function fetchCartItems(cartToken: string, bypassCache = false) {
  const cache = getCartCache();
  const now = Date.now();
  if (!bypassCache) {
    const cached = cache.get(cartToken);
    if (cached && cached.cachedUntilMs > now) {
      return cached.items;
    }
  }
  const pool = await ensureDb();
  const res = await pool.query(
    `SELECT c.product_id, c.quantity, c.selected_weight,
            COALESCE(NULLIF(c.selected_weight, ''), p.weight) AS weight,
            COALESCE(c.unit_price, p.price) AS price,
            p.name, p.sku, p.category, p.image_url
     FROM cart_items c
     JOIN products p ON p.id = c.product_id
     WHERE c.cart_token = $1
     ORDER BY c.created_at ASC, c.id ASC`,
    [cartToken]
  );
  cache.set(cartToken, { items: res.rows, cachedUntilMs: now + CART_CACHE_TTL_MS });
  return res.rows;
}

export async function GET(req: NextRequest) {
  const existingToken = req.cookies.get(CART_COOKIE)?.value;
  if (!existingToken) {
    const newToken = crypto.randomBytes(24).toString("hex");
    getCartCache().set(newToken, { items: [], cachedUntilMs: Date.now() + CART_CACHE_TTL_MS });
    const res = NextResponse.json({ items: [] });
    res.cookies.set(CART_COOKIE, newToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  const items = await fetchCartItems(existingToken);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const { product_id, quantity, selected_weight, unit_price } = await req.json();
  if (!product_id) {
    return NextResponse.json({ error: "product_id is required" }, { status: 400 });
  }

  const pool = await ensureDb();
  let token = req.cookies.get(CART_COOKIE)?.value;
  const isNew = !token;
  if (!token) {
    token = crypto.randomBytes(24).toString("hex");
  }

  const qty = Math.max(1, Number(quantity) || 1);
  const weightKey = typeof selected_weight === "string" ? selected_weight.trim() : "";
  const resolvedPrice =
    unit_price !== undefined && Number.isFinite(Number(unit_price))
      ? Number(unit_price)
      : null;

  await pool.query(
    `INSERT INTO cart_items (cart_token, product_id, selected_weight, unit_price, quantity)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (cart_token, product_id, selected_weight)
     DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity,
                   unit_price = COALESCE(EXCLUDED.unit_price, cart_items.unit_price)`,
    [token, Number(product_id), weightKey, resolvedPrice, qty]
  );

  const items = await fetchCartItems(token, true);
  const res = NextResponse.json({ items });
  if (isNew) {
    res.cookies.set(CART_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}

export async function PATCH(req: NextRequest) {
  const token = req.cookies.get(CART_COOKIE)?.value;
  if (!token) return NextResponse.json({ items: [] });

  const { product_id, quantity, selected_weight } = await req.json();
  const pool = await ensureDb();
  const qty = Number(quantity);
  const weightKey = typeof selected_weight === "string" ? selected_weight.trim() : null;

  if (qty <= 0) {
    if (weightKey !== null) {
      await pool.query(
        "DELETE FROM cart_items WHERE cart_token = $1 AND product_id = $2 AND selected_weight = $3",
        [token, Number(product_id), weightKey]
      );
    } else {
      await pool.query(
        "DELETE FROM cart_items WHERE cart_token = $1 AND product_id = $2",
        [token, Number(product_id)]
      );
    }
  } else {
    if (weightKey !== null) {
      await pool.query(
        "UPDATE cart_items SET quantity = $1 WHERE cart_token = $2 AND product_id = $3 AND selected_weight = $4",
        [qty, token, Number(product_id), weightKey]
      );
    } else {
      await pool.query(
        "UPDATE cart_items SET quantity = $1 WHERE cart_token = $2 AND product_id = $3",
        [qty, token, Number(product_id)]
      );
    }
  }

  const items = await fetchCartItems(token, true);
  return NextResponse.json({ items });
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(CART_COOKIE)?.value;
  if (!token) return NextResponse.json({ items: [] });

  const { searchParams } = new URL(req.url);
  const productId = searchParams.get("productId");
  const selectedWeight = searchParams.get("selectedWeight");
  const pool = await ensureDb();

  if (productId && selectedWeight !== null) {
    await pool.query(
      "DELETE FROM cart_items WHERE cart_token = $1 AND product_id = $2 AND selected_weight = $3",
      [token, Number(productId), selectedWeight]
    );
  } else if (productId) {
    await pool.query(
      "DELETE FROM cart_items WHERE cart_token = $1 AND product_id = $2",
      [token, Number(productId)]
    );
  } else {
    await pool.query("DELETE FROM cart_items WHERE cart_token = $1", [token]);
  }

  const items = await fetchCartItems(token, true);
  return NextResponse.json({ items });
}

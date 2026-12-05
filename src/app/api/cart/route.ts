import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { CART_COOKIE } from "@/lib/auth";

async function fetchCartItems(cartToken: string) {
  const pool = await ensureDb();
  const res = await pool.query(
    `SELECT c.product_id, c.quantity, p.name, p.sku, p.weight, p.category, p.price, p.image_url
     FROM cart_items c
     JOIN products p ON p.id = c.product_id
     WHERE c.cart_token = $1
     ORDER BY c.created_at ASC, c.id ASC`,
    [cartToken]
  );
  return res.rows;
}

export async function GET(req: NextRequest) {
  const existingToken = req.cookies.get(CART_COOKIE)?.value;
  if (!existingToken) {
    const newToken = crypto.randomBytes(24).toString("hex");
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
  const { product_id, quantity } = await req.json();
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
  await pool.query(
    `INSERT INTO cart_items (cart_token, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (cart_token, product_id)
     DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
    [token, Number(product_id), qty]
  );

  const items = await fetchCartItems(token);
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

  const { product_id, quantity } = await req.json();
  const pool = await ensureDb();
  const qty = Number(quantity);

  if (qty <= 0) {
    await pool.query(
      "DELETE FROM cart_items WHERE cart_token = $1 AND product_id = $2",
      [token, Number(product_id)]
    );
  } else {
    await pool.query(
      "UPDATE cart_items SET quantity = $1 WHERE cart_token = $2 AND product_id = $3",
      [qty, token, Number(product_id)]
    );
  }

  const items = await fetchCartItems(token);
  return NextResponse.json({ items });
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(CART_COOKIE)?.value;
  if (!token) return NextResponse.json({ items: [] });

  const { searchParams } = new URL(req.url);
  const productId = searchParams.get("productId");
  const pool = await ensureDb();

  if (productId) {
    await pool.query(
      "DELETE FROM cart_items WHERE cart_token = $1 AND product_id = $2",
      [token, Number(productId)]
    );
  } else {
    await pool.query("DELETE FROM cart_items WHERE cart_token = $1", [token]);
  }

  const items = await fetchCartItems(token);
  return NextResponse.json({ items });
}

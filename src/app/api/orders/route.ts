import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { CART_COOKIE, getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const search = searchParams.get("search")?.trim();
  const pool = await ensureDb();

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (user.role !== "admin") {
    params.push(user.id);
    conditions.push(`user_id = $${params.length}`);
  }

  if (status && status !== "ALL") {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(
      `(LOWER(order_number) LIKE LOWER($${idx}) OR LOWER(customer_name) LIKE LOWER($${idx}) OR LOWER(customer_email) LIKE LOWER($${idx}))`
    );
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const ordersRes = await pool.query(
    `SELECT * FROM orders ${where} ORDER BY created_at DESC, id DESC`,
    params
  );

  const enriched = await Promise.all(
    ordersRes.rows.map(async (o) => {
      const itemsRes = await pool.query("SELECT * FROM order_items WHERE order_id = $1", [o.id]);
      return { ...o, items: itemsRes.rows };
    })
  );

  return NextResponse.json({ orders: enriched });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  const body = await req.json();
  const {
    customer_name,
    customer_email,
    delivery_address,
    promo_code,
    gift_card,
    items,
  } = body as {
    customer_name?: string;
    customer_email?: string;
    delivery_address?: string;
    promo_code?: string;
    gift_card?: boolean;
    items?: Array<{ product_id: number; quantity: number }>;
  };

  if (!items || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Your tea basket is empty" }, { status: 400 });
  }

  const name = (customer_name || user?.name || "").trim();
  const email = (customer_email || user?.email || "").trim();
  const address = (delivery_address || user?.address || "").trim();

  if (!name || !email || !address) {
    return NextResponse.json(
      { error: "Please provide customer name, email, and delivery address" },
      { status: 400 }
    );
  }

  const pool = await ensureDb();
  let subtotal = 0;
  const resolvedItems: Array<{
    product_id: number;
    product_name: string;
    sku: string;
    weight: string;
    lot_code: string;
    quantity: number;
    unit_price: number;
    image_url: string;
  }> = [];

  for (const reqItem of items) {
    const qty = Math.max(1, Number(reqItem.quantity) || 1);
    const prodRes = await pool.query("SELECT * FROM products WHERE id = $1", [
      Number(reqItem.product_id),
    ]);
    const product = prodRes.rows[0];

    if (!product) {
      return NextResponse.json(
        { error: `Product ${reqItem.product_id} not found` },
        { status: 404 }
      );
    }
    if (product.stock < qty) {
      return NextResponse.json(
        { error: `Insufficient stock for ${product.name}` },
        { status: 400 }
      );
    }

    subtotal += Number(product.price) * qty;
    resolvedItems.push({
      product_id: product.id,
      product_name: product.name,
      sku: product.sku,
      weight: product.weight,
      lot_code: product.lot_code,
      quantity: qty,
      unit_price: Number(product.price),
      image_url: product.image_url,
    });
  }

  const normalizedPromo = (promo_code || "").trim().toUpperCase();
  const discount = normalizedPromo === "KUWOLI10" ? Number((subtotal * 0.1).toFixed(2)) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shipping = discountedSubtotal >= 40 ? 0 : 4.5;
  const total = Number((discountedSubtotal + shipping).toFixed(2));

  const maxRes = await pool.query("SELECT COALESCE(MAX(id), 0)::int AS max_id FROM orders");
  const nextNum = 4093 + Number(maxRes.rows[0].max_id || 0);
  const orderNumber = `#KW-${nextNum}`;

  const orderRes = await pool.query(
    `INSERT INTO orders (
      order_number, user_id, customer_name, customer_email, delivery_address,
      promo_code, discount, shipping, subtotal, total, gift_card, status
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'PENDING')
    RETURNING *`,
    [
      orderNumber,
      user?.id ?? null,
      name,
      email,
      address,
      normalizedPromo,
      discount,
      shipping,
      subtotal,
      total,
      Boolean(gift_card),
    ]
  );

  const order = orderRes.rows[0];

  for (const item of resolvedItems) {
    await pool.query(
      `INSERT INTO order_items (
        order_id, product_id, product_name, sku, weight, lot_code, quantity, unit_price, image_url
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        order.id,
        item.product_id,
        item.product_name,
        item.sku,
        item.weight,
        item.lot_code,
        item.quantity,
        item.unit_price,
        item.image_url,
      ]
    );
    await pool.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [
      item.quantity,
      item.product_id,
    ]);
  }

  const cartToken = req.cookies.get(CART_COOKIE)?.value;
  if (cartToken) {
    await pool.query("DELETE FROM cart_items WHERE cart_token = $1", [cartToken]);
  }

  return NextResponse.json(
    { order: { ...order, items: resolvedItems } },
    { status: 201 }
  );
}

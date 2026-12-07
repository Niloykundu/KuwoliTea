import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, invalidateSessionCache } from "@/lib/auth";
import { ensureDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, orders: [] });
  }

  const lite = req.nextUrl.searchParams.get("lite") === "1";
  if (lite) {
    return NextResponse.json({ user });
  }

  const pool = await ensureDb();
  const ordersRes = await pool.query(
    "SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC, id DESC",
    [user.id]
  );

  const orders = ordersRes.rows;
  if (orders.length === 0) {
    return NextResponse.json({ user, orders: [] });
  }

  const orderIds = orders.map((o) => Number(o.id));
  const itemsRes = await pool.query(
    "SELECT * FROM order_items WHERE order_id = ANY($1::int[])",
    [orderIds]
  );
  const itemsByOrder = new Map<number, typeof itemsRes.rows>();
  for (const item of itemsRes.rows) {
    const oid = Number(item.order_id);
    const list = itemsByOrder.get(oid) || [];
    list.push(item);
    itemsByOrder.set(oid, list);
  }

  const enriched = orders.map((o) => ({
    ...o,
    items: itemsByOrder.get(Number(o.id)) || [],
  }));

  return NextResponse.json({ user, orders: enriched });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { address, phone, name } = await req.json();
  const pool = await ensureDb();
  await pool.query("UPDATE users SET address = $1, phone = $2, name = $3 WHERE id = $4", [
    address !== undefined ? String(address) : user.address,
    phone !== undefined ? String(phone) : user.phone,
    name !== undefined ? String(name) : user.name,
    user.id,
  ]);

  invalidateSessionCache(user.id);
  const updated = await getSessionUser();
  return NextResponse.json({ user: updated });
}

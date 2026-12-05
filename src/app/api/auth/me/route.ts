import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ensureDb } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, orders: [] });
  }

  const pool = await ensureDb();
  const ordersRes = await pool.query(
    "SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC, id DESC",
    [user.id]
  );

  const enriched = await Promise.all(
    ordersRes.rows.map(async (o) => {
      const itemsRes = await pool.query("SELECT * FROM order_items WHERE order_id = $1", [o.id]);
      return { ...o, items: itemsRes.rows };
    })
  );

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

  const updated = await getSessionUser();
  return NextResponse.json({ user: updated });
}

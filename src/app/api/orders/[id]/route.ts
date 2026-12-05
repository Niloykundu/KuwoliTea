import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const ALLOWED_STATUSES = ["PENDING", "PACKED", "DISPATCHED", "DELIVERED"];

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
  const status = String(body.status || "").toUpperCase();

  if (!ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid fulfillment status" }, { status: 400 });
  }

  const pool = await ensureDb();
  const updated = await pool.query(
    "UPDATE orders SET status = $1 WHERE id = $2 RETURNING *",
    [status, Number(id)]
  );
  if (!updated.rows[0]) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const items = await pool.query("SELECT * FROM order_items WHERE order_id = $1", [Number(id)]);
  return NextResponse.json({ order: { ...updated.rows[0], items: items.rows } });
}

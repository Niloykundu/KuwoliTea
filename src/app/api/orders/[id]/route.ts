import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { invalidateDataCache } from "@/lib/data-cache";

const ALLOWED_STATUSES = ["PENDING", "PACKED", "DISPATCHED", "DELIVERED", "CANCELLED"];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const orderId = Number(id);
  const body = await req.json();
  const status = String(body.status || "").toUpperCase();

  if (!ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid fulfillment status" }, { status: 400 });
  }

  const pool = await ensureDb();
  const existingRes = await pool.query("SELECT * FROM orders WHERE id = $1", [orderId]);
  const existing = existingRes.rows[0];
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const isAdmin = user.role === "admin";
  if (!isAdmin) {
    // Customers can only cancel their own PENDING orders
    const isOwner =
      (existing.user_id && Number(existing.user_id) === user.id) ||
      String(existing.customer_email || "").toLowerCase() === user.email.toLowerCase();
    if (!isOwner || status !== "CANCELLED" || existing.status !== "PENDING") {
      return NextResponse.json(
        { error: "Only pending orders can be cancelled by the customer" },
        { status: 403 }
      );
    }
  }

  const updated = await pool.query(
    "UPDATE orders SET status = $1 WHERE id = $2 RETURNING *",
    [status, orderId]
  );

  const itemsRes = await pool.query("SELECT * FROM order_items WHERE order_id = $1", [orderId]);

  // Restore product stock when transitioning into CANCELLED from an active status
  if (status === "CANCELLED" && existing.status !== "CANCELLED") {
    for (const item of itemsRes.rows) {
      if (item.product_id) {
        await pool.query("UPDATE products SET stock = stock + $1 WHERE id = $2", [
          Number(item.quantity) || 0,
          Number(item.product_id),
        ]);
      }
    }
    invalidateDataCache("products");
  }

  return NextResponse.json({ order: { ...updated.rows[0], items: itemsRes.rows } });
}

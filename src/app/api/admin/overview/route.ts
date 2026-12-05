import { NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const pool = await ensureDb();
  const prodRes = await pool.query(
    "SELECT * FROM products ORDER BY featured_order ASC, id ASC"
  );
  const products = prodRes.rows;

  const ordersRes = await pool.query(
    "SELECT * FROM orders ORDER BY created_at DESC, id DESC"
  );
  const orders = ordersRes.rows;

  const enrichedOrders = await Promise.all(
    orders.map(async (o) => {
      const itemsRes = await pool.query("SELECT * FROM order_items WHERE order_id = $1", [o.id]);
      return { ...o, items: itemsRes.rows };
    })
  );

  const totalRevenue = orders.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const packedCount = orders.filter((o) => o.status === "PACKED").length;
  const dispatchedCount = orders.filter(
    (o) => o.status === "DISPATCHED" || o.status === "DELIVERED"
  ).length;

  const totalSealed = products.reduce((acc, p) => acc + Number(p.stock || 0), 0);
  const lowStockSkus = products.filter(
    (p) => Number(p.stock) <= Number(p.low_stock_threshold)
  );
  const activeLots = new Set(products.map((p) => String(p.lot_code))).size;

  const weeklyDispatches = [
    { day: "Mon", packs: 38 },
    { day: "Tue", packs: 44 },
    { day: "Wed", packs: 52 },
    { day: "Thu", packs: 41 },
    { day: "Fri", packs: 63 },
    { day: "Sat", packs: 48 },
    { day: "Sun", packs: 26 },
  ];

  return NextResponse.json({
    kpis: {
      monthlyRevenue: 18420 + totalRevenue,
      packetsShipped: 1148,
      pendingDispatch: pendingCount,
      avgSealTime: "41 hrs",
      allOrdersCount: orders.length,
      packedCount,
      dispatchedCount,
      totalSealed,
      healthySkus: products.length - lowStockSkus.length,
      lowStockCount: lowStockSkus.length,
      activeLots,
    },
    weeklyDispatches,
    products,
    recentOrders: enrichedOrders,
  });
}

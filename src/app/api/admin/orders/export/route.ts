import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

function escapeXml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function xmlCell(value: unknown, type: "String" | "Number" = "String", style?: string) {
  const styleAttr = style ? ` ss:StyleID="${style}"` : "";
  return `<Cell${styleAttr}><Data ss:Type="${type}">${escapeXml(value)}</Data></Cell>`;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const period = (searchParams.get("period") || "monthly").toLowerCase();
  const fromParam = searchParams.get("from")?.trim();
  const toParam = searchParams.get("to")?.trim();
  const statusParam = (searchParams.get("status") || "ALL").toUpperCase();

  const now = new Date();
  let startDate: Date | null = null;
  let endDate: Date | null = null;

  if (period === "weekly") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === "monthly") {
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (period === "yearly") {
    startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
  } else if (period === "custom") {
    if (fromParam) {
      const parsedFrom = new Date(`${fromParam}T00:00:00.000Z`);
      if (!Number.isNaN(parsedFrom.getTime())) startDate = parsedFrom;
    }
    if (toParam) {
      const parsedTo = new Date(`${toParam}T23:59:59.999Z`);
      if (!Number.isNaN(parsedTo.getTime())) endDate = parsedTo;
    }
  }

  const conditions: string[] = [];
  const params: Array<string> = [];

  if (startDate) {
    params.push(startDate.toISOString());
    conditions.push(`created_at >= $${params.length}::timestamptz`);
  }
  if (endDate) {
    params.push(endDate.toISOString());
    conditions.push(`created_at <= $${params.length}::timestamptz`);
  }
  if (statusParam && statusParam !== "ALL") {
    params.push(statusParam);
    conditions.push(`UPPER(status) = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const pool = await ensureDb();
  const ordersRes = await pool.query(
    `SELECT * FROM orders ${whereClause} ORDER BY created_at DESC, id DESC`,
    params
  );
  const orders = ordersRes.rows;

  const itemsByOrder = new Map<
    number,
    Array<{ product_name: string; weight: string; lot_code: string; quantity: number; unit_price: number }>
  >();

  if (orders.length > 0) {
    const orderIds = orders.map((o) => Number(o.id));
    const itemsRes = await pool.query(
      "SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id ASC",
      [orderIds]
    );
    for (const item of itemsRes.rows) {
      const oid = Number(item.order_id);
      const list = itemsByOrder.get(oid) || [];
      list.push(item);
      itemsByOrder.set(oid, list);
    }
  }

  const headers = [
    "Order #",
    "Order Date",
    "Status",
    "Customer Name",
    "Customer Email",
    "Delivery Address",
    "Items & Weights",
    "Total Qty",
    "Promo Code",
    "Discount (INR)",
    "Shipping (INR)",
    "GST (INR)",
    "Other Charges (INR)",
    "Subtotal (INR)",
    "Total (INR)",
    "Gift Card",
  ];

  const headerRow = `<Row>${headers.map((h) => xmlCell(h, "String", "Header")).join("")}</Row>`;

  const dataRows = orders
    .map((o) => {
      const items = itemsByOrder.get(Number(o.id)) || [];
      const itemsSummary = items
        .map((i) => `${i.product_name} (${i.weight}) x ${i.quantity}`)
        .join("; ");
      const totalQty = items.reduce((s, i) => s + Number(i.quantity || 0), 0);
      const dateStr = o.created_at
        ? new Date(o.created_at).toISOString().slice(0, 19).replace("T", " ")
        : "";
      const addrStr = String(o.delivery_address || "").replace(/\r?\n/g, ", ");

      return `<Row>${[
        xmlCell(o.order_number || `#${o.id}`),
        xmlCell(dateStr),
        xmlCell(o.status || "PENDING"),
        xmlCell(o.customer_name || ""),
        xmlCell(o.customer_email || ""),
        xmlCell(addrStr),
        xmlCell(itemsSummary),
        xmlCell(totalQty, "Number"),
        xmlCell(o.promo_code || ""),
        xmlCell(Number(o.discount || 0).toFixed(2), "Number"),
        xmlCell(Number(o.shipping || 0).toFixed(2), "Number"),
        xmlCell(Number(o.gst_amount || 0).toFixed(2), "Number"),
        xmlCell(Number(o.other_charge_amount || 0).toFixed(2), "Number"),
        xmlCell(Number(o.subtotal || 0).toFixed(2), "Number"),
        xmlCell(Number(o.total || 0).toFixed(2), "Number"),
        xmlCell(o.gift_card ? "Yes" : "No"),
      ].join("")}</Row>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Header">
      <Font ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#13342F" ss:Pattern="Solid"/>
    </Style>
  </Styles>
  <Worksheet ss:Name="Kuwoli Orders">
    <Table>
      ${headerRow}
      ${dataRows}
    </Table>
  </Worksheet>
</Workbook>`;

  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `kuwoli-orders-${period}-${dateTag}.xls`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.ms-excel; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

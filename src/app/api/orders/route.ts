import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { CART_COOKIE, getSessionUser } from "@/lib/auth";
import { invalidateDataCache, getSiteContent } from "@/lib/data-cache";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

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

  const orders = ordersRes.rows;
  if (orders.length === 0) {
    return NextResponse.json({ orders: [] });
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

  return NextResponse.json({ orders: enriched });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`orders:${ip}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many order requests. Please wait ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const user = await getSessionUser();
  const body = await req.json();
  const {
    customer_name,
    customer_email,
    delivery_address,
    address_parts,
    promo_code,
    gift_card,
    items,
  } = body as {
    customer_name?: string;
    customer_email?: string;
    delivery_address?: string;
    address_parts?: {
      line1?: string;
      line2?: string;
      landmark?: string;
      city?: string;
      state?: string;
      pinCode?: string;
    };
    promo_code?: string;
    gift_card?: boolean;
    items?: Array<{ product_id: number; quantity: number; selected_weight?: string }>;
  };

  if (!items || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Your tea basket is empty" }, { status: 400 });
  }

  const name = (customer_name || user?.name || "").trim();
  const email = (customer_email || user?.email || "").trim();
  const address = (delivery_address || user?.address || "").trim();

  if (!name || !email || !address) {
    return NextResponse.json(
      { error: "Please provide customer name, email, and complete delivery address" },
      { status: 400 }
    );
  }

  if (address_parts) {
    const { line1, line2, landmark, city, state, pinCode } = address_parts;
    if (
      !line1?.trim() ||
      !line2?.trim() ||
      !landmark?.trim() ||
      !city?.trim() ||
      !state?.trim() ||
      !pinCode?.trim()
    ) {
      return NextResponse.json(
        {
          error:
            "All address details (Address Line 1, Address Line 2, Landmark, City, State, and PIN Code) are required to place an order.",
        },
        { status: 400 }
      );
    }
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
    category: string;
  }> = [];

  for (const reqItem of items) {
    const qty = Math.min(100, Math.max(1, Math.floor(Number(reqItem.quantity) || 1)));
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

    const options: Array<{ label: string; price: number }> = Array.isArray(
      product.quantity_options
    )
      ? product.quantity_options
      : [];
    const matchedOption = reqItem.selected_weight
      ? options.find(
          (o) =>
            o.label.trim().toLowerCase() ===
            String(reqItem.selected_weight).trim().toLowerCase()
        )
      : undefined;
    const baseUnitPrice = matchedOption ? Number(matchedOption.price) : Number(product.price);
    const prodDiscountPct = Math.min(90, Math.max(0, Number(product.discount_percent) || 0));
    const unitPrice =
      prodDiscountPct > 0
        ? Number((baseUnitPrice * (1 - prodDiscountPct / 100)).toFixed(2))
        : baseUnitPrice;
    const chosenWeight = matchedOption ? matchedOption.label : product.weight;

    subtotal += unitPrice * qty;
    resolvedItems.push({
      product_id: product.id,
      product_name: product.name,
      sku: product.sku,
      weight: chosenWeight,
      lot_code: product.lot_code,
      quantity: qty,
      unit_price: unitPrice,
      image_url: product.image_url,
      category: String(product.category || ""),
    });
  }

  const normalizedPromo = (promo_code || "").trim().toUpperCase();
  let discount = 0;
  if (normalizedPromo) {
    const promoRes = await pool.query(
      "SELECT discount_percent, target_product_id, target_category, first_order_only FROM promo_codes WHERE UPPER(code) = $1 AND active = TRUE LIMIT 1",
      [normalizedPromo]
    );
    const promo = promoRes.rows[0];
    if (promo) {
      if (promo.first_order_only) {
        const priorOrder = await pool.query(
          `SELECT 1 FROM orders
           WHERE ((user_id IS NOT NULL AND user_id = $1) OR LOWER(customer_email) = LOWER($2))
             AND status <> 'CANCELLED'
           LIMIT 1`,
          [user?.id ?? -1, email]
        );
        if (priorOrder.rows[0]) {
          return NextResponse.json(
            { error: "This coupon is valid for new users on their first order only." },
            { status: 400 }
          );
        }
      }
      const promoPct = Number(promo.discount_percent) || 0;
      let eligibleSubtotal = subtotal;
      if (promo.target_product_id) {
        eligibleSubtotal = resolvedItems
          .filter((i) => i.product_id === Number(promo.target_product_id))
          .reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
      } else if (promo.target_category) {
        const catLower = String(promo.target_category).trim().toLowerCase();
        eligibleSubtotal = resolvedItems
          .filter((i) => i.category.toLowerCase() === catLower)
          .reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
      }
      discount = promoPct > 0 ? Number(((eligibleSubtotal * promoPct) / 100).toFixed(2)) : 0;
    }
  }
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const siteContent = await getSiteContent();
  const shippingCfg = siteContent.shipping_settings as
    | {
        delivery_charge?: number;
        free_delivery_threshold?: number;
        gst_percent?: number;
        other_charge_label?: string;
        other_charge_amount?: number;
      }
    | undefined;
  const deliveryCharge = Math.max(0, Number(shippingCfg?.delivery_charge ?? 49));
  const freeThreshold = Math.max(0, Number(shippingCfg?.free_delivery_threshold ?? 999));
  const gstPercent = Math.min(50, Math.max(0, Number(shippingCfg?.gst_percent ?? 0)));
  const otherChargeLabel = String(shippingCfg?.other_charge_label || "Other Charges").trim();
  const otherChargeAmount = Math.max(0, Number(shippingCfg?.other_charge_amount ?? 0));
  const shipping =
    freeThreshold > 0 && discountedSubtotal >= freeThreshold ? 0 : deliveryCharge;
  const gstAmount =
    gstPercent > 0 ? Number(((discountedSubtotal * gstPercent) / 100).toFixed(2)) : 0;
  const total = Number(
    (discountedSubtotal + shipping + gstAmount + otherChargeAmount).toFixed(2)
  );

  const maxRes = await pool.query("SELECT COALESCE(MAX(id), 0)::int AS max_id FROM orders");
  const nextNum = 4093 + Number(maxRes.rows[0].max_id || 0);
  const orderNumber = `#KW-${nextNum}`;

  const orderRes = await pool.query(
    `INSERT INTO orders (
      order_number, user_id, customer_name, customer_email, delivery_address,
      promo_code, discount, shipping, gst_amount, other_charge_label, other_charge_amount,
      subtotal, total, gift_card, status
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'PENDING')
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
      gstAmount,
      otherChargeAmount > 0 ? otherChargeLabel : "",
      otherChargeAmount,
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
    await pool.query(
      "UPDATE products SET stock = GREATEST(0, stock - $1) WHERE id = $2",
      [item.quantity, item.product_id]
    );
  }
  invalidateDataCache("products");

  const cartToken = req.cookies.get(CART_COOKIE)?.value;
  if (cartToken) {
    (globalThis as unknown as { __kuwoliCartCache?: Map<string, unknown> }).__kuwoliCartCache?.delete(cartToken);
    await pool.query("DELETE FROM cart_items WHERE cart_token = $1", [cartToken]);
  }

  if (user && address) {
    await pool.query(
      "UPDATE users SET address = $1, name = CASE WHEN name = '' THEN $2 ELSE name END WHERE id = $3",
      [address, name, user.id]
    );
    if (
      address_parts?.line1?.trim() &&
      address_parts?.line2?.trim() &&
      address_parts?.landmark?.trim() &&
      address_parts?.city?.trim() &&
      address_parts?.state?.trim() &&
      address_parts?.pinCode?.trim()
    ) {
      const dup = await pool.query(
        "SELECT id FROM user_addresses WHERE user_id = $1 AND LOWER(line1) = LOWER($2) AND pin_code = $3",
        [user.id, address_parts.line1.trim(), address_parts.pinCode.trim()]
      );
      if (!dup.rows[0]) {
        await pool.query(
          `INSERT INTO user_addresses (user_id, label, line1, line2, landmark, city, state, pin_code, is_default)
           VALUES ($1, 'Home', $2, $3, $4, $5, $6, $7, FALSE)`,
          [
            user.id,
            address_parts.line1.trim(),
            address_parts.line2.trim(),
            address_parts.landmark.trim(),
            address_parts.city.trim(),
            address_parts.state.trim(),
            address_parts.pinCode.trim(),
          ]
        );
      }
    }
  }

  return NextResponse.json(
    { order: { ...order, items: resolvedItems } },
    { status: 201 }
  );
}

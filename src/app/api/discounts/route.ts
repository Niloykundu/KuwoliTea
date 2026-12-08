import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code")?.trim().toUpperCase();
  const pool = await ensureDb();

  if (code) {
    const res = await pool.query(
      `SELECT pc.code, pc.discount_percent, pc.target_product_id, pc.target_category,
              pc.first_order_only, p.name AS target_product_name
       FROM promo_codes pc
       LEFT JOIN products p ON p.id = pc.target_product_id
       WHERE UPPER(pc.code) = $1 AND pc.active = TRUE
       LIMIT 1`,
      [code]
    );
    const promo = res.rows[0];
    if (!promo) {
      return NextResponse.json({ error: "Invalid or inactive promo code" }, { status: 404 });
    }

    if (promo.first_order_only) {
      const sessionUser = await getSessionUser();
      const emailParam = searchParams.get("email")?.trim().toLowerCase() || "";
      const checkEmail = sessionUser?.email?.toLowerCase() || emailParam;
      if (sessionUser) {
        const prior = await pool.query(
          `SELECT 1 FROM orders
           WHERE (user_id = $1 OR LOWER(customer_email) = LOWER($2))
             AND status <> 'CANCELLED'
           LIMIT 1`,
          [sessionUser.id, sessionUser.email]
        );
        if (prior.rows[0]) {
          return NextResponse.json(
            { error: "This coupon is valid for new users on their first order only." },
            { status: 400 }
          );
        }
      } else if (checkEmail) {
        const prior = await pool.query(
          `SELECT 1 FROM orders
           WHERE LOWER(customer_email) = LOWER($1)
             AND status <> 'CANCELLED'
           LIMIT 1`,
          [checkEmail]
        );
        if (prior.rows[0]) {
          return NextResponse.json(
            { error: "This coupon is valid for new users on their first order only." },
            { status: 400 }
          );
        }
      }
    }

    return NextResponse.json({ promo });
  }

  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const res = await pool.query(
    `SELECT pc.*, p.name AS target_product_name
     FROM promo_codes pc
     LEFT JOIN products p ON p.id = pc.target_product_id
     ORDER BY pc.created_at DESC, pc.id DESC`
  );
  return NextResponse.json({ promos: res.rows });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const body = await req.json();
  const code = String(body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const discountPercent = Math.min(90, Math.max(1, Math.round(Number(body.discount_percent) || 0)));
  const targetProductId = body.target_product_id ? Number(body.target_product_id) : null;
  const targetCategory = targetProductId ? "" : String(body.target_category || "").trim();
  const firstOrderOnly = Boolean(body.first_order_only);

  if (!code) {
    return NextResponse.json({ error: "Promo code is required" }, { status: 400 });
  }

  const pool = await ensureDb();
  const res = await pool.query(
    `INSERT INTO promo_codes (code, discount_percent, target_product_id, target_category, first_order_only, active)
     VALUES ($1, $2, $3, $4, $5, TRUE)
     ON CONFLICT (code)
     DO UPDATE SET
       discount_percent = EXCLUDED.discount_percent,
       target_product_id = EXCLUDED.target_product_id,
       target_category = EXCLUDED.target_category,
       first_order_only = EXCLUDED.first_order_only,
       active = TRUE
     RETURNING *`,
    [code, discountPercent, targetProductId, targetCategory, firstOrderOnly]
  );

  return NextResponse.json({ promo: res.rows[0] }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { id, active } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "Promo id is required" }, { status: 400 });
  }

  const pool = await ensureDb();
  const res = await pool.query(
    "UPDATE promo_codes SET active = $1 WHERE id = $2 RETURNING *",
    [Boolean(active), Number(id)]
  );
  return NextResponse.json({ promo: res.rows[0] });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "Promo id is required" }, { status: 400 });
  }

  const pool = await ensureDb();
  await pool.query("DELETE FROM promo_codes WHERE id = $1", [id]);
  return NextResponse.json({ ok: true });
}

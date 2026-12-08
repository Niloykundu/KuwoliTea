import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { DEFAULT_SITE_CONTENT } from "./default-content";
import { resolveHostFast } from "./storage";

declare global {
  var __kuwoliPoolPromise: Promise<Pool> | undefined;
  var __kuwoliInitPromise: Promise<void> | undefined;
}

async function createNeonPool(): Promise<Pool> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }

  const url = new URL(connectionString);
  const resolvedHost = await resolveHostFast(url.hostname).catch(() => url.hostname);

  const endpointId = url.hostname.split(".")[0];
  return new Pool({
    host: resolvedHost,
    port: Number(url.port) || 5432,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
    ssl: { rejectUnauthorized: true, servername: url.hostname },
    options: `endpoint=${endpointId}`,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 25000,
  });
}

export async function ensureDb(): Promise<Pool> {
  if (!globalThis.__kuwoliPoolPromise) {
    globalThis.__kuwoliPoolPromise = createNeonPool();
  }
  const pool = await globalThis.__kuwoliPoolPromise;
  if (!globalThis.__kuwoliInitPromise) {
    globalThis.__kuwoliInitPromise = initSchemaAndSeed(pool);
  }
  await globalThis.__kuwoliInitPromise;
  return pool;
}

async function initSchemaAndSeed(pool: Pool) {
  // Fast-path: if latest schema columns and seeded users already exist, skip 20+ DDL/seed queries
  try {
    const check = await pool.query(`
      SELECT
        EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'is_seasonal') AS has_prod_col,
        EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'promo_codes' AND column_name = 'first_order_only') AS has_promo_col,
        EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'gst_amount') AS has_order_col,
        EXISTS (SELECT 1 FROM users LIMIT 1) AS has_users
    `);
    const row = check.rows[0];
    if (row?.has_prod_col && row?.has_promo_col && row?.has_order_col && row?.has_users) {
      return;
    }
  } catch {
    // Fall through to full schema initialization
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      verified BOOLEAN NOT NULL DEFAULT TRUE,
      google_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id TEXT;

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      category TEXT NOT NULL,
      badge TEXT DEFAULT '',
      origin TEXT NOT NULL DEFAULT 'Upper Assam · Dibrugarh',
      weight TEXT NOT NULL,
      price DOUBLE PRECISION NOT NULL,
      stock INTEGER NOT NULL DEFAULT 100,
      low_stock_threshold INTEGER NOT NULL DEFAULT 35,
      lot_code TEXT NOT NULL DEFAULT '#AS-26',
      tasting_notes TEXT NOT NULL,
      water_temp TEXT NOT NULL DEFAULT '95°C / 203°F',
      steep_time TEXT NOT NULL DEFAULT '3–4 minutes',
      brew_profile TEXT NOT NULL DEFAULT 'Medium-Full · 3–4 Min Steep',
      image_url TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      images JSONB NOT NULL DEFAULT '[]'::jsonb,
      quantity_options JSONB NOT NULL DEFAULT '[]'::jsonb,
      is_combo BOOLEAN NOT NULL DEFAULT FALSE,
      combo_items JSONB NOT NULL DEFAULT '[]'::jsonb,
      discount_percent INTEGER NOT NULL DEFAULT 0,
      is_seasonal BOOLEAN NOT NULL DEFAULT FALSE,
      status TEXT NOT NULL DEFAULT 'PUBLISHED',
      featured_order INTEGER NOT NULL DEFAULT 99,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
    ALTER TABLE products ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS quantity_options JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS is_combo BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS combo_items JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_percent INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS is_seasonal BOOLEAN NOT NULL DEFAULT FALSE;

    CREATE TABLE IF NOT EXISTS promo_codes (
      id SERIAL PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      discount_percent INTEGER NOT NULL DEFAULT 10,
      target_product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
      target_category TEXT NOT NULL DEFAULT '',
      first_order_only BOOLEAN NOT NULL DEFAULT FALSE,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE promo_codes ADD COLUMN IF NOT EXISTS target_product_id INTEGER REFERENCES products(id) ON DELETE CASCADE;
    ALTER TABLE promo_codes ADD COLUMN IF NOT EXISTS target_category TEXT NOT NULL DEFAULT '';
    ALTER TABLE promo_codes ADD COLUMN IF NOT EXISTS first_order_only BOOLEAN NOT NULL DEFAULT FALSE;

    INSERT INTO promo_codes (code, discount_percent, active)
    VALUES ('KUWOLI10', 10, TRUE)
    ON CONFLICT (code) DO NOTHING;

    CREATE TABLE IF NOT EXISTS hero_slides (
      id SERIAL PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 1,
      slide_tag TEXT NOT NULL,
      origin_tag TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      sku TEXT NOT NULL,
      batch_label TEXT NOT NULL,
      image_url TEXT NOT NULL,
      tab_label TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id SERIAL PRIMARY KEY,
      cart_token TEXT NOT NULL,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      selected_weight TEXT NOT NULL DEFAULT '',
      unit_price DOUBLE PRECISION,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS selected_weight TEXT NOT NULL DEFAULT '';
    ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS unit_price DOUBLE PRECISION;
    ALTER TABLE cart_items DROP CONSTRAINT IF EXISTS cart_items_cart_token_product_id_key;
    CREATE UNIQUE INDEX IF NOT EXISTS cart_items_token_prod_weight_idx ON cart_items (cart_token, product_id, selected_weight);

    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      promo_code TEXT DEFAULT '',
      discount DOUBLE PRECISION NOT NULL DEFAULT 0,
      shipping DOUBLE PRECISION NOT NULL DEFAULT 0,
      gst_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
      other_charge_label TEXT DEFAULT '',
      other_charge_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
      subtotal DOUBLE PRECISION NOT NULL,
      total DOUBLE PRECISION NOT NULL,
      gift_card BOOLEAN NOT NULL DEFAULT FALSE,
      status TEXT NOT NULL DEFAULT 'PENDING',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE orders ADD COLUMN IF NOT EXISTS gst_amount DOUBLE PRECISION NOT NULL DEFAULT 0;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS other_charge_label TEXT DEFAULT '';
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS other_charge_amount DOUBLE PRECISION NOT NULL DEFAULT 0;

    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      weight TEXT NOT NULL,
      lot_code TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price DOUBLE PRECISION NOT NULL,
      image_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      topic TEXT NOT NULL DEFAULT 'Packet Tea Order',
      estimated_quantity TEXT DEFAULT '',
      message TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'contact',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS user_addresses (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL DEFAULT 'Home',
      line1 TEXT NOT NULL,
      line2 TEXT NOT NULL,
      landmark TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      is_default BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const userRes = await pool.query("SELECT COUNT(*)::int AS count FROM users");
  if (userRes.rows[0].count === 0) {
    const customerHash = bcrypt.hashSync("kuwoli123", 10);
    const adminHash = bcrypt.hashSync("admin123", 10);

    await pool.query(
      `INSERT INTO users (name, email, password_hash, phone, address, role, verified)
       VALUES ($1, $2, $3, $4, $5, 'customer', TRUE),
              ($6, $7, $8, $9, $10, 'admin', TRUE)`,
      [
        "Ananya Baruah",
        "ananya.baruah@example.com",
        customerHash,
        "+91 98640 21450",
        "42 Chiring Chapori Road\nDibrugarh, Assam 786001\nIndia",
        "Jagritee Production",
        "admin@kuwolitea.com",
        adminHash,
        "+91 (373) 232-4810",
        "Dibrugarh Tea Estate Road, Upper Assam 786001, India",
      ]
    );
  }

  const prodRes = await pool.query("SELECT COUNT(*)::int AS count FROM products");
  if (prodRes.rows[0].count === 0) {
    const seedProducts = [
      [
        "kuwoli-classic",
        "KW-CL-250",
        "Kuwoli Classic",
        "Upper Assam",
        "Second Flush",
        "BESTSELLER",
        "Upper Assam · Dibrugarh",
        "250G",
        14.0,
        420,
        50,
        "#AS-26",
        "Our flagship misty-morning Assam blend. Brisk, aromatic, and deeply satisfying—balanced for both black tea purists and spiced milk chai.",
        "95°C / 203°F",
        "3–4 minutes",
        "Medium-Full · 3–4 Min Steep",
        "/api/uploads/packets/kuwoli-classic.jpg",
        "PUBLISHED",
        1,
      ],
      [
        "gold-reserve",
        "KW-GR-250",
        "Gold Reserve",
        "Second Flush",
        "Second Flush",
        "GOLDEN TIPS",
        "Upper Assam · Dibrugarh",
        "250G",
        18.0,
        195,
        40,
        "#AS-24",
        "Second-flush orthodox Assam leaves rich in golden tips. Velvety mouthfeel with lingering caramel sweetness, roasted malt, and warm oak undertones.",
        "95°C / 203°F",
        "4 minutes",
        "Bold · Malty · 4 Min Steep",
        "/api/uploads/packets/gold-reserve.jpg",
        "PUBLISHED",
        2,
      ],
      [
        "misty-green-leaf",
        "KW-MG-200",
        "Misty Green Leaf",
        "Steamed Green",
        "Green & Spiced",
        "STEAMED",
        "Upper Assam · Dibrugarh",
        "200G",
        16.0,
        140,
        35,
        "#AS-25",
        "Whole steamed Assam green leaves with crisp botanical sweetness and a clean, zero-bitterness finish.",
        "80°C / 176°F",
        "2–3 minutes",
        "Crisp · Botanical · 2–3 Min Steep",
        "/api/uploads/packets/misty-green-leaf.jpg",
        "PUBLISHED",
        3,
      ],
      [
        "assam-spiced-chai",
        "KW-SC-250",
        "Assam Spiced Chai",
        "Cardamom Blend",
        "Green & Spiced",
        "CARDAMOM",
        "Upper Assam · Dibrugarh",
        "250G",
        15.0,
        112,
        35,
        "#AS-26",
        "Robust Assam CTC blended with crushed green cardamom pods, ginger root, and whole cloves.",
        "100°C / 212°F",
        "5 minutes (simmer)",
        "Spiced · Robust · 5 Min Simmer",
        "/api/uploads/packets/assam-spiced-chai.jpg",
        "PUBLISHED",
        4,
      ],
      [
        "silver-tips-reserve",
        "KW-ST-150",
        "Silver Tips Reserve",
        "First Flush",
        "First Flush",
        "LIMITED LOT",
        "Upper Assam · Dibrugarh",
        "150G",
        24.0,
        28,
        35,
        "#AS-24",
        "Delicate spring-harvest buds with floral orchid aroma and a silky, pale-amber infusion.",
        "88°C / 190°F",
        "3 minutes",
        "Delicate · Floral · 3 Min Steep",
        "/api/uploads/packets/silver-tips-reserve.jpg",
        "PUBLISHED",
        5,
      ],
      [
        "assam-ritual-trio",
        "KW-RT-450",
        "Assam Ritual Trio",
        "Gift Box",
        "Gift Sets",
        "WITH SCOOP",
        "Upper Assam · Dibrugarh",
        "3 × 150G",
        36.0,
        81,
        25,
        "#AS-26",
        "Classic Assam, Gold Reserve, and Misty Green Leaf in 150g packets with a handcrafted wooden bamboo scoop.",
        "80–95°C",
        "3–4 minutes",
        "Curated Trio · With Bamboo Scoop",
        "/api/uploads/packets/assam-ritual-trio.jpg",
        "PUBLISHED",
        6,
      ],
    ];

    for (const p of seedProducts) {
      await pool.query(
        `INSERT INTO products (
          slug, sku, name, subtitle, category, badge, origin, weight, price,
          stock, low_stock_threshold, lot_code, tasting_notes, water_temp, steep_time,
          brew_profile, image_url, status, featured_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
        p
      );
    }
  }

  const slideRes = await pool.query("SELECT COUNT(*)::int AS count FROM hero_slides");
  if (slideRes.rows[0].count === 0) {
    const slides = [
      [
        1,
        "SLIDE 01 · SIGNATURE PACKET",
        "UPPER ASSAM",
        "Kuwoli Tea",
        "From Assam's heart to your cup. Misty-morning handpicked leaves sealed fresh in our botanical gable-top packets for a brisk, honey-malted brew.",
        "KW-CL-250",
        "250g · 100% Assam",
        "/api/uploads/packets/kuwoli-classic.jpg",
        "Kuwoli Classic",
      ],
      [
        2,
        "SLIDE 02 · SECOND FLUSH",
        "GOLDEN TIPS",
        "Gold Reserve",
        "Second-flush orthodox Assam leaves rich in golden tips. Velvety mouthfeel with lingering caramel sweetness and warm oak undertones.",
        "KW-GR-250",
        "250g · Second Flush",
        "/api/uploads/packets/gold-reserve.jpg",
        "Gold Reserve",
      ],
      [
        3,
        "SLIDE 03 · CURATED GIFT",
        "WITH SCOOP",
        "Assam Ritual Box",
        "Classic Assam, Gold Reserve, and Misty Green Leaf in 150g packets paired with a handcrafted bamboo scoop for your daily tea ritual.",
        "KW-RT-450",
        "3 × 150g · Gift Set",
        "/api/uploads/packets/assam-ritual-trio.jpg",
        "Assam Ritual Box",
      ],
    ];

    for (const s of slides) {
      await pool.query(
        `INSERT INTO hero_slides (
          sort_order, slide_tag, origin_tag, title, description, sku, batch_label, image_url, tab_label
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        s
      );
    }
  }

  const orderRes = await pool.query("SELECT COUNT(*)::int AS count FROM orders");
  if (orderRes.rows[0].count === 0) {
    const ananyaRes = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      ["ananya.baruah@example.com"]
    );
    const ananyaId = ananyaRes.rows[0]?.id ?? null;

    const prods = (
      await pool.query("SELECT id, name, sku, weight, lot_code, price, image_url FROM products")
    ).rows;
    const bySku = Object.fromEntries(prods.map((p) => [p.sku, p]));

    const seedOrders = [
      {
        order_number: "#KW-4092",
        user_id: ananyaId,
        customer_name: "Ananya Baruah",
        customer_email: "ananya.baruah@example.com",
        delivery_address: "42 Chiring Chapori Rd, Dibrugarh, Assam 786001",
        subtotal: 42.0,
        shipping: 0,
        total: 42.0,
        status: "DISPATCHED",
        created_at: "2026-12-02T10:15:00.000Z",
        items: [{ sku: "KW-CL-250", qty: 3 }],
      },
      {
        order_number: "#KW-4091",
        user_id: null,
        customer_name: "Rohan Mehta",
        customer_email: "rohan.mehta@example.com",
        delivery_address: "18 Park Street, Kolkata, WB 700016",
        subtotal: 72.0,
        shipping: 0,
        total: 72.0,
        status: "PACKED",
        created_at: "2026-12-01T14:20:00.000Z",
        items: [{ sku: "KW-RT-450", qty: 2 }],
      },
      {
        order_number: "#KW-4090",
        user_id: null,
        customer_name: "Café Brahmaputra",
        customer_email: "orders@cafebrahmaputra.in",
        delivery_address: "GS Road, Guwahati, Assam 781005",
        subtotal: 216.0,
        shipping: 0,
        total: 216.0,
        status: "PENDING",
        created_at: "2026-11-30T09:05:00.000Z",
        items: [{ sku: "KW-GR-250", qty: 12 }],
      },
      {
        order_number: "#KW-4089",
        user_id: null,
        customer_name: "Priya Nair",
        customer_email: "priya.nair@example.com",
        delivery_address: "14 Indiranagar, Bengaluru 560038",
        subtotal: 32.0,
        shipping: 0,
        total: 32.0,
        status: "DISPATCHED",
        created_at: "2026-11-28T16:40:00.000Z",
        items: [{ sku: "KW-MG-200", qty: 2 }],
      },
      {
        order_number: "#KW-4088",
        user_id: null,
        customer_name: "Kabir Das",
        customer_email: "kabir.das@example.com",
        delivery_address: "7 Jorhat Club Road, Jorhat, Assam 785001",
        subtotal: 54.0,
        shipping: 0,
        total: 54.0,
        status: "PENDING",
        created_at: "2026-11-27T11:30:00.000Z",
        items: [
          { sku: "KW-ST-150", qty: 1 },
          { sku: "KW-SC-250", qty: 2 },
        ],
      },
      {
        order_number: "#KW-4087",
        user_id: null,
        customer_name: "Meera Sen",
        customer_email: "meera.sen@example.com",
        delivery_address: "92 Ballygunge Circular Rd, Kolkata 700019",
        subtotal: 56.0,
        shipping: 0,
        total: 56.0,
        status: "PACKED",
        created_at: "2026-11-26T08:50:00.000Z",
        items: [{ sku: "KW-CL-250", qty: 4 }],
      },
      {
        order_number: "#KW-3984",
        user_id: ananyaId,
        customer_name: "Ananya Baruah",
        customer_email: "ananya.baruah@example.com",
        delivery_address: "42 Chiring Chapori Rd, Dibrugarh, Assam 786001",
        subtotal: 36.0,
        shipping: 0,
        total: 36.0,
        status: "DELIVERED",
        created_at: "2026-11-14T12:10:00.000Z",
        items: [{ sku: "KW-RT-450", qty: 1 }],
      },
      {
        order_number: "#KW-3810",
        user_id: ananyaId,
        customer_name: "Ananya Baruah",
        customer_email: "ananya.baruah@example.com",
        delivery_address: "42 Chiring Chapori Rd, Dibrugarh, Assam 786001",
        subtotal: 52.0,
        shipping: 0,
        total: 52.0,
        status: "DELIVERED",
        created_at: "2026-10-19T15:00:00.000Z",
        items: [
          { sku: "KW-GR-250", qty: 2 },
          { sku: "KW-MG-200", qty: 1 },
        ],
      },
    ];

    for (const o of seedOrders) {
      const inserted = await pool.query(
        `INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, delivery_address,
          promo_code, discount, shipping, subtotal, total, gift_card, status, created_at
        ) VALUES ($1,$2,$3,$4,$5,'',0,$6,$7,$8,FALSE,$9,$10)
        RETURNING id`,
        [
          o.order_number,
          o.user_id,
          o.customer_name,
          o.customer_email,
          o.delivery_address,
          o.shipping,
          o.subtotal,
          o.total,
          o.status,
          o.created_at,
        ]
      );
      const orderId = inserted.rows[0].id;
      for (const item of o.items) {
        const p = bySku[item.sku];
        if (p) {
          await pool.query(
            `INSERT INTO order_items (
              order_id, product_id, product_name, sku, weight, lot_code, quantity, unit_price, image_url
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
            [
              orderId,
              p.id,
              p.name,
              p.sku,
              p.weight,
              p.lot_code,
              item.qty,
              p.price,
              p.image_url,
            ]
          );
        }
      }
    }
  }

  for (const [key, value] of Object.entries(DEFAULT_SITE_CONTENT)) {
    await pool.query(
      `INSERT INTO site_content (key, value)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [key, JSON.stringify(value)]
    );
  }
}

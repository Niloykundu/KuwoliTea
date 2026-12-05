exports.id=676,exports.ids=[676],exports.modules={22081:(a,b,c)=>{"use strict";c.d(b,{i:()=>d});let d={home_story:{packets_eyebrow:"SINGLE-ORIGIN PACKETS",packets_title:"Crafted in Upper Assam",packets_subtitle:"Every packet is nitrogen-flushed at Jagritee Production within 48 hours of sorting to lock in fresh garden aroma.",about_eyebrow:"ABOUT JAGRITEE PRODUCTION",about_title:"Assam’s Morning Mist",about_description:"“Kuwoli” means morning mist in Assamese—the quiet veil that settles over Upper Assam’s tea bushes before sunrise. At Jagritee Production, we partner directly with family-run estates to bring unblended, garden-fresh packet tea straight to your kitchen.",about_image_url:"/api/uploads/packets/assam-estate-mist.jpg",pillars_image_url:"/api/uploads/packets/kuwoli-classic.jpg",pillar1_title:"Single Estate",pillar1_desc:"Harvested and packed at source in Upper Assam with full lot traceability.",pillar2_title:"Aroma-Lock",pillar2_desc:"Recyclable kraft gable-top packets lined to preserve essential leaf oils.",pillar3_title:"Direct Dispatch",pillar3_desc:"Small-batch weekly dispatches so your tea never sits in a warehouse.",seasonal_eyebrow:"SEASONAL RELEASES",seasonal_title:"Check new blends",seasonal_tag:"2026 HARVEST \xb7 LIMITED PACKS"},estate_page:{hero_tag:"UPPER ASSAM \xb7 27.47\xb0N",hero_origin:"DIBRUGARH VALLEY",hero_title:"Our Estate",hero_description:"Where “Kuwoli”—the morning mist—meets fertile Brahmaputra river silt. Jagritee Production stewards 18 family-tended tea gardens dedicated to unblended, single-origin Assam packet teas.",hero_image_url:"/api/uploads/packets/assam-estate-mist.jpg",stat1_value:"140m",stat1_label:"BRAHMAPUTRA ELEVATION",stat2_value:"48 hrs",stat2_label:"PLUCK TO PACKET SEAL",stat3_value:"100%",stat3_label:"SINGLE-ORIGIN ASSAM",stat4_value:"18",stat4_label:"PARTNER FAMILY GARDENS",story1_eyebrow:"01 \xb7 DAWN PLUCKING",story1_title:"Two Leaves and a Bud",story1_body:"Plucking begins at first light while cool river mist still clings to the canopy. Selecting only the tender apical bud and top two leaves preserves natural polyphenols and bright floral aromatics.",story1_image_url:"/api/uploads/packets/assam-estate-mist.jpg",story2_eyebrow:"02 \xb7 WITHERING & PACKING",story2_title:"Sealed Within 48 Hours",story2_body:"Leaves wither gently on woven bamboo troughs before rolling and firing. Once sorted, each lot is packed directly at our Dibrugarh facility into gable-top kraft packets—locking in garden-fresh malt and honey notes.",story2_image_url:"/api/uploads/packets/gold-reserve.jpg",calendar_eyebrow:"HARVEST CALENDAR",calendar_title:"From Our Gardens to Your Teapot",flush1_dates:"MARCH – APRIL",flush1_title:"First Flush",flush1_desc:"Tender spring buds yielding pale amber liquor with crisp floral notes—featured in Silver Tips Reserve.",flush2_dates:"MAY – JUNE",flush2_title:"Second Flush",flush2_desc:"Rich, full-bodied golden-tip harvest with signature Assam malt—featured in Kuwoli Classic & Gold Reserve.",flush3_dates:"OCTOBER – NOVEMBER",flush3_title:"Autumn Flush",flush3_desc:"Mellow, copper-toned late-season leaves ideal for comforting evening cups and spiced chai blends."},contact_page:{hero_eyebrow:"JAGRITEE PRODUCTION \xb7 UPPER ASSAM",hero_title:"Contact Us",hero_description:"Reach our Dibrugarh tea house for direct packet orders, caf\xe9 wholesale partnerships, or private garden tastings.",hours_label:"TASTING ROOM HOURS",hours_value:"Mon–Sat \xb7 9:00 AM – 5:30 PM",estate_image_url:"/api/uploads/packets/assam-estate-mist.jpg",address:"Dibrugarh Tea Estate Road, Upper Assam 786001, India",email:"hello@kuwolitea.com",phone:"+91 (373) 232-4810",faq1_title:"Dispatch Schedule",faq1_desc:"Direct packet orders ship within 24 hours from Upper Assam with tracked nationwide delivery.",faq2_title:"Caf\xe9 Wholesale",faq2_desc:"Minimum wholesale orders start at 20 retail packets or 5kg bulk tins with sample tasting kits.",faq3_title:"Garden Tastings",faq3_desc:"Guided morning tastings at our Dibrugarh tea house are open Monday through Saturday by booking."},footer_brand:{eyebrow:"JAGRITEE PRODUCTION",headline:"From Assam’s Heart To Your Cup",address_line:"Dibrugarh Tea Estate Road, Upper Assam 786001, India",inquiry_email:"hello@kuwolitea.com",copyright:"\xa9 2026 Jagritee Production \xb7 Kuwoli Tea"}}},35552:(a,b,c)=>{"use strict";c.a(a,async(a,d)=>{try{c.d(b,{t:()=>m});var e=c(71553),f=c.n(e),g=c(64939),h=c(87082),i=c.n(h),j=c(22081),k=a([g]);async function l(){let a=process.env.DATABASE_URL;if(!a)throw Error("DATABASE_URL is not configured");let b=new URL(a),c=b.hostname;try{await f().lookup(b.hostname)}catch{let a=new(f()).Resolver;a.setServers(["8.8.8.8","1.1.1.1"]);let d=await a.resolve4(b.hostname);d.length>0&&(c=d[0])}let d=b.hostname.split(".")[0];return new g.Pool({host:c,port:Number(b.port)||5432,user:decodeURIComponent(b.username),password:decodeURIComponent(b.password),database:b.pathname.replace(/^\//,""),ssl:{rejectUnauthorized:!0,servername:b.hostname},options:`endpoint=${d}`})}async function m(){globalThis.__kuwoliPool||(globalThis.__kuwoliPool=await l());let a=globalThis.__kuwoliPool;return globalThis.__kuwoliInitPromise||(globalThis.__kuwoliInitPromise=n(a)),await globalThis.__kuwoliInitPromise,a}async function n(a){await a.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      verified BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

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
      origin TEXT NOT NULL DEFAULT 'Upper Assam \xb7 Dibrugarh',
      weight TEXT NOT NULL,
      price DOUBLE PRECISION NOT NULL,
      stock INTEGER NOT NULL DEFAULT 100,
      low_stock_threshold INTEGER NOT NULL DEFAULT 35,
      lot_code TEXT NOT NULL DEFAULT '#AS-26',
      tasting_notes TEXT NOT NULL,
      water_temp TEXT NOT NULL DEFAULT '95\xb0C / 203\xb0F',
      steep_time TEXT NOT NULL DEFAULT '3–4 minutes',
      brew_profile TEXT NOT NULL DEFAULT 'Medium-Full \xb7 3–4 Min Steep',
      image_url TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PUBLISHED',
      featured_order INTEGER NOT NULL DEFAULT 99,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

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
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (cart_token, product_id)
    );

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
      subtotal DOUBLE PRECISION NOT NULL,
      total DOUBLE PRECISION NOT NULL,
      gift_card BOOLEAN NOT NULL DEFAULT FALSE,
      status TEXT NOT NULL DEFAULT 'PENDING',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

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
  `);let b=await a.query("SELECT COUNT(*)::int AS count FROM users");if(0===b.rows[0].count){let b=i().hashSync("kuwoli123",10),c=i().hashSync("admin123",10);await a.query(`INSERT INTO users (name, email, password_hash, phone, address, role, verified)
       VALUES ($1, $2, $3, $4, $5, 'customer', TRUE),
              ($6, $7, $8, $9, $10, 'admin', TRUE)`,["Ananya Baruah","ananya.baruah@example.com",b,"+91 98640 21450","42 Chiring Chapori Road\nDibrugarh, Assam 786001\nIndia","Jagritee Production","admin@kuwolitea.com",c,"+91 (373) 232-4810","Dibrugarh Tea Estate Road, Upper Assam 786001, India"])}let c=await a.query("SELECT COUNT(*)::int AS count FROM products");if(0===c.rows[0].count)for(let b of[["kuwoli-classic","KW-CL-250","Kuwoli Classic","Upper Assam","Second Flush","BESTSELLER","Upper Assam \xb7 Dibrugarh","250G",14,420,50,"#AS-26","Our flagship misty-morning Assam blend. Brisk, aromatic, and deeply satisfying—balanced for both black tea purists and spiced milk chai.","95\xb0C / 203\xb0F","3–4 minutes","Medium-Full \xb7 3–4 Min Steep","/api/uploads/packets/kuwoli-classic.jpg","PUBLISHED",1],["gold-reserve","KW-GR-250","Gold Reserve","Second Flush","Second Flush","GOLDEN TIPS","Upper Assam \xb7 Dibrugarh","250G",18,195,40,"#AS-24","Second-flush orthodox Assam leaves rich in golden tips. Velvety mouthfeel with lingering caramel sweetness, roasted malt, and warm oak undertones.","95\xb0C / 203\xb0F","4 minutes","Bold \xb7 Malty \xb7 4 Min Steep","/api/uploads/packets/gold-reserve.jpg","PUBLISHED",2],["misty-green-leaf","KW-MG-200","Misty Green Leaf","Steamed Green","Green & Spiced","STEAMED","Upper Assam \xb7 Dibrugarh","200G",16,140,35,"#AS-25","Whole steamed Assam green leaves with crisp botanical sweetness and a clean, zero-bitterness finish.","80\xb0C / 176\xb0F","2–3 minutes","Crisp \xb7 Botanical \xb7 2–3 Min Steep","/api/uploads/packets/misty-green-leaf.jpg","PUBLISHED",3],["assam-spiced-chai","KW-SC-250","Assam Spiced Chai","Cardamom Blend","Green & Spiced","CARDAMOM","Upper Assam \xb7 Dibrugarh","250G",15,112,35,"#AS-26","Robust Assam CTC blended with crushed green cardamom pods, ginger root, and whole cloves.","100\xb0C / 212\xb0F","5 minutes (simmer)","Spiced \xb7 Robust \xb7 5 Min Simmer","/api/uploads/packets/assam-spiced-chai.jpg","PUBLISHED",4],["silver-tips-reserve","KW-ST-150","Silver Tips Reserve","First Flush","First Flush","LIMITED LOT","Upper Assam \xb7 Dibrugarh","150G",24,28,35,"#AS-24","Delicate spring-harvest buds with floral orchid aroma and a silky, pale-amber infusion.","88\xb0C / 190\xb0F","3 minutes","Delicate \xb7 Floral \xb7 3 Min Steep","/api/uploads/packets/silver-tips-reserve.jpg","PUBLISHED",5],["assam-ritual-trio","KW-RT-450","Assam Ritual Trio","Gift Box","Gift Sets","WITH SCOOP","Upper Assam \xb7 Dibrugarh","3 \xd7 150G",36,81,25,"#AS-26","Classic Assam, Gold Reserve, and Misty Green Leaf in 150g packets with a handcrafted wooden bamboo scoop.","80–95\xb0C","3–4 minutes","Curated Trio \xb7 With Bamboo Scoop","/api/uploads/packets/assam-ritual-trio.jpg","PUBLISHED",6]])await a.query(`INSERT INTO products (
          slug, sku, name, subtitle, category, badge, origin, weight, price,
          stock, low_stock_threshold, lot_code, tasting_notes, water_temp, steep_time,
          brew_profile, image_url, status, featured_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,b);let d=await a.query("SELECT COUNT(*)::int AS count FROM hero_slides");if(0===d.rows[0].count)for(let b of[[1,"SLIDE 01 \xb7 SIGNATURE PACKET","UPPER ASSAM","Kuwoli Tea","From Assam's heart to your cup. Misty-morning handpicked leaves sealed fresh in our botanical gable-top packets for a brisk, honey-malted brew.","KW-CL-250","250g \xb7 100% Assam","/api/uploads/packets/kuwoli-classic.jpg","Kuwoli Classic"],[2,"SLIDE 02 \xb7 SECOND FLUSH","GOLDEN TIPS","Gold Reserve","Second-flush orthodox Assam leaves rich in golden tips. Velvety mouthfeel with lingering caramel sweetness and warm oak undertones.","KW-GR-250","250g \xb7 Second Flush","/api/uploads/packets/gold-reserve.jpg","Gold Reserve"],[3,"SLIDE 03 \xb7 CURATED GIFT","WITH SCOOP","Assam Ritual Box","Classic Assam, Gold Reserve, and Misty Green Leaf in 150g packets paired with a handcrafted bamboo scoop for your daily tea ritual.","KW-RT-450","3 \xd7 150g \xb7 Gift Set","/api/uploads/packets/assam-ritual-trio.jpg","Assam Ritual Box"]])await a.query(`INSERT INTO hero_slides (
          sort_order, slide_tag, origin_tag, title, description, sku, batch_label, image_url, tab_label
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,b);let e=await a.query("SELECT COUNT(*)::int AS count FROM orders");if(0===e.rows[0].count){let b=await a.query("SELECT id FROM users WHERE email = $1",["ananya.baruah@example.com"]),c=b.rows[0]?.id??null,d=(await a.query("SELECT id, name, sku, weight, lot_code, price, image_url FROM products")).rows,e=Object.fromEntries(d.map(a=>[a.sku,a]));for(let b of[{order_number:"#KW-4092",user_id:c,customer_name:"Ananya Baruah",customer_email:"ananya.baruah@example.com",delivery_address:"42 Chiring Chapori Rd, Dibrugarh, Assam 786001",subtotal:42,shipping:0,total:42,status:"DISPATCHED",created_at:"2026-12-02T10:15:00.000Z",items:[{sku:"KW-CL-250",qty:3}]},{order_number:"#KW-4091",user_id:null,customer_name:"Rohan Mehta",customer_email:"rohan.mehta@example.com",delivery_address:"18 Park Street, Kolkata, WB 700016",subtotal:72,shipping:0,total:72,status:"PACKED",created_at:"2026-12-01T14:20:00.000Z",items:[{sku:"KW-RT-450",qty:2}]},{order_number:"#KW-4090",user_id:null,customer_name:"Caf\xe9 Brahmaputra",customer_email:"orders@cafebrahmaputra.in",delivery_address:"GS Road, Guwahati, Assam 781005",subtotal:216,shipping:0,total:216,status:"PENDING",created_at:"2026-11-30T09:05:00.000Z",items:[{sku:"KW-GR-250",qty:12}]},{order_number:"#KW-4089",user_id:null,customer_name:"Priya Nair",customer_email:"priya.nair@example.com",delivery_address:"14 Indiranagar, Bengaluru 560038",subtotal:32,shipping:0,total:32,status:"DISPATCHED",created_at:"2026-11-28T16:40:00.000Z",items:[{sku:"KW-MG-200",qty:2}]},{order_number:"#KW-4088",user_id:null,customer_name:"Kabir Das",customer_email:"kabir.das@example.com",delivery_address:"7 Jorhat Club Road, Jorhat, Assam 785001",subtotal:54,shipping:0,total:54,status:"PENDING",created_at:"2026-11-27T11:30:00.000Z",items:[{sku:"KW-ST-150",qty:1},{sku:"KW-SC-250",qty:2}]},{order_number:"#KW-4087",user_id:null,customer_name:"Meera Sen",customer_email:"meera.sen@example.com",delivery_address:"92 Ballygunge Circular Rd, Kolkata 700019",subtotal:56,shipping:0,total:56,status:"PACKED",created_at:"2026-11-26T08:50:00.000Z",items:[{sku:"KW-CL-250",qty:4}]},{order_number:"#KW-3984",user_id:c,customer_name:"Ananya Baruah",customer_email:"ananya.baruah@example.com",delivery_address:"42 Chiring Chapori Rd, Dibrugarh, Assam 786001",subtotal:36,shipping:0,total:36,status:"DELIVERED",created_at:"2026-11-14T12:10:00.000Z",items:[{sku:"KW-RT-450",qty:1}]},{order_number:"#KW-3810",user_id:c,customer_name:"Ananya Baruah",customer_email:"ananya.baruah@example.com",delivery_address:"42 Chiring Chapori Rd, Dibrugarh, Assam 786001",subtotal:52,shipping:0,total:52,status:"DELIVERED",created_at:"2026-10-19T15:00:00.000Z",items:[{sku:"KW-GR-250",qty:2},{sku:"KW-MG-200",qty:1}]}]){let c=(await a.query(`INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, delivery_address,
          promo_code, discount, shipping, subtotal, total, gift_card, status, created_at
        ) VALUES ($1,$2,$3,$4,$5,'',0,$6,$7,$8,FALSE,$9,$10)
        RETURNING id`,[b.order_number,b.user_id,b.customer_name,b.customer_email,b.delivery_address,b.shipping,b.subtotal,b.total,b.status,b.created_at])).rows[0].id;for(let d of b.items){let b=e[d.sku];b&&await a.query(`INSERT INTO order_items (
              order_id, product_id, product_name, sku, weight, lot_code, quantity, unit_price, image_url
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[c,b.id,b.name,b.sku,b.weight,b.lot_code,d.qty,b.price,b.image_url])}}}for(let[b,c]of Object.entries(j.i))await a.query(`INSERT INTO site_content (key, value)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO NOTHING`,[b,JSON.stringify(c)])}g=(k.then?(await k)():k)[0],d()}catch(a){d(a)}})},78335:()=>{},96487:()=>{}};
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { createSession, getSessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`firebase:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many authentication attempts. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { idToken, name: overrideName, phone: overridePhone, address: overrideAddress } =
    await req.json();

  if (!idToken) {
    return NextResponse.json({ error: "Firebase ID token is required" }, { status: 400 });
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Firebase API key is not configured in .env.local" },
      { status: 500 }
    );
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );

    const lookupData = await lookupRes.json();
    const fbUser = lookupData?.users?.[0];

    if (!lookupRes.ok || !fbUser?.email) {
      return NextResponse.json(
        { error: "Invalid or expired Firebase token" },
        { status: 401 }
      );
    }

    if (fbUser.emailVerified === false) {
      return NextResponse.json(
        { error: "Please verify your email address before signing in." },
        { status: 403 }
      );
    }

    const pool = await ensureDb();
    const firebaseUid = String(fbUser.localId || "");
    const phone = String(fbUser.phoneNumber || overridePhone || "").trim();
    const email = fbUser.email
      ? String(fbUser.email).trim().toLowerCase()
      : `${firebaseUid}@phone.kuwolitea.local`;
    const name = String(
      overrideName || fbUser.displayName || (fbUser.email ? email.split("@")[0] : phone) || "Harvest Member"
    ).trim();

    const existingRes = await pool.query(
      `SELECT id FROM users
       WHERE google_id = $1
          OR LOWER(email) = LOWER($2)
          OR ($3 <> '' AND phone = $3)
       LIMIT 1`,
      [firebaseUid, email, phone]
    );

    let userId: number;
    if (existingRes.rows[0]) {
      userId = existingRes.rows[0].id;
      await pool.query(
        `UPDATE users
         SET google_id = COALESCE(google_id, $1),
             phone = CASE WHEN phone = '' AND $2 <> '' THEN $2 ELSE phone END,
             verified = TRUE
         WHERE id = $3`,
        [firebaseUid, phone, userId]
      );
    } else {
      const randomPassHash = await bcrypt.hash(
        crypto.randomBytes(24).toString("hex"),
        10
      );
      const inserted = await pool.query(
        `INSERT INTO users (name, email, password_hash, phone, address, role, verified, google_id)
         VALUES ($1, $2, $3, $4, $5, 'customer', TRUE, $6)
         RETURNING id`,
        [name, email, randomPassHash, phone, String(overrideAddress || "").trim(), firebaseUid]
      );
      userId = inserted.rows[0].id;
    }

    const sessionToken = await createSession(userId);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, sessionToken, getSessionCookieOptions(req));

    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to verify Firebase authentication" },
      { status: 500 }
    );
  }
}

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { createSession, SESSION_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const storedState = req.cookies.get("kuwoli_oauth_state")?.value;

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(
      new URL("/account?oauth_error=invalid_state", origin)
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/account?oauth_error=missing_config", origin)
    );
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(
        new URL("/account?oauth_error=token_exchange_failed", origin)
      );
    }

    const userInfoRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );
    const profile = await userInfoRes.json();

    if (!userInfoRes.ok || !profile.email) {
      return NextResponse.redirect(
        new URL("/account?oauth_error=profile_failed", origin)
      );
    }

    const pool = await ensureDb();
    const email = String(profile.email).trim().toLowerCase();
    const name = String(profile.name || email.split("@")[0]).trim();
    const googleId = String(profile.sub || "");

    const existingRes = await pool.query(
      "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
      [email]
    );

    let userId: number;
    if (existingRes.rows[0]) {
      userId = existingRes.rows[0].id;
      await pool.query(
        "UPDATE users SET google_id = COALESCE(google_id, $1), verified = TRUE WHERE id = $2",
        [googleId, userId]
      );
    } else {
      const randomPassHash = bcrypt.hashSync(
        crypto.randomBytes(24).toString("hex"),
        10
      );
      const inserted = await pool.query(
        `INSERT INTO users (name, email, password_hash, phone, address, role, verified, google_id)
         VALUES ($1, $2, $3, '', '', 'customer', TRUE, $4)
         RETURNING id`,
        [name, email, randomPassHash, googleId]
      );
      userId = inserted.rows[0].id;
    }

    const sessionToken = await createSession(userId);
    const res = NextResponse.redirect(new URL("/account", origin));
    res.cookies.delete("kuwoli_oauth_state");
    res.cookies.set(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });

    return res;
  } catch {
    return NextResponse.redirect(
      new URL("/account?oauth_error=server_error", origin)
    );
  }
}

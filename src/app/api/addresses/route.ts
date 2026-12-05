import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ addresses: [] });
  }

  const pool = await ensureDb();
  const res = await pool.query(
    "SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC, id DESC",
    [user.id]
  );

  return NextResponse.json({ addresses: res.rows });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { label, line1, line2, landmark, city, state, pinCode } = await req.json();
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
          "All address details (Address Line 1, Address Line 2, Landmark, City, State, and PIN Code) are required.",
      },
      { status: 400 }
    );
  }

  const pool = await ensureDb();
  const countRes = await pool.query(
    "SELECT COUNT(*)::int AS count FROM user_addresses WHERE user_id = $1",
    [user.id]
  );
  const isFirst = countRes.rows[0].count === 0;

  const inserted = await pool.query(
    `INSERT INTO user_addresses (user_id, label, line1, line2, landmark, city, state, pin_code, is_default)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      user.id,
      String(label || "Home").trim(),
      line1.trim(),
      line2.trim(),
      landmark.trim(),
      city.trim(),
      state.trim(),
      pinCode.trim(),
      isFirst,
    ]
  );

  const formatted = `${line1.trim()}\n${line2.trim()}\nLandmark: ${landmark.trim()}\n${city.trim()}, ${state.trim()} - ${pinCode.trim()}`;
  if (isFirst || !user.address) {
    await pool.query("UPDATE users SET address = $1 WHERE id = $2", [
      formatted,
      user.id,
    ]);
  }

  return NextResponse.json({ address: inserted.rows[0] }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "Address id is required" }, { status: 400 });
  }

  const pool = await ensureDb();
  await pool.query(
    "DELETE FROM user_addresses WHERE id = $1 AND user_id = $2",
    [id, user.id]
  );

  const remaining = await pool.query(
    "SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC, id DESC",
    [user.id]
  );

  if (remaining.rows.length > 0) {
    const first = remaining.rows[0];
    const formatted = `${first.line1}\n${first.line2}\nLandmark: ${first.landmark}\n${first.city}, ${first.state} - ${first.pin_code}`;
    await pool.query("UPDATE users SET address = $1 WHERE id = $2", [
      formatted,
      user.id,
    ]);
  } else {
    await pool.query("UPDATE users SET address = '' WHERE id = $1", [user.id]);
  }

  return NextResponse.json({ addresses: remaining.rows });
}

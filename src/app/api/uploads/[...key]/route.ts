import { NextRequest, NextResponse } from "next/server";
import { downloadObject } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  const objectKey = key.join("/");
  if (!objectKey) {
    return NextResponse.json({ error: "Object key required" }, { status: 400 });
  }

  try {
    const { bytes, contentType } = await downloadObject(objectKey);

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Object not found" }, { status: 404 });
  }
}

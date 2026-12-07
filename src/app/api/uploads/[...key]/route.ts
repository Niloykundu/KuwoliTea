import { NextRequest, NextResponse } from "next/server";
import { downloadObject } from "@/lib/storage";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  if (!key || key.some((part) => !part || part === "." || part === ".." || part.includes("\\"))) {
    return NextResponse.json({ error: "Invalid object key" }, { status: 400 });
  }
  const objectKey = key.join("/");
  if (!objectKey) {
    return NextResponse.json({ error: "Object key required" }, { status: 400 });
  }

  try {
    const { bytes, contentType, etag } = await downloadObject(objectKey);

    if (req.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        ETag: etag,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Object not found" }, { status: 404 });
  }
}

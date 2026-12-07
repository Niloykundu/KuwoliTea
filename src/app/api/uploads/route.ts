import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { uploadObject } from "@/lib/storage";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const safeExt = ALLOWED_IMAGE_TYPES[file.type.toLowerCase()];
  if (!safeExt) {
    return NextResponse.json(
      { error: "Unsupported file type. Only JPEG, PNG, WebP, GIF, and AVIF images are allowed." },
      { status: 400 }
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Image exceeds the 5 MB upload limit." },
      { status: 400 }
    );
  }

  const key = `packets/${crypto.randomUUID()}.${safeExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  await uploadObject(key, buffer, file.type);

  return NextResponse.json(
    {
      key,
      url: `/api/uploads/${key}`,
    },
    { status: 201 }
  );
}

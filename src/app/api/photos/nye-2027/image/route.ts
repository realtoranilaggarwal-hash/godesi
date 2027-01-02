import { NextResponse } from "next/server";
import {
  getDriveFolderPhotos,
  getDrivePhotoToken,
} from "@/lib/googleDrivePhotos";
import { getNye2027PhotoStats } from "@/lib/nye2027PhotoState";
import { NYE_2027_DRIVE_FOLDER_ID } from "@/lib/nye2028";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = (url.searchParams.get("t") ?? "").trim();
  if (!/^[a-f0-9]{16}$/.test(token)) {
    return NextResponse.json({ error: "Invalid photo token." }, { status: 400 });
  }

  const [photos, { hiddenKeys }] = await Promise.all([
    getDriveFolderPhotos(NYE_2027_DRIVE_FOLDER_ID),
    getNye2027PhotoStats(),
  ]);
  if (hiddenKeys.has(token)) {
    return NextResponse.json({ error: "Photo removed." }, { status: 404 });
  }
  const photo = photos.find((p) => getDrivePhotoToken(p.id) === token);
  if (!photo) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  const requestedWidth = (url.searchParams.get("w") ?? "").trim();
  const width = requestedWidth === "500" ? 500 : 1000;

  const upstream = await fetch(
    `https://lh3.googleusercontent.com/d/${photo.id}=w${width}`,
    {
      headers: { "User-Agent": "Mozilla/5.0" },
      next: { revalidate: 86400 },
    },
  );
  if (!upstream.ok) {
    return NextResponse.json({ error: "Could not load photo." }, { status: 502 });
  }

  const bytes = await upstream.arrayBuffer();
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": upstream.headers.get("content-type") || "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}

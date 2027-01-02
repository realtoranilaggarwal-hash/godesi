import { NextResponse } from "next/server";
import { getDriveFolderPhotos } from "@/lib/googleDrivePhotos";
import { NYE_2027_DRIVE_FOLDER_ID } from "@/lib/nye2028";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = (url.searchParams.get("id") ?? "").trim();
  if (!/^[A-Za-z0-9_-]{10,80}$/.test(id)) {
    return NextResponse.json({ error: "Invalid photo id." }, { status: 400 });
  }

  const photos = await getDriveFolderPhotos(NYE_2027_DRIVE_FOLDER_ID);
  const exists = photos.some((p) => p.id === id);
  if (!exists) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  const upstream = await fetch(`https://lh3.googleusercontent.com/d/${id}=w1000`, {
    headers: { "User-Agent": "Mozilla/5.0" },
    next: { revalidate: 86400 },
  });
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

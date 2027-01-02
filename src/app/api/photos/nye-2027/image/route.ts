import { NextResponse } from "next/server";
import { getDriveFolderPhotos } from "@/lib/googleDrivePhotos";
import { NYE_2027_DRIVE_FOLDER_ID } from "@/lib/nye2028";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const rawIndex = (url.searchParams.get("i") ?? "").trim();
  if (!/^\d{1,4}$/.test(rawIndex)) {
    return NextResponse.json({ error: "Invalid photo index." }, { status: 400 });
  }
  const index = Number.parseInt(rawIndex, 10);

  const photos = await getDriveFolderPhotos(NYE_2027_DRIVE_FOLDER_ID);
  const photo = photos[index];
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

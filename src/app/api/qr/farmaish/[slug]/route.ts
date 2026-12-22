import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/format";

/** Farmaish QR code: scanning opens the live song-request, tip & rating board. */
export async function GET(
  request: Request,
  { params }: { params: { slug: string } },
) {
  const board = await db.farmaishBoard.findUnique({
    where: { slug: params.slug },
    select: { slug: true },
  });
  if (!board) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const download = new URL(request.url).searchParams.get("download") === "1";
  const png = await QRCode.toBuffer(
    `${siteUrl()}/farmaish/${board.slug}?src=qr`,
    {
      width: 720,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#0f172a", light: "#ffffff" },
    },
  );

  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400",
      ...(download
        ? {
            "Content-Disposition": `attachment; filename="godesi-farmaish-${board.slug}-qr.png"`,
          }
        : {}),
    },
  });
}

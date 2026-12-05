import { ImageResponse } from "next/og";
import { MemberPoster } from "@/components/poster/MemberPoster";
import {
  imageDataUrl,
  memberPosterBusiness,
  memberPosterUrls,
  pngPx,
  posterFonts,
  POSTER_PNG_H,
  POSTER_PNG_W,
  qrSvg,
  withPrintDpi,
} from "@/lib/poster";

export const maxDuration = 60;

/** The member wall poster as a 4134 × 5906 px PNG (70 × 100 cm at 150 DPI). */
export async function GET(request: Request, { params }: { params: { slug: string } }) {
  const business = await memberPosterBusiness(params.slug);
  if (!business) return new Response("Poster is for approved paid members only", { status: 404 });

  const urls = memberPosterUrls(business);
  const [godesiLogo, qrLogo, businessLogo, visitQr, reviewQr, fonts] = await Promise.all([
    imageDataUrl("/logo-godesi.png"),
    imageDataUrl("/qr-logo.png"),
    imageDataUrl(business.logoUrl),
    qrSvg(urls.visit),
    business.googleReviewUrl ? qrSvg(business.googleReviewUrl, "#202124") : null,
    posterFonts(),
  ]);

  const image = new ImageResponse(
    (
      <MemberPoster
        u={pngPx}
        business={business}
        printedUrl={urls.printed}
        images={{ godesiLogo, qrLogo, businessLogo, visitQr, reviewQr }}
      />
    ),
    { width: POSTER_PNG_W, height: POSTER_PNG_H, fonts },
  );

  const headers = new Headers(image.headers);
  headers.set("Cache-Control", "public, max-age=3600");
  if (new URL(request.url).searchParams.get("download") === "1") {
    headers.set("Content-Disposition", `attachment; filename="godesi-poster-${business.slug}.png"`);
  }
  headers.delete("Content-Length");
  return new Response(withPrintDpi(await image.arrayBuffer()), { status: 200, headers });
}

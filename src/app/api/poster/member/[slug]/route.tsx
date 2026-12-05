import { ImageResponse } from "next/og";
import { MemberPoster } from "@/components/posters/MemberPoster";
import {
  POSTER_PNG_DPI,
  memberPosterBusiness,
  memberPosterTargets,
  posterFonts,
  posterPixels,
  posterPngHeaders,
  posterSize,
  withPrintDpi,
  printedHost,
  publicImageDataUrl,
  qrSvgDataUrl,
  remoteImageDataUrl,
  welcomeLine,
} from "@/lib/posters";

export const maxDuration = 60;

/** Member wall poster as a 150 DPI PNG: ?size=large (4134 × 5906) | square (2954 × 2954), &download=1. */
export async function GET(request: Request, { params }: { params: { slug: string } }) {
  const business = await memberPosterBusiness(params.slug);
  if (!business) return new Response("Poster not available", { status: 404 });
  const search = new URL(request.url).searchParams;
  const size = posterSize(search.get("size"));
  const targets = memberPosterTargets(business);

  const [visitQr, reviewQr, godesiLogo, qrBadge, businessLogo, fonts] = await Promise.all([
    qrSvgDataUrl(targets.visit),
    targets.review ? qrSvgDataUrl(targets.review) : null,
    publicImageDataUrl("logo-godesi.png"),
    publicImageDataUrl("qr-logo.png"),
    remoteImageDataUrl(business.logoUrl),
    posterFonts(),
  ]);
  if (!godesiLogo || !qrBadge) return new Response("Poster artwork missing", { status: 500 });

  const image = new ImageResponse(
    <MemberPoster
      u={POSTER_PNG_DPI}
      size={size}
      fontFamily={fonts.length ? "Inter" : undefined}
      name={business.name}
      category={business.category}
      place={[business.city, business.state].filter(Boolean).join(", ")}
      welcome={welcomeLine(business)}
      profileUrl={`${printedHost()}/business/${business.slug}`}
      visitQr={visitQr}
      reviewQr={reviewQr}
      godesiLogo={godesiLogo}
      qrBadge={qrBadge}
      businessLogo={businessLogo}
    />,
    { ...posterPixels(size), fonts: fonts.length ? fonts : undefined },
  );

  return new Response(await withPrintDpi(await image.arrayBuffer()), {
    status: 200,
    headers: posterPngHeaders(
      image.headers,
      `godesi-member-poster-${business.slug}-${size}.png`,
      search.get("download") === "1",
    ),
  });
}

import { ImageResponse } from "next/og";
import { EventPoster } from "@/components/posters/EventPoster";
import {
  POSTER_PNG_DPI,
  eventPosterTarget,
  posterEvent,
  posterFonts,
  posterPixels,
  posterPngHeaders,
  posterSize,
  withPrintDpi,
  printedHost,
  publicImageDataUrl,
  qrSvgDataUrl,
} from "@/lib/posters";

export const maxDuration = 60;

/** New Year Party poster as a 150 DPI PNG: ?size=large (4134 × 5906) | square (2954 × 2954), &download=1. */
export async function GET(request: Request, { params }: { params: { slug: string } }) {
  const event = await posterEvent(params.slug);
  if (!event) return new Response("Event not found", { status: 404 });
  const search = new URL(request.url).searchParams;
  const size = posterSize(search.get("size"));

  const [qr, godesiLogo, qrBadge, fonts] = await Promise.all([
    qrSvgDataUrl(eventPosterTarget(event.slug)),
    publicImageDataUrl("logo-godesi.png"),
    publicImageDataUrl("qr-logo.png"),
    posterFonts(),
  ]);
  if (!godesiLogo || !qrBadge) return new Response("Poster artwork missing", { status: 500 });

  const image = new ImageResponse(
    <EventPoster
      u={POSTER_PNG_DPI}
      size={size}
      fontFamily={fonts.length ? "Inter" : undefined}
      title={event.title}
      dateLine={event.dateLine}
      venueLine={event.venueLine}
      placeLine={event.placeLine}
      sellsElsewhere={event.sellsElsewhere}
      eventUrl={`${printedHost()}/events/${event.slug}`}
      qr={qr}
      godesiLogo={godesiLogo}
      qrBadge={qrBadge}
    />,
    { ...posterPixels(size), fonts: fonts.length ? fonts : undefined },
  );

  return new Response(await withPrintDpi(await image.arrayBuffer()), {
    status: 200,
    headers: posterPngHeaders(image.headers, `godesi-new-year-poster-${event.slug}-${size}.png`, search.get("download") === "1"),
  });
}

import { ImageResponse } from "next/og";
import { EventPoster } from "@/components/poster/EventPoster";
import {
  eventPosterLines,
  eventPosterUrls,
  imageDataUrl,
  pngPx,
  posterEvent,
  posterFonts,
  POSTER_PNG_H,
  POSTER_PNG_W,
  qrSvg,
  withPrintDpi,
} from "@/lib/poster";

export const maxDuration = 60;

/** The event wall poster as a 4134 × 5906 px PNG (70 × 100 cm at 150 DPI). */
export async function GET(request: Request, { params }: { params: { slug: string } }) {
  const event = await posterEvent(params.slug);
  if (!event) return new Response("Event not found", { status: 404 });

  const urls = eventPosterUrls(event);
  const [godesiLogo, qrLogo, ticketsQr, fonts] = await Promise.all([
    imageDataUrl("/logo-godesi.png"),
    imageDataUrl("/qr-logo.png"),
    qrSvg(urls.tickets),
    posterFonts(),
  ]);

  const image = new ImageResponse(
    (
      <EventPoster
        u={pngPx}
        title={event.title}
        venue={event.venue}
        lines={eventPosterLines(event)}
        printedUrl={urls.printed}
        images={{ godesiLogo, qrLogo, ticketsQr }}
      />
    ),
    { width: POSTER_PNG_W, height: POSTER_PNG_H, fonts },
  );

  const headers = new Headers(image.headers);
  headers.set("Cache-Control", "public, max-age=3600");
  if (new URL(request.url).searchParams.get("download") === "1") {
    headers.set("Content-Disposition", `attachment; filename="godesi-event-poster-${event.slug}.png"`);
  }
  headers.delete("Content-Length");
  return new Response(withPrintDpi(await image.arrayBuffer()), { status: 200, headers });
}

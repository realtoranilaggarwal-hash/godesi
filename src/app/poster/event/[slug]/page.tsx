import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventPoster } from "@/components/posters/EventPoster";
import { PosterPage } from "@/components/posters/PosterPage";
import { CSS_PX_PER_INCH, eventPosterTarget, posterEvent, posterSize, printedHost, qrSvgDataUrl } from "@/lib/posters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "New Year Party poster", robots: { index: false, follow: false } };

export default async function EventPosterPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { size?: string };
}) {
  const event = await posterEvent(params.slug);
  if (!event) notFound();
  const size = posterSize(searchParams.size);
  const qr = await qrSvgDataUrl(eventPosterTarget(event.slug));

  return (
    <PosterPage
      title={`New Year Party poster · ${event.title}`}
      size={size}
      pageHref={(option) => `/poster/event/${event.slug}?size=${option}`}
      pngHref={(option) => `/api/poster/event/${event.slug}?size=${option}&download=1`}
      backHref={`/events/${event.slug}`}
      backLabel="← Back to the event"
    >
      <EventPoster
        u={CSS_PX_PER_INCH}
        size={size}
        title={event.title}
        dateLine={event.dateLine}
        venueLine={event.venueLine}
        placeLine={event.placeLine}
        sellsElsewhere={event.sellsElsewhere}
        eventUrl={`${printedHost()}/events/${event.slug}`}
        qr={qr}
        godesiLogo="/logo-godesi.png"
        qrBadge="/qr-logo.png"
      />
    </PosterPage>
  );
}

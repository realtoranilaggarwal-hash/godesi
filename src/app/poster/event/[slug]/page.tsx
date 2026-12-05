import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventPoster } from "@/components/poster/EventPoster";
import { PosterSheet } from "@/components/poster/PosterSheet";
import { eventPosterLines, eventPosterUrls, inches, posterEvent, qrSvg } from "@/lib/poster";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Event wall poster",
  robots: { index: false, follow: false },
};

export default async function EventPosterPage({ params }: { params: { slug: string } }) {
  const event = await posterEvent(params.slug);
  if (!event) notFound();
  const urls = eventPosterUrls(event);

  return (
    <PosterSheet
      title={`Wall poster · ${event.title}`}
      pngHref={`/api/poster/event/${event.slug}?download=1`}
      backHref={`/events/${event.slug}`}
      backLabel="Back to the event"
    >
      <EventPoster
        u={inches}
        title={event.title}
        venue={event.venue}
        lines={eventPosterLines(event)}
        printedUrl={urls.printed}
        images={{
          godesiLogo: "/logo-godesi.png",
          qrLogo: "/qr-logo.png",
          ticketsQr: await qrSvg(urls.tickets),
        }}
      />
    </PosterSheet>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  canEditVenue,
  eventPostUrlForVenue,
  findVenue,
  venueHallPath,
  venuePath,
} from "@/lib/venues";
import { getCurrentUser } from "@/lib/auth";
import { ClaimVenueForm } from "@/components/forms/ClaimVenueForm";
import { VenueBookingForm } from "@/components/forms/VenueBookingForm";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { MapEmbed } from "@/components/MapEmbed";
import { EventCard } from "@/components/EventCard";
import { metaDescription, pageTitle } from "@/lib/seo";
import { siteUrl } from "@/lib/format";
import { thumbImage } from "@/lib/proxyImage";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { key: string };
}): Promise<Metadata> {
  const venue = await findVenue(params.key);
  if (!venue) return { title: "Venue not found | Godesi" };
  return {
    title: pageTitle(
      `${venue.name}, ${venue.city} — events & tickets | Godesi`,
    ),
    description: metaDescription(
      `Upcoming desi events at ${venue.name}, ${venue.city}${
        venue.address ? ` (${venue.address})` : ""
      } — halls, website, map and tickets.`,
      `Photos, capacity and contact details for ${venue.name} on GoDesi, plus every desi event booked there.`,
    ),
    alternates: { canonical: `${siteUrl()}/venues/${venue.slug ?? venue.id}` },
    openGraph: {
      images: [
        {
          url: `${siteUrl()}${venuePath(venue)}/banner?v=${venue.updatedAt.getTime()}`,
          width: 1200,
          height: 630,
          alt: `Events at ${venue.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      images: [
        `${siteUrl()}${venuePath(venue)}/banner?v=${venue.updatedAt.getTime()}`,
      ],
    },
  };
}

export default async function VenuePage({
  params,
}: {
  params: { key: string };
}) {
  const venue = await findVenue(params.key);
  if (!venue) notFound();
  if (venue.slug && venue.slug !== params.key)
    permanentRedirect(venuePath(venue));

  const now = new Date();
  const [upcoming, past, farmaishBoards] = await Promise.all([
    db.event.findMany({
      where: {
        venueRefId: venue.id,
        status: "APPROVED",
        startsAt: { gte: now },
      },
      orderBy: { startsAt: "asc" },
      take: 48,
      include: {
        category: { select: { name: true, icon: true, color: true } },
        tiers: { select: { price: true } },
      },
    }),
    db.event.findMany({
      where: {
        venueRefId: venue.id,
        status: "APPROVED",
        startsAt: { lt: now },
      },
      orderBy: { startsAt: "desc" },
      take: 12,
      include: {
        category: { select: { name: true, icon: true, color: true } },
        tiers: { select: { price: true } },
      },
    }),
    db.farmaishBoard.findMany({
      where: {
        venueRefId: venue.id,
        status: { in: ["OPEN", "PAUSED"] },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        slug: true,
        title: true,
        performerName: true,
        status: true,
      },
    }),
  ]);

  const place = [venue.city, venue.state, venue.country]
    .filter(Boolean)
    .join(", ");

  const venueUrl = `${siteUrl()}${venuePath(venue)}`;
  const address = {
    "@type": "PostalAddress",
    streetAddress: venue.address ?? undefined,
    addressLocality: venue.city,
    addressRegion: venue.state ?? undefined,
    addressCountry: venue.country ?? undefined,
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EventVenue",
    name: venue.name,
    address,
    url: venueUrl,
    hasMap: venue.mapsUrl ?? undefined,
    sameAs: venue.website ?? undefined,
    event: upcoming.map((event) => ({
      "@type": "Event",
      name: event.title,
      startDate: event.startsAt.toISOString(),
      endDate: event.endsAt?.toISOString(),
      url: `${siteUrl()}/events/${event.slug}`,
      location: { "@type": "Place", name: venue.name, address },
    })),
  };
  const user = await getCurrentUser();
  const path = venuePath(venue);

  return (
    <div className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Card className="border-violet-200 bg-gradient-to-br from-violet-50 via-white to-sky-50">
        <Link
          href="/venues"
          className="text-xs font-semibold text-violet-700 hover:underline"
        >
          ← All venues
        </Link>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">
          📍 {venue.name}
        </h1>
        <p className="text-sm text-slate-600">{place}</p>
        {venue.address ? (
          <p className="mt-1 text-sm text-slate-700">{venue.address}</p>
        ) : null}
        {venue.halls.length ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-700">Halls:</span>
            {venue.halls.map((hall) => (
              <Link
                key={hall}
                href={venueHallPath(venue, hall)}
                className="rounded-full border border-violet-200 bg-white px-2.5 py-0.5 font-semibold text-violet-800 hover:bg-violet-50"
              >
                {hall}
              </Link>
            ))}
          </div>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {venue.bookable ? (
            <a
              href="#book-venue"
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
            >
              📅 Book this venue / hall
            </a>
          ) : null}
          {venue.website ? (
            <a
              href={venue.website}
              target="_blank"
              rel="noreferrer nofollow"
              className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-bold text-white hover:bg-violet-700"
            >
              Venue website ↗
            </a>
          ) : null}
          {venue.mapsUrl ? (
            <a
              href={venue.mapsUrl}
              target="_blank"
              rel="noreferrer nofollow"
              className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50"
            >
              Open in maps ↗
            </a>
          ) : null}
          <LinkButton href={eventPostUrlForVenue(venue)}>
            ➕ Post an event here
          </LinkButton>
          <LinkButton
            href={`/farmaish/new?venue=${encodeURIComponent(venue.slug ?? venue.id)}`}
            variant="secondary"
          >
            🎤 Live Farmaish (QR)
          </LinkButton>
        </div>
        <div className="mt-3">
          {canEditVenue(user, venue) ? (
            <Link
              href={`${path}/edit`}
              className="text-xs font-semibold text-violet-700 hover:underline"
            >
              ✏️ Edit this venue — halls, address, website →
            </Link>
          ) : venue.ownerId ? (
            <p className="text-xs text-emerald-700">✓ Managed by the venue</p>
          ) : user ? (
            <ClaimVenueForm venueId={venue.id} />
          ) : (
            <p className="text-xs text-slate-600">
              Is this your venue?{" "}
              <Link
                href={`/login?next=${encodeURIComponent(path)}`}
                className="font-semibold text-violet-700 hover:underline"
              >
                Log in to claim it and edit its halls →
              </Link>
            </p>
          )}
        </div>
        <MapEmbed
          parts={[venue.name, venue.address, place]}
          title={venue.name}
          className="mt-4"
        />
      </Card>

      {farmaishBoards.length ? (
        <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-fuchsia-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-indigo-950">
                🎤 Live Farmaish at {venue.name}
              </h2>
              <p className="text-xs text-slate-600">
                Request songs, tip to boost priority, upvote crowd favorites,
                and rate the performer live.
              </p>
            </div>
            <Link
              href={`/farmaish/new?venue=${encodeURIComponent(venue.slug ?? venue.id)}`}
              className="text-xs font-bold text-indigo-700 hover:underline"
            >
              + Start a Farmaish board →
            </Link>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {farmaishBoards.map((board) => (
              <Link
                key={board.id}
                href={`/farmaish/${board.slug}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 shadow-sm hover:border-indigo-400"
              >
                <span className="truncate">
                  {board.status === "OPEN" ? "🟢" : "⏸"} {board.title} —{" "}
                  <span className="font-normal text-slate-600">
                    {board.performerName}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-bold text-indigo-700">
                  Request / QR →
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {venue.halls.length ? (
        <section>
          <h2 className="text-lg font-black">
            Halls at {venue.name} ({venue.halls.length})
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Pick a hall to see its dedicated page, photos, upcoming events, or
            send a booking inquiry.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {venue.halls.map((hall) => {
              const photo = venue.photos.find(
                (p) => p.hall?.trim().toLowerCase() === hall.toLowerCase(),
              );
              const hallUrl = venueHallPath(venue, hall);
              return (
                <div
                  key={hall}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  {photo ? (
                    <Link href={hallUrl} className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumbImage(photo.url, 640)}
                        alt={`${hall} at ${venue.name}`}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </Link>
                  ) : null}
                  <div className="flex flex-1 flex-col gap-2 p-3">
                    <Link
                      href={hallUrl}
                      className="text-base font-bold text-slate-900 hover:text-violet-700 hover:underline"
                    >
                      🏛️ {hall}
                    </Link>
                    <div className="mt-auto flex flex-wrap items-center gap-3 text-xs font-semibold">
                      <Link
                        href={hallUrl}
                        className="text-rose-600 hover:underline"
                      >
                        {venue.bookable ? "View hall & book →" : "View hall →"}
                      </Link>
                      <Link
                        href={eventPostUrlForVenue(venue, hall)}
                        className="text-violet-700 hover:underline"
                      >
                        Post event here
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {venue.bookable ? (
        <Card id="book-venue" className="border-rose-200 bg-rose-50/40">
          <h2 className="text-lg font-black text-slate-900">
            📅 Book {venue.name}
            {venue.halls.length ? " or a hall" : ""}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Send a free booking inquiry for weddings, concerts, pujas or private
            parties.
            {!venue.ownerId
              ? " Are you the venue owner? Claim this page above to receive inquiries directly."
              : ""}
          </p>
          <div className="mt-3">
            <VenueBookingForm
              venueId={venue.id}
              venueName={venue.name}
              halls={venue.halls}
              bookingPhone={venue.bookingPhone}
            />
          </div>
        </Card>
      ) : null}

      {venue.photos.length ? (
        <section>
          <h2 className="text-lg font-black">Photos of {venue.name}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {venue.photos.map((photo) => (
              <figure
                key={photo.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbImage(photo.url, 640)}
                  alt={
                    photo.hall
                      ? `${photo.hall} at ${venue.name}`
                      : `${venue.name}, ${venue.city}`
                  }
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                {photo.hall ? (
                  <figcaption className="px-2 py-1 text-xs font-semibold text-slate-700">
                    {photo.hall}
                  </figcaption>
                ) : null}
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      <Card>
        <h2 className="text-sm font-bold">
          📣 Share {venue.name}&apos;s events
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Post this banner on WhatsApp, Facebook or Instagram — it links to this
          page, which always lists every upcoming event here.
        </p>
        <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
          <a
            href={`${path}/banner?v=${venue.updatedAt.getTime()}&download=1`}
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-white hover:bg-violet-700"
          >
            ⬇ Download banner (Facebook / WhatsApp)
          </a>
          <a
            href={`${path}/banner?v=${venue.updatedAt.getTime()}&size=square&download=1`}
            className="rounded-lg border border-violet-300 px-3 py-1.5 text-violet-700 hover:bg-violet-50"
          >
            ⬇ Square (Instagram)
          </a>
        </div>
      </Card>

      <section>
        <h2 className="text-lg font-black">Upcoming events at {venue.name}</h2>
        {upcoming.length === 0 ? (
          <EmptyState
            title="Nothing scheduled here yet"
            body="Organisers who pick this venue when posting an event appear here automatically."
            action={
              <LinkButton href={eventPostUrlForVenue(venue)}>
                Post an event
              </LinkButton>
            }
          />
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      {past.length ? (
        <section>
          <h2 className="text-lg font-black">Past events here</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((event) => (
              <EventCard key={event.id} event={event} variant="compact" />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

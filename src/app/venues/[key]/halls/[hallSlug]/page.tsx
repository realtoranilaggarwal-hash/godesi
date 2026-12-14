import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  canEditVenue,
  eventPostUrlForVenue,
  findVenue,
  findVenueHall,
  hallSlug,
  venueHallPath,
  venuePath,
} from "@/lib/venues";
import { getCurrentUser } from "@/lib/auth";
import { ClaimVenueForm } from "@/components/forms/ClaimVenueForm";
import { VenueBookingForm } from "@/components/forms/VenueBookingForm";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { EventCard } from "@/components/EventCard";
import { MapEmbed } from "@/components/MapEmbed";
import { metaDescription, pageTitle } from "@/lib/seo";
import { siteUrl } from "@/lib/format";
import { thumbImage } from "@/lib/proxyImage";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { key: string; hallSlug: string };
}): Promise<Metadata> {
  const venue = await findVenue(params.key);
  if (!venue) return { title: "Hall not found | Godesi" };
  const hall = findVenueHall(venue, params.hallSlug);
  if (!hall) return { title: "Hall not found | Godesi" };
  const canonical = `${siteUrl()}${venueHallPath(venue, hall)}`;
  return {
    title: pageTitle(`${hall} at ${venue.name}, ${venue.city} | Godesi`),
    description: metaDescription(
      `${hall} at ${venue.name}, ${venue.city}${venue.address ? ` (${venue.address})` : ""} — photos, upcoming events, and hall booking inquiry.`,
      `Book ${hall} at ${venue.name} on GoDesi or see upcoming desi events held in this hall.`,
    ),
    alternates: { canonical },
  };
}

export default async function VenueHallPage({
  params,
}: {
  params: { key: string; hallSlug: string };
}) {
  const venue = await findVenue(params.key);
  if (!venue) notFound();
  const hall = findVenueHall(venue, params.hallSlug);
  if (!hall) notFound();

  const expectedVenueKey = venue.slug ?? venue.id;
  const expectedHallSlug = hallSlug(hall);
  if (params.key !== expectedVenueKey || params.hallSlug !== expectedHallSlug) {
    permanentRedirect(venueHallPath(venue, hall));
  }

  const now = new Date();
  const hallMatch = { equals: hall, mode: "insensitive" as const };
  const [upcoming, past, user] = await Promise.all([
    db.event.findMany({
      where: {
        venueRefId: venue.id,
        hallName: hallMatch,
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
        hallName: hallMatch,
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
    getCurrentUser(),
  ]);

  const hallPhotos = venue.photos.filter(
    (photo) => photo.hall?.trim().toLowerCase() === hall.toLowerCase(),
  );
  const otherHalls = venue.halls.filter(
    (item) => item.toLowerCase() !== hall.toLowerCase(),
  );
  const place = [venue.city, venue.state, venue.country]
    .filter(Boolean)
    .join(", ");
  const parentPath = venuePath(venue);
  const currentPath = venueHallPath(venue, hall);
  const postEventUrl = eventPostUrlForVenue(venue, hall);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EventVenue",
    name: `${hall} — ${venue.name}`,
    url: `${siteUrl()}${currentPath}`,
    containedInPlace: {
      "@type": "EventVenue",
      name: venue.name,
      url: `${siteUrl()}${parentPath}`,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: venue.address ?? undefined,
      addressLocality: venue.city,
      addressRegion: venue.state ?? undefined,
      addressCountry: venue.country ?? undefined,
    },
    image: hallPhotos[0]?.url,
    sameAs: venue.website ?? undefined,
  };

  return (
    <div className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <Card className="border-violet-200 bg-gradient-to-br from-violet-50 via-white to-sky-50">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-violet-700">
          <Link href="/venues" className="hover:underline">
            All venues
          </Link>
          <span className="text-slate-400">/</span>
          <Link href={parentPath} className="hover:underline">
            {venue.name}
          </Link>
        </div>

        <h1 className="mt-1 text-2xl font-black sm:text-3xl">
          🏛️ {hall}
        </h1>
        <p className="text-sm font-semibold text-slate-700">
          at{" "}
          <Link href={parentPath} className="text-violet-700 hover:underline">
            {venue.name}
          </Link>{" "}
          · {place}
        </p>
        {venue.address ? (
          <p className="mt-1 text-sm text-slate-600">{venue.address}</p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {venue.bookable ? (
            <a
              href="#book-hall"
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
            >
              📅 Book {hall}
            </a>
          ) : null}
          <LinkButton href={postEventUrl}>
            ➕ Post an event in {hall}
          </LinkButton>
          {venue.website ? (
            <a
              href={venue.website}
              target="_blank"
              rel="noreferrer nofollow"
              className="rounded-xl border border-violet-300 bg-white px-4 py-2 text-sm font-bold text-violet-700 hover:bg-violet-50"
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
        </div>

        <div className="mt-3">
          {canEditVenue(user, venue) ? (
            <Link
              href={`${parentPath}/edit`}
              className="text-xs font-semibold text-violet-700 hover:underline"
            >
              ✏️ Edit {venue.name} &amp; its halls →
            </Link>
          ) : venue.ownerId ? (
            <p className="text-xs text-emerald-700">✓ Managed by the venue</p>
          ) : user ? (
            <ClaimVenueForm venueId={venue.id} />
          ) : (
            <p className="text-xs text-slate-600">
              Own or manage {venue.name}?{" "}
              <Link
                href={`/login?next=${encodeURIComponent(currentPath)}`}
                className="font-semibold text-violet-700 hover:underline"
              >
                Claim this venue to receive hall booking inquiries →
              </Link>
            </p>
          )}
        </div>
      </Card>

      {hallPhotos.length ? (
        <section>
          <h2 className="text-lg font-black">Photos of {hall}</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {hallPhotos.map((photo) => (
              <figure
                key={photo.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbImage(photo.url, 750)}
                  alt={`${hall} at ${venue.name}`}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {venue.bookable ? (
        <Card id="book-hall" className="border-rose-200 bg-rose-50/40">
          <h2 className="text-lg font-black text-slate-900">
            📅 Request to book {hall}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Check availability, pricing and catering options for {hall} at{" "}
            {venue.name}. No obligation.
          </p>
          <div className="mt-3">
            <VenueBookingForm
              venueId={venue.id}
              venueName={venue.name}
              halls={venue.halls}
              defaultHall={hall}
              bookingPhone={venue.bookingPhone}
            />
          </div>
        </Card>
      ) : null}

      <section>
        <h2 className="text-lg font-black">
          Upcoming events in {hall}
        </h2>
        {upcoming.length === 0 ? (
          <EmptyState
            title={`No upcoming events listed in ${hall} yet`}
            body={`Hosting an event in ${hall} at ${venue.name}? Post it free — this hall is pre-selected for you.`}
            action={
              <LinkButton href={postEventUrl}>
                Post an event in {hall}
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
          <h2 className="text-lg font-black">Past events in {hall}</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((event) => (
              <EventCard key={event.id} event={event} variant="compact" />
            ))}
          </div>
        </section>
      ) : null}

      {otherHalls.length ? (
        <Card>
          <h2 className="text-sm font-bold text-slate-900">
            Other halls at {venue.name}
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {otherHalls.map((other) => (
              <Link
                key={other}
                href={venueHallPath(venue, other)}
                className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800 hover:bg-violet-100"
              >
                {other} →
              </Link>
            ))}
          </div>
        </Card>
      ) : null}

      <MapEmbed
        parts={[venue.name, venue.address, place]}
        title={`${hall} at ${venue.name}`}
      />
    </div>
  );
}

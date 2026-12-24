import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  canEditVenue,
  eventPostUrlForVenue,
  venueHallPath,
} from "@/lib/venues";
import {
  buildBreadcrumbJsonLd,
  buildVenueJsonLd,
  findUsState,
  normalizeCitySlug,
  safeJsonLd,
  venueCategoryLabel,
  venueCityPath,
  venueSeoPath,
  venueStatePath,
} from "@/lib/venueMarketplace";
import { ClaimVenueForm } from "@/components/forms/ClaimVenueForm";
import { VenueBookingForm } from "@/components/forms/VenueBookingForm";
import { MapEmbed } from "@/components/MapEmbed";
import { EventCard } from "@/components/EventCard";
import { Card, LinkButton } from "@/components/ui";
import { siteUrl } from "@/lib/format";
import { thumbImage } from "@/lib/proxyImage";

type VenueWithRelations = NonNullable<
  Awaited<ReturnType<typeof import("@/lib/venues").findVenue>>
>;

export async function VenueProfileView({
  venue,
  selectedHall,
}: {
  venue: VenueWithRelations;
  selectedHall?: string;
}) {
  const now = new Date();
  const [user, upcoming, farmaishBoards] = await Promise.all([
    getCurrentUser(),
    db.event.findMany({
      where: {
        venueRefId: venue.id,
        status: "APPROVED",
        startsAt: { gte: now },
      },
      orderBy: { startsAt: "asc" },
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
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 6,
      select: {
        id: true,
        slug: true,
        title: true,
        performerName: true,
        status: true,
      },
    }),
  ]);

  const origin = siteUrl();
  const stateInfo = findUsState(venue.stateSlug || venue.state);
  const citySlug = venue.citySlug || normalizeCitySlug(venue.city);
  const editable = canEditVenue(user, venue);
  const cover = venue.coverPhotoUrl || venue.photos[0]?.url || null;

  const hallNames = Array.from(
    new Set([
      ...venue.hallRecords.map((h) => h.name),
      ...venue.halls,
    ]),
  );
  const matchedHall = selectedHall
    ? hallNames.find(
        (h) => h.toLowerCase() === selectedHall.trim().toLowerCase(),
      )
    : undefined;

  const breadcrumbs = [
    { name: "Venues", url: `${origin}/venues` },
    ...(stateInfo
      ? [{ name: stateInfo.name, url: `${origin}${venueStatePath(stateInfo.slug)}` }]
      : []),
    ...(stateInfo && citySlug
      ? [
          {
            name: venue.city,
            url: `${origin}${venueCityPath(stateInfo.slug, citySlug)}`,
          },
        ]
      : []),
    { name: venue.name, url: `${origin}${venueSeoPath(venue)}` },
  ];

  const venueLd = buildVenueJsonLd(venue, origin);
  const breadcrumbLd = buildBreadcrumbJsonLd(breadcrumbs);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(venueLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }}
      />

      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500"
      >
        <Link href="/venues" className="hover:text-violet-700 hover:underline">
          Venues
        </Link>
        {stateInfo ? (
          <>
            <span>/</span>
            <Link
              href={venueStatePath(stateInfo.slug)}
              className="hover:text-violet-700 hover:underline"
            >
              {stateInfo.name}
            </Link>
          </>
        ) : null}
        {stateInfo && citySlug ? (
          <>
            <span>/</span>
            <Link
              href={venueCityPath(stateInfo.slug, citySlug)}
              className="hover:text-violet-700 hover:underline"
            >
              {venue.city}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <span className="text-slate-800">{venue.name}</span>
      </nav>

      {/* Hero Header */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {cover ? (
          <div className="relative h-56 w-full bg-slate-900 sm:h-80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbImage(cover, 1080)}
              alt={`${venue.name} — ${venue.city}${venue.state ? `, ${venue.state}` : ""}`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white">
              <div>
                <div className="flex flex-wrap gap-1.5">
                  {venue.featured ? (
                    <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
                      ★ Featured Venue
                    </span>
                  ) : null}
                  {venue.verified ? (
                    <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      ✓ Verified Business
                    </span>
                  ) : null}
                  {venue.indoorOutdoor ? (
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur">
                      {venue.indoorOutdoor === "BOTH"
                        ? "Indoor & Outdoor"
                        : venue.indoorOutdoor}
                    </span>
                  ) : null}
                </div>
                <h1 className="mt-2 text-2xl font-black sm:text-4xl">
                  {venue.name}
                </h1>
                <p className="mt-1 text-sm text-white/90">
                  📍{" "}
                  {[venue.address, venue.city, venue.state, venue.zipCode]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
              <a
                href="#inquire"
                className="rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg hover:brightness-105"
              >
                GET QUOTE / CHECK AVAILABILITY →
              </a>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-slate-950 via-indigo-950 to-amber-950 p-6 text-white sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap gap-1.5">
                  {venue.featured ? (
                    <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
                      ★ Featured Venue
                    </span>
                  ) : null}
                  {venue.verified ? (
                    <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      ✓ Verified Business
                    </span>
                  ) : null}
                </div>
                <h1 className="mt-2 text-2xl font-black sm:text-4xl">
                  {venue.name}
                </h1>
                <p className="mt-1 text-sm text-amber-100/90">
                  📍{" "}
                  {[venue.address, venue.city, venue.state, venue.zipCode]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
              <a
                href="#inquire"
                className="rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg hover:brightness-105"
              >
                GET QUOTE / CHECK AVAILABILITY →
              </a>
            </div>
          </div>
        )}

        {/* Quick stats & actions strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 text-xs">
          <div className="flex flex-wrap gap-4 font-semibold text-slate-700">
            {venue.maxCapacity ? (
              <span>👥 Up to {venue.maxCapacity.toLocaleString()} guests</span>
            ) : null}
            {venue.seatedCapacity ? (
              <span>🍽️ {venue.seatedCapacity.toLocaleString()} seated</span>
            ) : null}
            {venue.totalSqFt ? (
              <span>📐 {venue.totalSqFt.toLocaleString()} sq ft</span>
            ) : null}
            {hallNames.length > 0 ? (
              <span>
                🏛️ {hallNames.length}{" "}
                {hallNames.length === 1 ? "Event Space" : "Event Spaces"}
              </span>
            ) : null}
            {venue.yearsInOperation ? (
              <span>🏅 {venue.yearsInOperation}+ yrs in operation</span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {venue.website ? (
              <a
                href={venue.website}
                target="_blank"
                rel="noreferrer nofollow"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-800 hover:border-violet-400"
              >
                Website ↗
              </a>
            ) : null}
            <Link
              href={`/farmaish/new?venue=${encodeURIComponent(venue.slug ?? venue.id)}`}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-bold text-amber-900 hover:bg-amber-100"
            >
              🎤 Live Farmaish (QR)
            </Link>
            <Link
              href={eventPostUrlForVenue(venue)}
              className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 font-bold text-violet-800 hover:bg-violet-100"
            >
              + Post Event Here
            </Link>
            {editable ? (
              <Link
                href={`/venues/dashboard/${venue.id}`}
                className="rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800"
              >
                ✏️ Manage Venue
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-2">
          {/* About & Categories */}
          <Card className="space-y-3">
            <h2 className="text-lg font-black text-slate-900">
              About {venue.name}
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {venue.description ||
                `${venue.name} is an event venue located in ${venue.city}${venue.state ? `, ${venue.state}` : ""}. Contact the venue directly using the inquiry form to check date availability, hall options, menus, and custom packages.`}
            </p>
            {venue.categories.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {venue.categories.map((cat) => (
                  <Link
                    key={cat}
                    href={`/venues?category=${encodeURIComponent(cat)}`}
                    className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    {venueCategoryLabel(cat)}
                  </Link>
                ))}
              </div>
            ) : null}
          </Card>

          {/* Multiple Halls & Event Spaces */}
          {venue.hallRecords.length > 0 ? (
            <Card className="space-y-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  🏛️ Event Halls &amp; Spaces ({venue.hallRecords.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Explore individual ballrooms and halls inside {venue.name}.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {venue.hallRecords.map((hall) => (
                  <div
                    key={hall.id}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    {hall.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumbImage(hall.photos[0], 640)}
                        alt={`${hall.name} at ${venue.name}`}
                        className="mb-3 aspect-[16/10] w-full rounded-xl object-cover"
                        loading="lazy"
                      />
                    ) : null}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-black text-slate-900">
                        {hall.name}
                      </h3>
                      {hall.maxCapacity ? (
                        <span className="shrink-0 rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-900">
                          {hall.minCapacity
                            ? `${hall.minCapacity}–${hall.maxCapacity}`
                            : `Up to ${hall.maxCapacity}`}{" "}
                          guests
                        </span>
                      ) : null}
                    </div>
                    {hall.description ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {hall.description}
                      </p>
                    ) : null}
                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-700">
                      {hall.seatedCapacity ? (
                        <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200">
                          Seated: {hall.seatedCapacity}
                        </span>
                      ) : null}
                      {hall.standingCapacity ? (
                        <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200">
                          Standing: {hall.standingCapacity}
                        </span>
                      ) : null}
                      {hall.sqFt ? (
                        <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200">
                          {hall.sqFt.toLocaleString()} sq ft
                        </span>
                      ) : null}
                      {hall.minGuests ? (
                        <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200">
                          Min {hall.minGuests} guests
                        </span>
                      ) : null}
                    </div>
                    {hall.foodArrangements ? (
                      <p className="mt-2 text-[11px] text-slate-600">
                        🍽️ <strong>Catering:</strong> {hall.foodArrangements}
                      </p>
                    ) : null}
                    {hall.pricingNotes ? (
                      <p className="mt-1 text-[11px] text-slate-600">
                        💲 <strong>Pricing info:</strong> {hall.pricingNotes}
                      </p>
                    ) : null}
                    {hall.facilities.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {hall.facilities.slice(0, 6).map((f) => (
                          <span
                            key={f}
                            className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <div className="mt-auto pt-3">
                      <Link
                        href={`?hall=${encodeURIComponent(hall.name)}#inquire`}
                        className="inline-block text-xs font-bold text-violet-700 hover:underline"
                      >
                        Inquire about {hall.name} →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : venue.halls.length > 0 ? (
            <Card className="space-y-3">
              <h2 className="text-lg font-black text-slate-900">
                🏛️ Halls &amp; Spaces
              </h2>
              <div className="flex flex-wrap gap-2">
                {venue.halls.map((h) => (
                  <Link
                    key={h}
                    href={venueHallPath(venue, h)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 hover:border-violet-400"
                  >
                    {h} →
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}

          {/* Facilities, Catering & Event Types */}
          {venue.facilities.length > 0 ||
          venue.cateringOptions.length > 0 ||
          venue.eventTypes.length > 0 ? (
            <Card className="space-y-5">
              {venue.facilities.length > 0 ? (
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    ✨ Facilities &amp; Amenities
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {venue.facilities.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                      >
                        ✓ {item}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {venue.cateringOptions.length > 0 ? (
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    🍽️ Food &amp; Catering Options
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {venue.cateringOptions.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {venue.eventTypes.length > 0 ? (
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    🎉 Ideal For Event Types
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {venue.eventTypes.map((item) => (
                      <Link
                        key={item}
                        href={`/venues?eventType=${encodeURIComponent(item)}`}
                        className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-900 hover:bg-violet-100"
                      >
                        {item}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </Card>
          ) : null}

          {/* Photo Gallery */}
          {venue.photos.length > 0 ? (
            <Card className="space-y-3">
              <h2 className="text-lg font-black text-slate-900">
                📸 Photo Gallery
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {venue.photos.map((p) => (
                  <a
                    key={p.id}
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="overflow-hidden rounded-xl border border-slate-200"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbImage(p.url, 640)}
                      alt={p.hall ? `${p.hall} at ${venue.name}` : venue.name}
                      className="aspect-[4/3] w-full object-cover transition hover:scale-105"
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            </Card>
          ) : null}

          {/* Live Farmaish Sessions */}
          {farmaishBoards.length > 0 ? (
            <Card className="space-y-3 border-amber-200 bg-amber-50/40">
              <h2 className="text-base font-black text-slate-900">
                🎤 Live Farmaish / Jhoomio Boards Here
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {farmaishBoards.map((b) => (
                  <Link
                    key={b.id}
                    href={`/farmaish/${b.slug}`}
                    className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 hover:border-amber-500"
                  >
                    🎵 {b.performerName} — {b.title} →
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}

          {/* Upcoming Events */}
          {upcoming.length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-lg font-black text-slate-900">
                📅 Upcoming Events at {venue.name}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {upcoming.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Right Sidebar: Inquiry Form + Contact + Map + Claim */}
        <div className="space-y-5">
          <div id="inquire" className="scroll-mt-20">
            <Card className="border-2 border-amber-400/80 bg-gradient-to-b from-amber-50/70 to-white">
              <h2 className="text-lg font-black text-slate-900">
                Get Quote / Check Availability
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Send your event details directly to{" "}
                <strong>{venue.name}</strong>. GoDesi is a marketing and
                lead-generation platform — not a booking agent. The venue
                handles all pricing, availability, contracts, and deposits
                directly with you.
              </p>
              <div className="mt-3">
                {venue.bookable ? (
                  <VenueBookingForm
                    key={matchedHall ?? "any"}
                    venueId={venue.id}
                    venueName={venue.name}
                    halls={hallNames}
                    defaultHall={matchedHall}
                    bookingPhone={venue.ownerId || editable ? venue.bookingPhone : null}
                  />
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                    Direct online inquiries are currently paused for this venue.
                    {(venue.ownerId || editable) && venue.bookingPhone ? (
                      <>
                        {" "}
                        Call{" "}
                        <a
                          href={`tel:${venue.bookingPhone}`}
                          className="font-bold text-violet-700 hover:underline"
                        >
                          {venue.bookingPhone}
                        </a>
                        .
                      </>
                    ) : null}
                  </div>
                )}
              </div>
            </Card>
          </div>

          <Card className="space-y-2 text-xs text-slate-700">
            <h3 className="text-sm font-black text-slate-900">
              Venue Details &amp; Contact
            </h3>
            {venue.address ? (
              <p>
                <strong>Address:</strong>{" "}
                {[venue.address, venue.city, venue.state, venue.zipCode]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            ) : null}
            {(venue.ownerId || editable) && venue.bookingPhone ? (
              <p>
                <strong>Phone:</strong>{" "}
                <a
                  href={`tel:${venue.bookingPhone}`}
                  className="font-bold text-violet-700 hover:underline"
                >
                  {venue.bookingPhone}
                </a>
              </p>
            ) : null}
            {venue.contactPerson ? (
              <p>
                <strong>Contact:</strong> {venue.contactPerson}
              </p>
            ) : null}
            {venue.businessHours ? (
              <p>
                <strong>Hours:</strong> {venue.businessHours}
              </p>
            ) : null}
            {(venue.ownerId || editable) && venue.website ? (
              <p>
                <strong>Website:</strong>{" "}
                <a
                  href={venue.website}
                  target="_blank"
                  rel="noreferrer nofollow"
                  className="font-bold text-violet-700 hover:underline"
                >
                  {venue.website.replace(/^https?:\/\//, "")} ↗
                </a>
              </p>
            ) : null}
            {!venue.ownerId && !editable ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50/70 p-2 text-[11px] text-amber-900">
                Direct phone &amp; website links unlock once the venue claims this listing. Use the inquiry form above and GoDesi will connect you.
              </p>
            ) : null}
          </Card>

          {venue.address || venue.city ? (
            <Card className="space-y-2 overflow-hidden p-3">
              <MapEmbed
                parts={[venue.name, venue.address, venue.city, venue.state, venue.zipCode]}
                title={`Map of ${venue.name}`}
              />
              {venue.mapsUrl ? (
                <a
                  href={venue.mapsUrl}
                  target="_blank"
                  rel="noreferrer nofollow"
                  className="block text-center text-xs font-bold text-violet-700 hover:underline"
                >
                  Open in Google Maps ↗
                </a>
              ) : null}
            </Card>
          ) : null}

          {!venue.ownerId ? (
            <div id="claim" className="scroll-mt-20">
              <Card className="space-y-2 border-slate-200 bg-slate-50">
                <h3 className="text-sm font-black text-slate-900">
                  Own or Manage {venue.name}?
                </h3>
                <p className="text-xs text-slate-600">
                  Claim this listing with a GoDesi Marketing Package to update photos,
                  manage halls, unlock direct contact links, and receive unlimited
                  customer inquiries directly ($0/lead).
                </p>
                {user ? (
                  <ClaimVenueForm venueId={venue.id} />
                ) : (
                  <LinkButton
                    href={`/login?next=${encodeURIComponent(`${venueSeoPath(venue)}#claim`)}`}
                    variant="secondary"
                  >
                    CLAIM THIS VENUE →
                  </LinkButton>
                )}
              </Card>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

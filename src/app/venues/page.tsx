import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  findUsState,
  normalizeCitySlug,
  US_STATES,
  VENUE_CAPACITY_RANGES,
  VENUE_CATEGORIES,
  VENUE_EVENT_TYPES,
  venueCityPath,
  venueStatePath,
} from "@/lib/venueMarketplace";
import { VenueMarketplaceCard } from "@/components/VenueMarketplaceCard";
import { VideoEmbed } from "@/components/VideoEmbed";
import { Card, EmptyState, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title:
    "Find the Perfect Venue for Your Next Event — National Venue Marketplace | GoDesi",
  description:
    "Discover banquet halls, wedding venues, hotels, event spaces and party destinations across America. Compare facilities, explore photos and connect directly with venues on GoDesi.",
  alternates: { canonical: "/venues" },
};

export default async function VenuesPage({
  searchParams,
}: {
  searchParams: {
    q?: string;
    state?: string;
    city?: string;
    zip?: string;
    category?: string;
    eventType?: string;
    capacity?: string;
  };
}) {
  const q = (searchParams.q ?? "").trim();
  const stateParam = (searchParams.state ?? "").trim();
  const stateInfo = findUsState(stateParam);
  const city = (searchParams.city ?? "").trim();
  const zip = (searchParams.zip ?? "").trim();
  const category = (searchParams.category ?? "").trim();
  const eventType = (searchParams.eventType ?? "").trim();
  const minCapacity = Math.max(0, Number(searchParams.capacity ?? 0) || 0);
  const like = { mode: "insensitive" as const };

  const hasFilter = Boolean(
    q || stateInfo || city || zip || category || eventType || minCapacity > 0,
  );

  const andClauses: Prisma.VenueWhereInput[] = [];
  if (q) {
    andClauses.push({
      OR: [
        { name: { contains: q, ...like } },
        { description: { contains: q, ...like } },
        { address: { contains: q, ...like } },
        { city: { contains: q, ...like } },
        { zipCode: { contains: q, ...like } },
      ],
    });
  }
  if (stateInfo) {
    andClauses.push({
      OR: [
        { stateSlug: stateInfo.slug },
        { state: { equals: stateInfo.code, ...like } },
        { state: { equals: stateInfo.name, ...like } },
      ],
    });
  }

  const where: Prisma.VenueWhereInput = {
    status: "ACTIVE",
    ...(andClauses.length > 0 ? { AND: andClauses } : {}),
    ...(city ? { city: { contains: city, ...like } } : {}),
    ...(zip ? { zipCode: { startsWith: zip } } : {}),
    ...(category ? { categories: { has: category } } : {}),
    ...(eventType ? { eventTypes: { has: eventType } } : {}),
    ...(minCapacity > 0 ? { maxCapacity: { gte: minCapacity } } : {}),
  };

  const venueInclude = {
    photos: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { url: true } },
    _count: {
      select: {
        hallRecords: { where: { active: true } },
        events: { where: { status: "APPROVED" as const } },
      },
    },
  };

  const [venues, featuredVenues, allActiveLocations] = await Promise.all([
    db.venue.findMany({
      where,
      orderBy: [
        { featured: "desc" },
        { featuredRank: "desc" },
        { verified: "desc" },
        { createdAt: "desc" },
      ],
      take: 60,
      include: venueInclude,
    }),
    hasFilter
      ? Promise.resolve([])
      : db.venue.findMany({
          where: { status: "ACTIVE", featured: true },
          orderBy: [{ featuredRank: "desc" }, { createdAt: "desc" }],
          take: 6,
          include: venueInclude,
        }),
    db.venue.findMany({
      where: { status: "ACTIVE" },
      select: { city: true, citySlug: true, state: true, stateSlug: true },
      take: 2000,
    }),
  ]);

  // Aggregate live counts by state and top cities
  const stateCounts = new Map<string, number>();
  const cityCounts = new Map<
    string,
    { city: string; citySlug: string; stateCode: string; stateSlug: string; count: number }
  >();

  for (const row of allActiveLocations) {
    const st = findUsState(row.stateSlug || row.state);
    if (!st) continue;
    stateCounts.set(st.slug, (stateCounts.get(st.slug) ?? 0) + 1);
    const cSlug = row.citySlug || normalizeCitySlug(row.city);
    if (cSlug) {
      const k = `${st.slug}::${cSlug}`;
      const cur = cityCounts.get(k);
      if (cur) cur.count += 1;
      else
        cityCounts.set(k, {
          city: row.city,
          citySlug: cSlug,
          stateCode: st.code,
          stateSlug: st.slug,
          count: 1,
        });
    }
  }

  const topCities = Array.from(cityCounts.values())
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city))
    .slice(0, 12);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* National Marketplace Hero */}
      <section className="overflow-hidden rounded-3xl border border-amber-400/50 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-300">
            🏛️ GoDesi Venue Network · All 50 US States
          </p>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              href="/venues/dashboard"
              className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-1.5 font-bold text-white hover:bg-white/20"
            >
              Owner Portal
            </Link>
            <Link
              href="/venues/join"
              className="rounded-xl bg-amber-400 px-3.5 py-1.5 font-black text-slate-950 hover:bg-amber-300"
            >
              + List Your Venue
            </Link>
          </div>
        </div>

        <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
          Find the Perfect Venue for Your Next Event
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-base">
          Discover banquet halls, wedding venues, hotels, event spaces and party
          destinations across America. Compare facilities, explore photos and
          connect directly with venues.
        </p>

        {/* Search & Filter Bar */}
        <form
          action="/venues"
          className="mt-6 grid gap-2.5 rounded-2xl bg-white/10 p-3 backdrop-blur sm:grid-cols-2 lg:grid-cols-6"
        >
          <input
            name="q"
            defaultValue={q}
            placeholder="Venue name, city, or ZIP"
            className="rounded-xl border border-white/20 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 lg:col-span-2"
          />
          <select
            name="state"
            defaultValue={stateInfo?.slug ?? ""}
            className="rounded-xl border border-white/20 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="">All US States</option>
            {US_STATES.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
          <select
            name="category"
            defaultValue={category}
            className="rounded-xl border border-white/20 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="">All Categories</option>
            {VENUE_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            name="eventType"
            defaultValue={eventType}
            className="rounded-xl border border-white/20 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="">All Event Types</option>
            {VENUE_EVENT_TYPES.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              name="capacity"
              defaultValue={minCapacity ? String(minCapacity) : ""}
              className="w-full rounded-xl border border-white/20 bg-white px-2.5 py-2 text-sm text-slate-900"
            >
              {VENUE_CAPACITY_RANGES.map((r) => (
                <option key={r.value || "any"} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-4 py-2 text-sm font-black text-slate-950 shadow hover:brightness-105"
            >
              Search
            </button>
          </div>
        </form>

        {hasFilter ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-amber-200">
              Showing {venues.length} matching{" "}
              {venues.length === 1 ? "venue" : "venues"}
            </span>
            <Link
              href="/venues"
              className="rounded-full bg-white/15 px-2.5 py-0.5 font-bold text-white hover:bg-white/25"
            >
              ✕ Clear filters
            </Link>
          </div>
        ) : null}
      </section>

      {/* Featured Venues */}
      {!hasFilter && featuredVenues.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-black text-slate-900">
              ★ Featured Venues
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              Direct inquiries — zero booking commissions
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredVenues.map((venue) => (
              <VenueMarketplaceCard key={venue.id} venue={venue} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Browse by Category */}
      <section className="space-y-3">
        <h2 className="text-xl font-black text-slate-900">
          Browse by Venue Category
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-4">
          {VENUE_CATEGORIES.map((c) => {
            const active = category === c.slug;
            return (
              <Link
                key={c.slug}
                href={`/venues?category=${encodeURIComponent(c.slug)}`}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  active
                    ? "border-amber-400 bg-amber-50 text-amber-950"
                    : "border-slate-200 bg-white text-slate-800 hover:border-violet-400 hover:bg-violet-50/40"
                }`}
              >
                <span className="text-base" aria-hidden>
                  {c.emoji}
                </span>
                <span className="line-clamp-1">{c.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Directory Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-black text-slate-900">
            {hasFilter ? "Matching Venues" : "Explore Venues & Newly Added"}
          </h2>
          <Link
            href="/venues/new"
            className="text-xs font-bold text-violet-700 hover:underline"
          >
            Own a venue? Add your listing →
          </Link>
        </div>

        {venues.length === 0 ? (
          <EmptyState
            title="No venues match those filters yet"
            body="Try clearing one of the filters, or add your venue to GoDesi's nationwide directory."
            action={<LinkButton href="/venues">Reset Filters</LinkButton>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {venues.map((venue) => (
              <VenueMarketplaceCard key={venue.id} venue={venue} />
            ))}
          </div>
        )}
      </section>

      {/* Top Cities */}
      {topCities.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-xl font-black text-slate-900">
            📍 Top Cities with Event Venues
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {topCities.map((c) => (
              <Link
                key={`${c.stateSlug}-${c.citySlug}`}
                href={venueCityPath(c.stateSlug, c.citySlug)}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:border-violet-400 hover:bg-violet-50/40"
              >
                <span>
                  {c.city}, {c.stateCode}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {c.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* 30-Second Intro Video */}
      <Card className="grid items-center gap-4 sm:grid-cols-[1fr_280px]">
        <div className="space-y-2">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-violet-700">
            🎬 30-Second Quick Tour
          </p>
          <h2 className="text-lg font-black text-slate-900">
            Find Your Perfect Event Venue with GoDesi.com
          </h2>
          <p className="text-sm text-slate-600">
            Search banquet halls, ballrooms, and multi-hall venues nationwide —
            zero booking commission, direct quotes with the venue. Own a venue?
            List all your halls under one page.
          </p>
          <div className="pt-1">
            <LinkButton href="/venues/join" variant="secondary">
              + List Your Venue
            </LinkButton>
          </div>
        </div>
        <VideoEmbed
          url="https://youtube.com/shorts/vllyvILeAKs"
          title="Find Your Perfect Event Venue with GoDesi.com"
        />
      </Card>

      {/* Browse by State (All 50 US States) */}
      <Card className="space-y-3">
        <div>
          <h2 className="text-lg font-black text-slate-900">
            🇺🇸 Browse Venues by State
          </h2>
          <p className="text-xs text-slate-500">
            Available nationwide across all 50 US states. Pilot launch in New
            Jersey, expanding across NY, PA, CT, CA, TX, FL, and beyond.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-5">
          {US_STATES.map((s) => {
            const count = stateCounts.get(s.slug) ?? 0;
            return (
              <Link
                key={s.slug}
                href={venueStatePath(s.slug)}
                className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                  count > 0
                    ? "bg-amber-50/80 font-bold text-slate-900 hover:bg-amber-100"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="truncate">{s.name}</span>
                {count > 0 ? (
                  <span className="ml-1 rounded-full bg-amber-400/40 px-1.5 text-[10px] font-black text-amber-950">
                    {count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

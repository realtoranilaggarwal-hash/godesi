import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import {
  buildBreadcrumbJsonLd,
  findUsState,
  normalizeCitySlug,
  safeJsonLd,
  VENUE_CAPACITY_RANGES,
  VENUE_CATEGORIES,
  VENUE_EVENT_TYPES,
  venueCityPath,
  venueStatePath,
} from "@/lib/venueMarketplace";
import { VenueMarketplaceCard } from "@/components/VenueMarketplaceCard";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { state: string };
}): Promise<Metadata> {
  const stateInfo = findUsState(params.state);
  if (!stateInfo) return { title: "State not found | GoDesi" };
  return {
    title: `Wedding Venues & Banquet Halls in ${stateInfo.name} (${stateInfo.code}) | GoDesi`,
    description: `Explore banquet halls, wedding venues, hotels, and event spaces in ${stateInfo.name}. Compare halls, guest capacity, catering options, and request quotes directly on GoDesi.`,
    alternates: { canonical: venueStatePath(stateInfo.slug) },
  };
}

export default async function VenueStatePage({
  params,
  searchParams,
}: {
  params: { state: string };
  searchParams: { category?: string; eventType?: string; capacity?: string };
}) {
  const stateInfo = findUsState(params.state);
  if (!stateInfo) notFound();

  const category = (searchParams.category ?? "").trim();
  const eventType = (searchParams.eventType ?? "").trim();
  const minCapacity = Math.max(0, Number(searchParams.capacity ?? 0) || 0);
  const like = { mode: "insensitive" as const };

  const venues = await db.venue.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { stateSlug: stateInfo.slug },
        { state: { equals: stateInfo.code, ...like } },
        { state: { equals: stateInfo.name, ...like } },
      ],
      ...(category ? { categories: { has: category } } : {}),
      ...(eventType ? { eventTypes: { has: eventType } } : {}),
      ...(minCapacity > 0 ? { maxCapacity: { gte: minCapacity } } : {}),
    },
    orderBy: [
      { featured: "desc" },
      { featuredRank: "desc" },
      { verified: "desc" },
      { city: "asc" },
      { name: "asc" },
    ],
    take: 100,
    include: {
      photos: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
      _count: {
        select: {
          hallRecords: { where: { active: true } },
          events: { where: { status: "APPROVED" } },
        },
      },
    },
  });

  const featured = venues.filter((v) => v.featured);

  const cityMap = new Map<string, { city: string; citySlug: string; count: number }>();
  for (const v of venues) {
    const cSlug = v.citySlug || normalizeCitySlug(v.city);
    if (!cSlug) continue;
    const cur = cityMap.get(cSlug);
    if (cur) cur.count += 1;
    else cityMap.set(cSlug, { city: v.city, citySlug: cSlug, count: 1 });
  }
  const cities = Array.from(cityMap.values()).sort(
    (a, b) => b.count - a.count || a.city.localeCompare(b.city),
  );

  const origin = siteUrl();
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Venues", url: `${origin}/venues` },
    { name: stateInfo.name, url: `${origin}${venueStatePath(stateInfo.slug)}` },
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }}
      />

      <nav className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Link href="/venues" className="hover:text-violet-700 hover:underline">
          Venues
        </Link>
        <span>/</span>
        <span className="text-slate-800">{stateInfo.name}</span>
      </nav>

      <section className="rounded-3xl border border-amber-400/50 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-300">
          🏛️ GoDesi Venue Network · {stateInfo.name}
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">
          Event Venues &amp; Banquet Halls in {stateInfo.name}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-200">
          Browse wedding venues, banquet halls, hotels, corporate event spaces,
          and party halls across {stateInfo.name}. Compare capacities and
          connect directly with venues — no booking commissions.
        </p>

        <form className="mt-5 grid gap-2.5 sm:grid-cols-4">
          <select
            name="category"
            defaultValue={category}
            className="rounded-xl bg-white px-3 py-2 text-sm text-slate-900"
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
            className="rounded-xl bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="">All Event Types</option>
            {VENUE_EVENT_TYPES.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
          <select
            name="capacity"
            defaultValue={minCapacity ? String(minCapacity) : ""}
            className="rounded-xl bg-white px-3 py-2 text-sm text-slate-900"
          >
            {VENUE_CAPACITY_RANGES.map((r) => (
              <option key={r.value || "any"} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-slate-950 hover:bg-amber-300"
          >
            Filter {stateInfo.code} Venues
          </button>
        </form>
      </section>

      {cities.length > 0 ? (
        <Card className="space-y-3">
          <h2 className="text-base font-black text-slate-900">
            📍 Cities in {stateInfo.name}
          </h2>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <Link
                key={c.citySlug}
                href={venueCityPath(stateInfo.slug, c.citySlug)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-800 hover:border-violet-400 hover:bg-violet-50"
              >
                {c.city} ({c.count})
              </Link>
            ))}
          </div>
        </Card>
      ) : null}

      {featured.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-xl font-black text-slate-900">
            ★ Featured Venues in {stateInfo.name}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v) => (
              <VenueMarketplaceCard key={v.id} venue={v} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-xl font-black text-slate-900">
          All Venues in {stateInfo.name} ({venues.length})
        </h2>
        {venues.length === 0 ? (
          <EmptyState
            title={`Be the first venue listed in ${stateInfo.name}`}
            body={`Own or manage a banquet hall, wedding venue, hotel, or event space in ${stateInfo.name}? List your venue on GoDesi to reach event planners directly.`}
            action={<LinkButton href="/venues/new">List Your Venue</LinkButton>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {venues.map((v) => (
              <VenueMarketplaceCard key={v.id} venue={v} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import {
  buildBreadcrumbJsonLd,
  findUsState,
  normalizeCitySlug,
  safeJsonLd,
  venueCityPath,
  venueStatePath,
} from "@/lib/venueMarketplace";
import { VenueMarketplaceCard } from "@/components/VenueMarketplaceCard";
import { EmptyState, LinkButton } from "@/components/ui";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

function titleCaseCity(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: { key: string; city: string };
}): Promise<Metadata> {
  const stateInfo = findUsState(params.key);
  if (!stateInfo) return { title: "City venues not found | GoDesi" };
  const cityLabel = titleCaseCity(params.city);
  return {
    title: `Wedding Venues & Banquet Halls in ${cityLabel}, ${stateInfo.name} | GoDesi`,
    description: `Compare the best banquet halls, wedding venues, and event spaces in ${cityLabel}, ${stateInfo.code}. Explore individual ballrooms, guest capacity, catering options, and request quotes directly.`,
    alternates: { canonical: venueCityPath(stateInfo.slug, params.city) },
  };
}

export default async function VenueCityPage({
  params,
}: {
  params: { key: string; city: string };
}) {
  const stateInfo = findUsState(params.key);
  if (!stateInfo) notFound();

  const citySlug = normalizeCitySlug(params.city);
  if (!citySlug) notFound();

  const like = { mode: "insensitive" as const };
  const cityLabelFallback = titleCaseCity(citySlug);

  const venues = await db.venue.findMany({
    where: {
      status: "ACTIVE",
      AND: [
        {
          OR: [
            { stateSlug: stateInfo.slug },
            { state: { equals: stateInfo.code, ...like } },
            { state: { equals: stateInfo.name, ...like } },
          ],
        },
        {
          OR: [
            { citySlug },
            { city: { equals: cityLabelFallback, ...like } },
          ],
        },
      ],
    },
    orderBy: [
      { featured: "desc" },
      { featuredRank: "desc" },
      { verified: "desc" },
      { name: "asc" },
    ],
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

  const cityName = venues[0]?.city ?? cityLabelFallback;
  const origin = siteUrl();
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Venues", url: `${origin}/venues` },
    { name: stateInfo.name, url: `${origin}${venueStatePath(stateInfo.slug)}` },
    {
      name: cityName,
      url: `${origin}${venueCityPath(stateInfo.slug, citySlug)}`,
    },
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }}
      />

      <nav className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Link href="/venues" className="hover:text-violet-700 hover:underline">
          Venues
        </Link>
        <span>/</span>
        <Link
          href={venueStatePath(stateInfo.slug)}
          className="hover:text-violet-700 hover:underline"
        >
          {stateInfo.name}
        </Link>
        <span>/</span>
        <span className="text-slate-800">{cityName}</span>
      </nav>

      <section className="rounded-3xl border border-amber-400/50 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-300">
          📍 {cityName}, {stateInfo.code}
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">
          Best Banquet Halls &amp; Wedding Venues in {cityName}, {stateInfo.code}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-200">
          Discover active event venues, ballrooms, hotels, and party spaces in{" "}
          {cityName}, {stateInfo.name}. Send quote requests directly to venues
          with zero middleman fees.
        </p>
      </section>

      {venues.length === 0 ? (
        <EmptyState
          title={`No active venues listed in ${cityName}, ${stateInfo.code} yet`}
          body={`Manage a venue in ${cityName}? Add your venue profile on GoDesi to start receiving direct event inquiries.`}
          action={<LinkButton href="/venues/new">List Your Venue</LinkButton>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {venues.map((v) => (
            <VenueMarketplaceCard key={v.id} venue={v} />
          ))}
        </div>
      )}
    </div>
  );
}

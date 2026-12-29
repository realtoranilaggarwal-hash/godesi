import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { Card, LinkButton, inputClass } from "@/components/ui";
import { EliteCard } from "@/components/EliteCard";
import { ProfessionalCard } from "@/components/ProfessionalCard";
import {
  newestProfessionals,
  professionalCount,
} from "@/lib/professionalsQueries";
import {
  ELITE_CATEGORIES,
  ELITE_LEVELS,
  ELITE_ORDER,
  eliteWhere,
} from "@/lib/elite";
import { WHOS_WHO_YOUTUBE } from "@/lib/media";
import { HelpClipCard } from "@/components/HelpClipCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "GoDesi Elite — recognised desi leaders, founders and professionals",
  description:
    "The GoDesi Elite directory: featured, premium and member profiles of desi entrepreneurs, professionals and community leaders, with interviews and video.",
};

type SearchParams = {
  category?: string;
  city?: string;
  country?: string;
  badge?: string;
  available?: string;
  q?: string;
};

function buildCategoryHref(params: SearchParams, category?: string) {
  const query = new URLSearchParams();
  if (category) query.set("category", category);
  if (params.q) query.set("q", params.q);
  if (params.city) query.set("city", params.city);
  if (params.country) query.set("country", params.country);
  if (params.badge) query.set("badge", params.badge);
  if (params.available === "1" || params.available === "true") {
    query.set("available", "1");
  }
  const qs = query.toString();
  return qs ? `/desi-elite?${qs}` : "/desi-elite";
}

function buildAvailableHref(params: SearchParams, nextAvailable: boolean) {
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.q) query.set("q", params.q);
  if (params.city) query.set("city", params.city);
  if (params.country) query.set("country", params.country);
  if (params.badge) query.set("badge", params.badge);
  if (nextAvailable) query.set("available", "1");
  const qs = query.toString();
  return qs ? `/desi-elite?${qs}` : "/desi-elite";
}

export default async function EliteDirectoryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const where = eliteWhere(searchParams);
  const [entries, professionals, professionalTotal] = await Promise.all([
    db.eliteEntry.findMany({
      where,
      orderBy: [{ badge: "desc" }, ...ELITE_ORDER],
      take: 200,
      include: {
        user: {
          select: {
            username: true,
            name: true,
            business: { select: { slug: true, name: true, status: true } },
          },
        },
      },
    }),
    newestProfessionals(6),
    professionalCount(),
  ]);

  const activeCategory = searchParams.category ?? "";
  const availableOnly =
    searchParams.available === "1" || searchParams.available === "true";
  const hasFilters = Boolean(
    searchParams.q ||
      searchParams.category ||
      searchParams.city ||
      searchParams.country ||
      searchParams.badge ||
      availableOnly,
  );

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-5 py-8 text-white shadow-lg sm:px-8 sm:py-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
              <Link href="/media" className="hover:underline">
                GoDesi Media
              </Link>{" "}
              · Desi Who&apos;s Who
            </p>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              GoDesi Elite Directory
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
              Recognised desi founders, executives, physicians, artists and
              community leaders worldwide — with{" "}
              <a
                href={WHOS_WHO_YOUTUBE}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-amber-300 underline"
              >
                Desi Who&apos;s Who
              </a>{" "}
              interviews and video profiles. Apply or nominate someone;
              unclaimed profiles written from public record can be taken over
              free.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                href="/desi-elite/apply"
                className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-black text-slate-950 shadow hover:bg-amber-300"
              >
                Apply now
              </Link>
              <Link
                href="/desi-elite/apply?nominate=other"
                className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/20"
              >
                Nominate someone
              </Link>
              <Link
                href="/desi-elite/awards"
                className="rounded-xl border border-white/20 px-3.5 py-2.5 text-sm font-semibold text-slate-100 hover:bg-white/10"
              >
                🏆 Elite Awards
              </Link>
              <Link
                href="/media"
                className="rounded-xl border border-white/20 px-3.5 py-2.5 text-sm font-semibold text-slate-100 hover:bg-white/10"
              >
                🎙️ GoDesi Media
              </Link>
              <Link
                href="/desi-elite/rss"
                className="px-2 text-xs font-semibold text-slate-300 hover:text-white hover:underline"
              >
                RSS
              </Link>
            </div>
          </div>
          <HelpClipCard
            categorySlug="section:elite"
            sitewide={false}
            className="w-full shrink-0 lg:w-[240px]"
          />
        </div>
      </section>

      <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-amber-50/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-slate-900">
              ⭐ Elite Levels &amp; Upgrade to Featured
            </h2>
            <p className="text-xs text-slate-600">
              Professionals, speakers, singers, and founders can apply free and upgrade anytime to Featured Elite.
            </p>
          </div>
          <LinkButton href="/desi-elite/apply#upgrade">
            Upgrade to Featured →
          </LinkButton>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {ELITE_LEVELS.map((lvl) => (
            <div
              key={lvl.badge}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <p className="text-xs font-black text-slate-900">{lvl.title}</p>
              <p className="mt-0.5 text-[11px] text-slate-600">{lvl.tagline}</p>
              <p className="mt-1 text-[11px] font-semibold text-amber-800">
                {lvl.howToReach}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <nav
        aria-label="Filter by category"
        className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
      >
        <Link
          href={buildAvailableHref(searchParams, !availableOnly)}
          aria-pressed={availableOnly}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            availableOnly
              ? "bg-emerald-600 text-white shadow-sm"
              : "border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
          }`}
        >
          🎤 Available for events
        </Link>
        <Link
          href={buildCategoryHref(searchParams)}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            !activeCategory
              ? "bg-slate-900 text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
          }`}
        >
          All categories
        </Link>
        {ELITE_CATEGORIES.map((category) => {
          const active = activeCategory === category;
          return (
            <Link
              key={category}
              href={buildCategoryHref(searchParams, category)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
              }`}
            >
              {category}
            </Link>
          );
        })}
      </nav>

      <form className="grid gap-2 sm:grid-cols-4" action="/desi-elite">
        {activeCategory ? (
          <input type="hidden" name="category" value={activeCategory} />
        ) : null}
        {availableOnly ? (
          <input type="hidden" name="available" value="1" />
        ) : null}
        <input
          name="q"
          defaultValue={searchParams.q ?? ""}
          placeholder="Search name, company or bio"
          className={inputClass}
        />
        <input
          name="city"
          defaultValue={searchParams.city ?? ""}
          placeholder="City"
          className={inputClass}
        />
        <select
          name="badge"
          defaultValue={searchParams.badge ?? ""}
          className={inputClass}
        >
          <option value="">All tiers</option>
          <option value="FEATURED">Featured only</option>
          <option value="PREMIUM">Premium only</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
        >
          Filter
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-semibold text-slate-700">
          {entries.length.toLocaleString()}{" "}
          {entries.length === 1 ? "profile" : "profiles"}
          {activeCategory ? ` in ${activeCategory}` : ""}
          {availableOnly ? " · Available for events" : ""}
          {searchParams.city ? ` · ${searchParams.city}` : ""}
          {searchParams.q ? ` · “${searchParams.q}”` : ""}
        </p>
        {hasFilters ? (
          <Link
            href="/desi-elite"
            className="text-xs font-bold text-indigo-600 hover:underline"
          >
            Clear filters
          </Link>
        ) : null}
      </div>

      {!entries.length ? (
        <Card>
          <p className="text-sm text-slate-600">
            No published profiles match yet — be the first.{" "}
            <Link
              href="/desi-elite/apply"
              className="font-bold text-indigo-600 underline"
            >
              Apply for GoDesi Elite
            </Link>
            .
          </p>
        </Card>
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {entries.map((entry) => (
            <EliteCard key={entry.id} entry={entry} />
          ))}
        </section>
      )}

      {professionals.length ? (
        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-black text-slate-900">
                👔 GoDesi Professionals — free, and growing on its own
              </h2>
              <p className="text-sm text-slate-600">
                Every member who completes their profile is listed, no review
                needed. Elite above is the reviewed recognition.
              </p>
            </div>
            <Link
              href="/professionals"
              className="text-sm font-bold text-indigo-600 hover:underline"
            >
              All {professionalTotal.toLocaleString()} professionals →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {professionals.map((person) => (
              <ProfessionalCard key={person.id} person={person} />
            ))}
          </div>
        </section>
      ) : null}

      <Card className="border-indigo-200 bg-indigo-50">
        <p className="text-sm font-semibold text-indigo-900">
          Want the top spot? Featured and Premium recognition includes video,
          contact buttons and placement above the directory.
        </p>
        <LinkButton href="/pricing" className="mt-3">
          See membership plans
        </LinkButton>
      </Card>

      <p className="text-center text-xs text-slate-500">
        These profiles also appear on{" "}
        <a
          href="https://desiwhoswho.com"
          target="_blank"
          rel="noopener"
          className="font-semibold underline"
        >
          desiwhoswho.com
        </a>
        , Godesi&apos;s who&apos;s who of desi America.
      </p>
    </div>
  );
}

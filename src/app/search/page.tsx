import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { searchBusinesses, listCities, listCountries } from "@/lib/businesses";
import { FeaturedStrip } from "@/components/FeaturedStrip";
import { getCategoryTree } from "@/lib/directory";
import { BusinessCard } from "@/components/BusinessCard";
import { GoogleWebResults } from "@/components/GoogleWebResults";
import { TrendingMatches } from "@/components/TrendingMatches";
import { recordSearchMiss, WEB_RESULTS_BELOW } from "@/lib/searchMiss";
import {
  InContentBanner,
  InlineBanner,
  SidebarBanners,
} from "@/components/Banners";
import { Card, EmptyState, inputClass } from "@/components/ui";
import { gradientFor } from "@/lib/categories";

/** Searches that mean Oak Tree Road or an Indian market get a link to the /bazaar hub. */
const OAK_TREE_QUERY =
  /oak\s*tree|iselin|(desi|india|indian)\s+(market|bazaa?r|shops?|stores?)|little india/i;

export const dynamic = "force-dynamic";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export const metadata: Metadata = {
  title: "Cards — desi businesses near you",
  description:
    "Search verified desi small businesses by category, subcategory, city and rating. See photos, opening hours and reviews, and message the owner on WhatsApp free.",
};

type SearchParams = {
  q?: string;
  letter?: string;
  category?: string;
  sub?: string;
  city?: string;
  state?: string;
  country?: string;
  minRating?: string;
  premium?: string;
};

/** Rebuilds /search URLs so the A–Z bar keeps every active filter. */
function searchHref(params: SearchParams, letter?: string): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  if (letter) query.set("letter", letter);
  else query.delete("letter");
  const qs = query.toString();
  return `/search${qs ? `?${qs}` : ""}`;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const minRating = Number(searchParams.minRating ?? 0) || 0;
  const premiumOnly = searchParams.premium === "1";
  const letter = LETTERS.includes((searchParams.letter ?? "").toUpperCase())
    ? (searchParams.letter ?? "").toUpperCase()
    : "";
  const categories = await getCategoryTree();

  const selected = categories.find(
    (item) => item.slug === searchParams.category,
  );
  const categorySlugs = searchParams.sub
    ? [searchParams.sub]
    : selected
      ? [selected.slug, ...selected.children.map((child) => child.slug)]
      : undefined;

  const [results, cities, countries] = await Promise.all([
    searchBusinesses({
      q: searchParams.q?.trim() || undefined,
      nameStartsWith: letter || undefined,
      categorySlugs,
      city: searchParams.city || undefined,
      state: searchParams.state || undefined,
      country: searchParams.country || undefined,
      minRating,
      premiumOnly,
    }),
    listCities(),
    listCountries(),
  ]);

  const q = searchParams.q?.trim() ?? "";
  const showWeb = q.length >= 2 && results.length < WEB_RESULTS_BELOW;
  if (showWeb) {
    await recordSearchMiss({
      query: q,
      city: searchParams.city,
      page: "search",
      results: results.length,
    });
  }

  return (
    <div className="flex gap-6">
      <div className="min-w-0 flex-1 space-y-5">
        <section
          className={`rounded-3xl bg-gradient-to-r ${gradientFor("emerald")} px-5 py-7 text-white sm:px-8`}
        >
          <h1 className="text-3xl font-black">Cards 🪪</h1>
          <p className="mt-1 text-white/90">
            {categories.length} categories of desi business cards — filter by
            letter, subcategory, city and rating.
          </p>
        </section>

        <FeaturedStrip categorySlugs={categorySlugs} />

        {OAK_TREE_QUERY.test(q) ? (
          <Link
            href="/bazaar"
            className="block rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100"
          >
            🛍️ Oak Tree Road Bazaar, Iselin NJ — every Indian shop, restaurant and jeweller on
            New Jersey&apos;s desi market street →
          </Link>
        ) : null}

        <Card>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              name="q"
              defaultValue={searchParams.q ?? ""}
              placeholder="Search by name or keyword"
              className={inputClass}
              aria-label="Search"
            />
            <select
              name="category"
              defaultValue={searchParams.category ?? ""}
              className={inputClass}
              aria-label="Category"
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.icon} {item.name}
                </option>
              ))}
            </select>
            <select
              name="sub"
              defaultValue={searchParams.sub ?? ""}
              className={inputClass}
              aria-label="Subcategory"
            >
              <option value="">All subcategories</option>
              {categories.map((item) => (
                <optgroup key={item.slug} label={item.name}>
                  {item.children.map((child) => (
                    <option key={child.slug} value={child.slug}>
                      {child.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <select
              name="city"
              defaultValue={searchParams.city ?? ""}
              className={inputClass}
              aria-label="City"
            >
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              name="country"
              defaultValue={searchParams.country ?? ""}
              className={inputClass}
              aria-label="Country"
            >
              <option value="">All countries</option>
              {countries.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              name="minRating"
              defaultValue={searchParams.minRating ?? "0"}
              className={inputClass}
              aria-label="Minimum rating"
            >
              <option value="0">Any rating</option>
              <option value="3">3★ &amp; up</option>
              <option value="4">4★ &amp; up</option>
              <option value="4.5">4.5★ &amp; up</option>
            </select>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="premium"
                value="1"
                defaultChecked={premiumOnly}
                className="h-4 w-4 rounded border-slate-300"
              />
              Featured / Pro members only
            </label>

            <input type="hidden" name="letter" value={letter} />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 sm:col-span-2 lg:col-span-1"
            >
              Apply filters
            </button>
          </form>
        </Card>

        {/* A–Z quick pick — the cards-directory letter browse */}
        <div className="flex flex-wrap items-center gap-1">
          <Link
            href={searchHref({ ...searchParams, letter: "" })}
            className={`rounded-lg px-2 py-1 text-xs font-bold ${
              letter === ""
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            All
          </Link>
          {LETTERS.map((letterOption) => (
            <Link
              key={letterOption}
              href={searchHref({ ...searchParams, letter: letterOption })}
              className={`rounded-lg px-2 py-1 text-xs font-bold ${
                letter === letterOption
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {letterOption}
            </Link>
          ))}
        </div>

        <p className="text-sm text-slate-500">
          {results.length} card{results.length === 1 ? "" : "s"} found
          {letter ? ` starting with ${letter}` : ""}
        </p>

        {results.length ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.slice(0, 6).map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </div>
            {results.length > 6 ? (
              <>
                <InContentBanner />
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {results.slice(6).map((business) => (
                    <BusinessCard key={business.id} business={business} />
                  ))}
                </div>
              </>
            ) : null}
          </>
        ) : (
          <EmptyState
            title="No businesses match your filters"
            body={
              showWeb
                ? "See what Google found below, or try a broader search."
                : "Try a broader search or clear the filters."
            }
          />
        )}
        {q.length >= 2 ? (
          <Suspense fallback={null}>
            <TrendingMatches query={q} />
          </Suspense>
        ) : null}
        {showWeb ? (
          <GoogleWebResults
            query={[q, searchParams.city].filter(Boolean).join(" ")}
          />
        ) : null}
        <InlineBanner />
      </div>

      <SidebarBanners side="left" />
    </div>
  );
}

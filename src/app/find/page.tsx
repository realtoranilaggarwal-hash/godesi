import type { Metadata } from "next";
import Link from "next/link";
import { siteSearch, type SiteSearchHit } from "@/lib/siteSearch";
import { Card, EmptyState, inputClass } from "@/components/ui";
import { SidebarBanners } from "@/components/Banners";
import { GoogleWebResults } from "@/components/GoogleWebResults";
import { recordSearchMiss, WEB_RESULTS_BELOW } from "@/lib/searchMiss";
import { gradientFor } from "@/lib/categories";
import { siteUrl } from "@/lib/format";
import { thumbImage } from "@/lib/proxyImage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Godesi — businesses, events, rentals, temples and more",
  description:
    "One search across every Godesi listing: businesses and professionals, wedding vendors, events, property and rooms, items for sale, temples and open requirements.",
  alternates: { canonical: `${siteUrl()}/find` },
};

const SUGGESTIONS = [
  "top contributors",
  "photographer",
  "caterer",
  "attorney",
  "tutor",
  "accountant",
  "makeup artist",
  "pandit",
  "used car",
];

function displayBreadcrumb(href: string): string {
  if (/^https?:\/\//i.test(href)) {
    try {
      const parsed = new URL(href);
      const parts = parsed.pathname.split("/").filter(Boolean);
      return [parsed.hostname.replace(/^www\./, ""), ...parts].join(" › ");
    } catch {
      return href;
    }
  }
  const parts = href.split("?")[0].split("/").filter(Boolean);
  return ["godesi.com", ...parts].join(" › ");
}

function searchThumbSrc(url: string): string | null {
  if (/\.svg(?:$|[?#])/i.test(url)) {
    const isHosted =
      url.startsWith("/") ||
      url.startsWith(`${siteUrl()}/`) ||
      url.includes(".public.blob.vercel-storage.com");
    return isHosted ? url : null;
  }
  return thumbImage(url, 384);
}

function Group({ title, hits }: { title: string; hits: SiteSearchHit[] }) {
  if (!hits.length) return null;
  return (
    <Card className="border-indigo-100/90 shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <h2 className="text-xs font-black uppercase tracking-wider text-indigo-700">
          {title}
        </h2>
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
          {hits.length} on GoDesi
        </span>
      </div>
      <ul className="mt-1 divide-y divide-slate-100">
        {hits.map((hit) => {
          const isExternal = /^https?:\/\//i.test(hit.href);
          const thumbSrc = hit.imageUrl ? searchThumbSrc(hit.imageUrl) : null;
          const linkClass =
            "text-lg font-bold leading-snug text-[#1a0dab] hover:underline";
          return (
            <li
              key={`${hit.badge}-${hit.href}-${hit.title}`}
              className="flex items-start justify-between gap-3.5 py-3.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {isExternal ? (
                    <a
                      href={hit.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      {hit.title}
                    </a>
                  ) : (
                    <Link href={hit.href} className={linkClass}>
                      {hit.title}
                    </Link>
                  )}
                  {hit.sponsored ? (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-800">
                      Sponsored
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 truncate text-xs font-medium text-emerald-700">
                  {displayBreadcrumb(hit.href)}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {hit.subtitle}
                </p>
                {hit.description ? (
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-700">
                    {hit.description}
                  </p>
                ) : null}
              </div>
              {thumbSrc ? (
                isExternal ? (
                  <a
                    href={hit.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0"
                    tabIndex={-1}
                    aria-hidden
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbSrc}
                      alt=""
                      loading="lazy"
                      className="h-20 w-20 rounded-xl border border-slate-200 object-cover shadow-sm sm:h-24 sm:w-24"
                    />
                  </a>
                ) : (
                  <Link
                    href={hit.href}
                    className="shrink-0"
                    tabIndex={-1}
                    aria-hidden
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbSrc}
                      alt=""
                      loading="lazy"
                      className="h-20 w-20 rounded-xl border border-slate-200 object-cover shadow-sm sm:h-24 sm:w-24"
                    />
                  </Link>
                )
              ) : null}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export default async function FindPage({
  searchParams,
}: {
  searchParams: { q?: string; city?: string };
}) {
  const q = searchParams.q?.trim() ?? "";
  const results = await siteSearch(q, searchParams.city);
  const showWeb = q.length >= 2 && results.total < WEB_RESULTS_BELOW;
  if (showWeb) {
    await recordSearchMiss({
      query: q,
      city: searchParams.city,
      page: "find",
      results: results.total,
    });
  }

  return (
    <div className="flex gap-6">
      <div className="min-w-0 flex-1 space-y-4">
        <section
          className={`rounded-3xl bg-gradient-to-r ${gradientFor("indigo")} px-5 py-7 text-white sm:px-8`}
        >
          <h1 className="text-3xl font-black">Search Godesi 🔍</h1>
          <p className="mt-1 text-white/90">
            Businesses, wedding vendors, events, property, rooms, items, temples and
            open requirements — all in one place.
          </p>
        </section>

        <Card>
          <form className="grid gap-3 sm:grid-cols-[1fr_200px_auto]">
            <input
              name="q"
              defaultValue={q}
              placeholder="What are you looking for? e.g. photographer"
              className={inputClass}
              aria-label="Search Godesi"
            />
            <input
              name="city"
              defaultValue={searchParams.city ?? ""}
              placeholder="City (optional)"
              className={inputClass}
              aria-label="City"
            />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Search
            </button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((item) => (
              <Link
                key={item}
                href={`/find?q=${encodeURIComponent(item)}`}
                className="rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                {item}
              </Link>
            ))}
          </div>
        </Card>

        {q.length < 2 ? (
          <EmptyState title="Type at least two letters to search everything on Godesi." />
        ) : results.total === 0 ? (
          <EmptyState
            title={`Nothing found for “${q}”.`}
            body="See what Google found below, try a shorter word, or browse the categories."
          />
        ) : (
          <>
            <p className="text-sm text-slate-500">
              {results.total} result{results.total === 1 ? "" : "s"} for “{q}”
            </p>
            <Group title="Godesi pages" hits={results.pages} />
            <Group title="Businesses & professionals" hits={results.businesses} />
            <Group title="Events" hits={results.events} />
            <Group title="Venues" hits={results.venues} />
            <Group title="Members" hits={results.members} />
            <Group title="Property, rooms & items" hits={results.listings} />
            <Group title="Temples & places of worship" hits={results.worship} />
            <Group title="Open requirements" hits={results.leads} />
            <Group title="Categories" hits={results.categories} />
            <Group title="Recommended links" hits={results.resources} />
          </>
        )}
        {q.length >= 2 ? (
          <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-amber-50/70">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-black text-slate-900">
                  Need help finding the right match for “{q}”?
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Share your city, budget, and specific needs — post a free
                  service request and get matched with local South Asian
                  providers.
                </p>
              </div>
              <Link
                href={`/leads/new?q=${encodeURIComponent(q)}${searchParams.city ? `&city=${encodeURIComponent(searchParams.city)}` : ""}`}
                className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
              >
                Request a Service →
              </Link>
            </div>
          </Card>
        ) : null}
        {showWeb ? (
          <GoogleWebResults
            query={[q, searchParams.city].filter(Boolean).join(" ")}
          />
        ) : null}
      </div>

      <aside className="hidden w-[260px] shrink-0 space-y-4 lg:order-first lg:block">
        <SidebarBanners />
      </aside>
    </div>
  );
}

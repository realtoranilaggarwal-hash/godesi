import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { gradientFor } from "@/lib/categories";
import {
  WEDDING_GROUPS,
  WEDDING_SLUG,
  weddingServiceName,
  weddingServiceSlug,
} from "@/lib/wedding";
import {
  featuredWeddingVendors,
  weddingCities,
  weddingServiceCounts,
  weddingVendors,
} from "@/lib/weddingQueries";
import { VendorCard } from "@/components/VendorCard";
import { WeddingCategoriesSidebar } from "@/components/WeddingCategoriesSidebar";
import { CategoryTree } from "@/components/CategoryTree";
import { categoryPickerGroups } from "@/components/CategoryNav";
import { RecommendedLinks } from "@/components/RecommendedLinks";
import { InlineBanner, SidebarBanners } from "@/components/Banners";
import { DjsWikiCard } from "@/components/DjsWikiPromo";
import { HiringChecklist, NeedHelpBox } from "@/components/NeedHelp";
import { Card, EmptyState, LinkButton, inputClass } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Wedding services marketplace",
  description:
    "Wedding planners, photographers, makeup and mehndi artists, DJs, caterers, decorators, mandap, venues, pandits and invitations — compare desi vendors, packages, photos and reviews, then chat on WhatsApp.",
};

const RATINGS = [
  { value: "", label: "Any rating" },
  { value: "4", label: "4★ & up" },
  { value: "3", label: "3★ & up" },
];

const BUDGETS = [
  { value: "", label: "Any budget" },
  { value: "500", label: "Up to 500" },
  { value: "1000", label: "Up to 1,000" },
  { value: "2500", label: "Up to 2,500" },
  { value: "5000", label: "Up to 5,000" },
  { value: "10000", label: "Up to 10,000" },
];

export default async function WeddingPage({
  searchParams,
}: {
  searchParams: {
    city?: string;
    service?: string;
    rating?: string;
    budget?: string;
    q?: string;
  };
}) {
  const { city, service, rating, budget, q } = searchParams;

  const [vendors, featured, requirements, serviceCounts, cities, categories] =
    await Promise.all([
      weddingVendors({
        service,
        city,
        q,
        minRating: rating ? Number(rating) : undefined,
        budget: budget ? Number(budget) : undefined,
      }),
      featuredWeddingVendors(8),
      db.lead.findMany({
        where: {
          status: "OPEN",
          category: { contains: "wedding", mode: "insensitive" },
        },
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { id: true, title: true, city: true, eventDate: true },
      }),
      weddingServiceCounts(city),
      weddingCities(40, service),
      categoryPickerGroups(),
    ]);

  const serviceCountsRecord = Object.fromEntries(serviceCounts);
  const activeName = service ? weddingServiceName(service) : undefined;

  return (
    <div className="flex gap-5">
      <div className="min-w-0 flex-1 space-y-5">
        <section
          className={`rounded-2xl bg-gradient-to-r ${gradientFor("rose")} px-4 py-4 text-white sm:px-6 sm:py-5`}
        >
          <h1 className="text-xl font-black sm:text-2xl">
            Wedding services 💐
          </h1>
          <p className="mt-1 max-w-xl text-xs text-white/90 sm:text-sm">
            Planners, photographers, makeup and mehndi artists, DJs, dhol,
            caterers, decorators, mandap, venues, pandits, cars and invitations
            — see photos, packages and prices, then message the vendor on
            WhatsApp.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton href="/wedding/requirements/new" variant="secondary">
              Post your wedding requirement
            </LinkButton>
            <Link
              href="/dashboard/profile?category=events-wedding"
              className="rounded-xl border border-white/70 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 sm:text-sm"
            >
              Add your wedding business
            </Link>
          </div>
          <Link
            href="/wedding/vendors"
            className="mt-2 inline-block text-xs font-bold text-white underline sm:text-sm"
          >
            Wedding vendor? List free — first 50 get Premium free for 6 months →
          </Link>
        </section>

        {/* Mobile/tablet collapsible wedding categories (desktop shows them in the left sidebar) */}
        <details className="rounded-xl border border-rose-200 bg-white p-3 shadow-sm lg:hidden">
          <summary className="cursor-pointer text-sm font-black text-rose-950">
            💐 Browse wedding services
            {activeName ? ` · ${activeName}` : ""}
          </summary>
          <div className="mt-2">
            <WeddingCategoriesSidebar
              activeService={service}
              city={city}
              counts={serviceCountsRecord}
            />
          </div>
        </details>

        {/* Say what you need, get quotes back — the shortest route for a couple
            who does not want to browse vendor by vendor. */}
        <Card className="border-rose-200 bg-gradient-to-br from-rose-50 via-white to-amber-50">
          <h2 className="text-center text-lg font-black text-slate-900">
            Express your wedding needs and explore everything you want 💐
          </h2>
          <form
            action="/wedding/requirements/new"
            className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-center"
          >
            <input
              name="city"
              defaultValue={city ?? ""}
              placeholder="City, state"
              aria-label="Your city"
              className={`${inputClass} sm:w-52`}
            />
            <select
              name="service"
              defaultValue={service ?? ""}
              aria-label="Service you need"
              className={`${inputClass} sm:w-64`}
            >
              <option value="">Enter a service</option>
              {WEDDING_GROUPS.map((group) => (
                <optgroup key={group.title} label={group.title}>
                  {group.items.map((item) => (
                    <option key={item} value={weddingServiceSlug(item)}>
                      {item}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
            >
              Get quotes
            </button>
          </form>
          <p className="mt-2 text-center text-xs text-slate-500">
            e.g. wedding decorators, wedding florists &amp; decor, wedding
            invitations
          </p>
        </Card>

        {featured.length ? (
          <section aria-label="Featured wedding vendors">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-black text-slate-900">
                ⭐ Featured vendors
              </h2>
              <Link
                href="/pricing"
                className="text-sm font-semibold text-rose-600 hover:underline"
              >
                Feature your business →
              </Link>
            </div>
            <div className="no-scrollbar mt-2.5 flex gap-3 overflow-x-auto pb-2">
              {featured.map((vendor) => (
                <div key={vendor.id} className="w-44 shrink-0 sm:w-48">
                  <VendorCard vendor={vendor} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <DjsWikiCard />

        <Card>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="Vendor or keyword"
              aria-label="Search wedding vendors"
              className={inputClass}
            />
            <input
              name="city"
              defaultValue={city ?? ""}
              placeholder="City"
              aria-label="City"
              className={inputClass}
            />
            <select
              name="service"
              defaultValue={service ?? ""}
              aria-label="Service"
              className={inputClass}
            >
              <option value="">All wedding services</option>
              {WEDDING_GROUPS.map((group) => (
                <optgroup key={group.title} label={group.title}>
                  {group.items.map((item) => (
                    <option key={item} value={weddingServiceSlug(item)}>
                      {item}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <select
              name="budget"
              defaultValue={budget ?? ""}
              aria-label="Budget"
              className={inputClass}
            >
              {BUDGETS.map((option) => (
                <option key={option.label} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                name="rating"
                defaultValue={rating ?? ""}
                aria-label="Rating"
                className={inputClass}
              >
                {RATINGS.map((option) => (
                  <option key={option.label} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Search
              </button>
            </div>
          </form>
        </Card>

        <div
          id="vendors"
          className="flex scroll-mt-36 flex-wrap items-baseline justify-between gap-2"
        >
          <h2 className="text-base font-black text-slate-900 sm:text-lg">
            {activeName ?? "All wedding vendors"}
            {city ? ` in ${city}` : ""}
            <span className="ml-2 text-xs font-semibold text-slate-500 sm:text-sm">
              {vendors.length} listed
            </span>
          </h2>
          {service || city || rating || budget || q ? (
            <Link
              href="/wedding"
              className="text-xs font-semibold text-slate-500 hover:underline sm:text-sm"
            >
              Clear filters
            </Link>
          ) : null}
        </div>

        {vendors.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {vendors.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <EmptyState
              title="No vendors here yet"
              body="Are you a wedding vendor? List your services free, add your photos and packages, and start receiving shaadi enquiries on WhatsApp."
            />
            {city && service ? (
              <div className="text-center">
                <Link
                  href={`/wedding?service=${service}#vendors`}
                  className="inline-block rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  See all {activeName ?? "vendors"} in every city →
                </Link>
              </div>
            ) : null}
          </div>
        )}

        <section className="rounded-2xl border border-rose-200 bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-lg font-black text-slate-900">
              💍 Wedding requirements from couples
            </h2>
            <Link
              href="/wedding/requirements"
              className="text-sm font-semibold text-rose-600 hover:underline"
            >
              See all requirements →
            </Link>
          </div>
          {requirements.length ? (
            <ul className="mt-3 space-y-2">
              {requirements.map((lead) => (
                <li key={lead.id} className="text-sm text-slate-700">
                  <Link
                    href="/wedding/requirements"
                    className="font-semibold hover:text-rose-600"
                  >
                    {lead.title}
                  </Link>{" "}
                  <span className="text-slate-500">
                    · {lead.city}
                    {lead.eventDate
                      ? ` · ${lead.eventDate.toLocaleDateString()}`
                      : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-600">
              No open requirements right now — post yours and vendors will reach
              out.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <LinkButton href="/wedding/requirements/new">
              Post your wedding requirement
            </LinkButton>
            <Link
              href="/dashboard/profile?category=events-wedding"
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold hover:bg-slate-50"
            >
              Add your wedding business
            </Link>
          </div>
        </section>

        {cities.length ? (
          <section aria-label="Wedding vendors by city">
            <h2 className="text-lg font-black text-slate-900">
              Vendors by city
            </h2>
            <div className="mt-2 grid grid-cols-2 gap-1 text-sm sm:grid-cols-3 lg:grid-cols-4">
              {cities.map((row) => (
                <Link
                  key={`${row.city}-${row.state ?? ""}`}
                  href={`/wedding?city=${encodeURIComponent(row.city)}${
                    service ? `&service=${service}` : ""
                  }`}
                  className="truncate text-slate-600 hover:text-rose-600 hover:underline"
                >
                  {row.city}
                  {row.state ? `, ${row.state}` : ""} · {row.count}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <RecommendedLinks
          categorySlug={service ?? WEDDING_SLUG}
          title="Recommended wedding links"
        />

        <HiringChecklist />

        <InlineBanner />
      </div>

      <aside className="hidden w-[260px] shrink-0 space-y-4 lg:order-first lg:block">
        <WeddingCategoriesSidebar
          activeService={service}
          city={city}
          counts={serviceCountsRecord}
        />
        <CategoryTree groups={categories} />
        <NeedHelpBox />
        <SidebarBanners showCategories={false} />
      </aside>
    </div>
  );
}

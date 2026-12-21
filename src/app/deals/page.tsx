import type { Metadata } from "next";
import Link from "next/link";
import { siteUrl } from "@/lib/format";
import { dealDetails, cachedLiveDeals } from "@/lib/deals";
import { cachedLiveStoreOffers } from "@/lib/storeOffers";
import { DealOfTheDay } from "@/components/DealOfTheDay";
import { FeaturedOfferBar } from "@/components/FeaturedOfferBar";
import { DealCard } from "@/components/DealCard";
import { StoreOfferCard } from "@/components/StoreOfferCard";
import { TemuPicks } from "@/components/TemuPicks";
import { EbayFeaturedDeals } from "@/components/EbayFeaturedDeals";
import {
  AmazonBusinessCardDeal,
  NewYearPartyAmazonDeal,
} from "@/components/AmazonBusinessCardDeal";
import { MuseAiDeal } from "@/components/MuseAiDeal";
import { RakutenCashback } from "@/components/RakutenCashback";
import { EmptyState, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Deals & offers from desi businesses",
  description:
    "Discounts, promo codes and festival offers from Indian and South Asian businesses on GoDesi — caterers, salons, DJs, grocers and more.",
  alternates: { canonical: `${siteUrl()}/deals` },
};

export default async function DealsPage({
  searchParams,
}: {
  searchParams: { category?: string };
}) {
  const [all, storeOffers] = await Promise.all([
    cachedLiveDeals({ take: 200 }),
    cachedLiveStoreOffers(12, true),
  ]);
  // Only categories that have an offer running get a chip.
  const categories = Array.from(
    new Map(
      all.flatMap((deal) =>
        deal.business.categorySlug && deal.business.categoryRef
          ? [
              [
                deal.business.categorySlug,
                {
                  slug: deal.business.categorySlug,
                  ...deal.business.categoryRef,
                },
              ] as const,
            ]
          : [],
      ),
    ).values(),
  );
  const active = categories.find((c) => c.slug === searchParams.category);
  const deals = active
    ? all.filter((deal) => deal.business.categorySlug === active.slug)
    : all;
  const snackSweetsDeals = all.filter(
    (deal) =>
      deal.business.categorySlug === "food-catering" ||
      deal.business.subcategoryRef?.name.toLowerCase().includes("sweet") ||
      deal.business.subcategoryRef?.name.toLowerCase().includes("snack"),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">🏷️ Deals &amp; offers</h1>
          <p className="text-sm text-slate-600">
            Offers posted by the businesses themselves — mention GoDesi or use
            the code when you contact them.
          </p>
        </div>
        <LinkButton href="/dashboard/deals">
          Post a deal for your business
        </LinkButton>
      </div>

      <section
        aria-label="Indian sweets, snacks and food deals status"
        className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-slate-800"
      >
        <h2 className="font-bold text-slate-900">
          🍬 Indian Sweets, Snacks &amp; Food Catering Deals
        </h2>
        {snackSweetsDeals.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
            {snackSweetsDeals.map((deal) => (
              <li key={deal.id}>
                <strong>{deal.business.name}</strong>: {deal.title}
                {deal.code ? ` (Code: ${deal.code})` : ""}
                {deal.expiresAt
                  ? ` — valid through ${new Date(deal.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
                  : ""}
                .
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-slate-700">
            No Indian sweet shop or snack-specific discount promotion is
            currently running on GoDesi.com. Listed sweet shops (such as Real
            Usha Sweets &amp; Snacks) set their own pricing and bulk/event
            tasting offers directly via WhatsApp, UberEats, DoorDash, or
            Grubhub.{" "}
            <Link
              href="/categories/food-catering-sweet-shops"
              className="font-semibold text-indigo-700 underline"
            >
              Browse Indian Sweet Shops
            </Link>{" "}
            ·{" "}
            <Link
              href="/guide/order-indian-sweets-snacks-online-usa"
              className="font-semibold text-indigo-700 underline"
            >
              How to order Indian sweets &amp; snacks online
            </Link>{" "}
            ·{" "}
            <Link
              href="/leads/new?category=food-catering"
              className="font-semibold text-indigo-700 underline"
            >
              Request a bulk quote (no signup)
            </Link>
            .
          </p>
        )}
      </section>

      <section id="special" className="scroll-mt-40 space-y-2">
        <h2 className="text-xl font-bold">🔥 This month&apos;s special</h2>
        <FeaturedOfferBar className="rounded-2xl py-3 shadow-sm" />
      </section>

      {active ? null : <MuseAiDeal />}

      {active ? null : <AmazonBusinessCardDeal />}

      {active ? null : <NewYearPartyAmazonDeal />}

      {active ? null : <EbayFeaturedDeals />}

      {active ? null : <DealOfTheDay />}

      {active ? null : <TemuPicks />}

      {active ? null : <RakutenCashback />}

      {categories.length > 1 ? (
        <div className="flex flex-wrap gap-1.5 text-xs">
          <Link
            href="/deals"
            className={`rounded-full border px-3 py-1 font-semibold ${!active ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}
          >
            All
          </Link>
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/deals?category=${category.slug}`}
              className={`rounded-full border px-3 py-1 font-semibold ${active?.slug === category.slug ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}
            >
              {category.icon} {category.name}
            </Link>
          ))}
        </div>
      ) : null}

      {deals.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {deals.map((deal) => (
            <DealCard
              key={deal.id}
              title={deal.title}
              details={dealDetails(deal)}
              code={deal.code}
              linkUrl={deal.linkUrl}
              expiresAt={deal.expiresAt}
                    goldPriceCents={deal.goldPriceCents}
                    goldPriceUpdatedAt={deal.goldPriceUpdatedAt}
                    imageUrl={deal.imageUrl}
              business={{
                slug: deal.business.slug,
                name: deal.business.name,
                city: deal.business.city,
                logoUrl: deal.business.logoUrl,
                icon: deal.business.categoryRef?.icon,
                categorySlug: deal.business.categorySlug,
                line:
                  deal.business.subcategoryRef?.name ??
                  deal.business.categoryRef?.name,
              }}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={active ? `No ${active.name} deals right now` : "No deals yet"}
          body="Run a business? Post the first offer — it's free and shows on your card too."
          action={<LinkButton href="/dashboard/deals">Post a deal</LinkButton>}
        />
      )}

      {storeOffers.length ? (
        <section className="space-y-3 border-t border-slate-200 pt-5">
          <div>
            <h2 className="text-lg font-bold">🛒 Online store deals</h2>
            <p className="text-xs text-slate-600">
              Coupons and sales from online stores, not GoDesi businesses. These
              are paid links: GoDesi may earn a commission when you buy, at no
              extra cost to you. Terms, prices and stock are set by each store.{" "}
              <Link
                href="/shop"
                className="font-semibold text-indigo-700 underline"
              >
                More in the shop
              </Link>
              .
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {storeOffers.map((offer) => (
              <StoreOfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

import Link from "next/link";
import { featuredBusinesses, searchBusinesses } from "@/lib/businesses";
import { BusinessTile } from "@/components/BusinessTile";
import { PLANS } from "@/lib/plans";

/** Six to a row, up to three rows, so a full strip still fits above the fold. */
const ROW = 4;
const MAX_SLOTS = ROW * 3;

/** An unsold slot sells itself rather than leaving a hole in the row. */
function SlotForSale({
  index,
  total,
  city,
}: {
  index: number;
  total: number;
  city?: string;
}) {
  const pro = PLANS.PRO;
  const card =
    "flex flex-col justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-rose-500 to-fuchsia-600 p-3 text-white transition hover:brightness-110";

  if (!city) {
    return (
      <Link href="/pricing" className={card}>
        <span className="text-[10px] font-bold uppercase tracking-widest text-white/80">
          Slot {index} of {total} · open
        </span>
        <span className="mt-1 text-base font-black leading-tight">
          Show your business here
        </span>
        <span className="mt-1 text-xs text-white/90">
          ₹{pro.priceInr} / ${pro.priceUsd.toFixed(2)} a month — your photo at
          the top of the home page.
        </span>
        <span className="mt-2 text-xs font-bold underline">Take this spot →</span>
      </Link>
    );
  }

  // The whole card opens /pricing; the media kit link sits above that layer.
  return (
    <div className={`relative ${card}`}>
      <span className="text-[10px] font-bold uppercase tracking-widest text-white/80">
        Slot {index} of {total} · open
      </span>
      <Link
        href="/pricing"
        className="mt-1 text-base font-black leading-tight after:absolute after:inset-0 after:rounded-2xl"
      >
        This spot can be yours
      </Link>
      <span className="mt-1 text-xs text-white/90">
        Featured in {city} from ${pro.priceUsd.toFixed(2)}/mo — your photo at
        the top of every {city} page.
      </span>
      <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold">
        <span className="underline">Take this spot →</span>
        <Link
          href="/media-kit"
          className="relative z-10 text-white/85 underline hover:text-white"
        >
          Media kit
        </Link>
      </span>
    </div>
  );
}

/**
 * Paid listings lead the strip. Until the slots sell, cards a member has
 * claimed run as a free spotlight and the rest of the row is offered for sale.
 * An unclaimed card seeded from public data is never spotlighted — nobody has
 * asked to be promoted, and it would read as a paid placement.
 */
export async function FeaturedStrip({
  categorySlugs,
  city,
  cities,
  title = "Featured businesses",
  maxCols = 4,
}: {
  categorySlugs?: string[];
  /** City name shown in the for-sale copy. */
  city?: string;
  /** Every spelling of that city, so cards match it exactly. */
  cities?: string[];
  title?: string;
  /** Cap desktop columns when flanked by wide side rails. */
  maxCols?: 2 | 4;
}) {
  const businesses = (
    await featuredBusinesses(categorySlugs, MAX_SLOTS, { city, cities })
  ).slice(0, MAX_SLOTS);

  // Members whose cards can hold the strip up while the slots are unsold.
  const claimed = (
    await searchBusinesses({
      categorySlugs,
      city,
      cities,
      claimedOnly: true,
      take: MAX_SLOTS * 2,
    })
  ).filter((row) => !businesses.some((paid) => paid.id === row.id));

  /**
   * Three full rows whenever there are members to fill them, rounded to whole
   * rows so the grid never ends ragged — and one slot always left for sale.
   * Short of members it shrinks, rather than showing a wall of empty ads, but
   * never below one row: a city with no members still offers its spots.
   */
  const total = Math.min(
    Math.max(
      Math.ceil((businesses.length + claimed.length + 1) / ROW) * ROW,
      ROW,
    ),
    MAX_SLOTS,
  );

  const fillers = claimed.slice(0, Math.max(total - businesses.length - 1, 0));

  const forSale = Math.max(total - businesses.length - fillers.length, 0);
  const pro = PLANS.PRO;

  return (
    <section aria-label={title}>
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900">⭐ {title}</h2>
          <p className="text-xs text-slate-500">
            Sponsored placements — paid business partners shown here and above
            standard directory listings.
          </p>
        </div>
        <Link
          href="/pricing"
          className="text-sm font-semibold text-rose-600 hover:underline"
        >
          Feature your business here →
        </Link>
      </div>

      <div
        className={`mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 ${
          maxCols === 2 ? "" : "lg:grid-cols-3 xl:grid-cols-4"
        }`}
      >
        {businesses.map((business) => (
          <BusinessTile key={business.id} business={business} premium />
        ))}

        {fillers.map((business, index) => (
          <div key={business.id} className="flex flex-col">
            <div className="flex-1">
              <BusinessTile business={business} />
            </div>
            <Link
              href="/pricing"
              className="mt-1 block text-center text-[10px] font-semibold text-slate-400 hover:text-rose-600"
            >
              Free spotlight · slot {businesses.length + index + 1} of {total} —
              take it from{" "}
              {city
                ? `$${pro.priceUsd.toFixed(2)}/mo`
                : `₹${pro.priceInr} / $${pro.priceUsd.toFixed(2)} a month`}{" "}
              →
            </Link>
          </div>
        ))}

        {Array.from({ length: forSale }).map((_, index) => (
          <SlotForSale
            key={`for-sale-${index}`}
            index={businesses.length + fillers.length + index + 1}
            total={total}
            city={city}
          />
        ))}
      </div>
    </section>
  );
}

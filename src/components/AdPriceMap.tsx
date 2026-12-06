import type { BannerSlot } from "@prisma/client";
import Link from "next/link";
import { AD_PLACEMENTS, formatAdPrice } from "@/lib/ads";
import type { Currency } from "@/lib/currency";
import { Card } from "@/components/ui";

const FILLER = "rounded bg-slate-200";

/** One placement on the mock page: its name and monthly price, linking to its own page. */
function Spot({
  slot,
  currency,
  className = "",
}: {
  slot: BannerSlot;
  currency: Currency;
  className?: string;
}) {
  const placement = AD_PLACEMENTS[slot];
  const href =
    slot === "WALL" ? "/walloffame" : `/advertise/where/${slot.toLowerCase()}`;

  return (
    <Link
      href={href}
      title={`${placement.name}: ${placement.size.width} × ${placement.size.height}`}
      className={`group flex flex-col items-center justify-center rounded-md border-2 border-dashed border-indigo-300 bg-indigo-50 px-1 py-0.5 text-center leading-tight text-indigo-900 transition hover:border-solid hover:border-indigo-600 hover:bg-indigo-600 hover:text-white ${className}`}
    >
      <span className="text-[10px] font-semibold sm:text-xs">
        {placement.name}
      </span>
      <span className="text-xs font-extrabold sm:text-base">
        {formatAdPrice(placement, currency).replace(/\.00$/, "")}
        <span className="text-[10px] font-semibold opacity-80 sm:text-xs">
          {slot === "WALL" ? "/brick" : "/mo"}
        </span>
      </span>
    </Link>
  );
}

/**
 * Every bookable banner drawn where it sits on a GoDesi page, with its price,
 * so an advertiser can compare all spots at a glance and click through to one.
 */
export function AdPriceMap({ currency }: { currency: Currency }) {
  return (
    <Card id="price-map">
      <h2 className="text-lg font-bold">Every banner spot and its price</h2>
      <p className="mt-1 text-sm text-slate-600">
        Each box sits where the banner shows on GoDesi. Click one to see its
        views, clicks and the pages it runs on, then book it.
      </p>

      <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-start">
        <div className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white p-2 shadow-sm">
          <div className="mb-2 flex items-center gap-1 px-1">
            <span className="h-2 w-2 rounded-full bg-rose-300" />
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            <span className="ml-2 truncate text-[10px] text-slate-400">
              godesi.com — desktop
            </span>
          </div>
          <Spot slot="SKIN" currency={currency} className="min-h-9" />
          <div className={`${FILLER} mt-1.5 h-5`} />

          <div className="mt-1.5 flex gap-1.5">
            <div className="min-w-0 flex-[3] space-y-1.5">
              <div className={`${FILLER} h-14`} />
              <div className={`${FILLER} h-10`} />
              <div className="rounded-md bg-slate-50 p-1">
                <div className="flex gap-1.5">
                  <Spot slot="LEADERBOARD" currency={currency} className="min-h-12 flex-[3]" />
                  <Spot slot="FULLBANNER" currency={currency} className="min-h-12 flex-[2]" />
                </div>
                <p className="mt-0.5 text-center text-[10px] text-slate-500">
                  These two take turns in the same spot
                </p>
              </div>
              <div className={`${FILLER} h-14`} />
              <div className={`${FILLER} h-10`} />
              <div className={`${FILLER} h-14`} />
            </div>

            <div className="min-w-0 flex-[1.3] space-y-1.5">
              <Spot slot="SIDEBAR" currency={currency} className="min-h-20" />
              <Spot slot="HALFPAGE" currency={currency} className="min-h-32" />
              <Spot slot="SKYSCRAPER" currency={currency} className="mx-auto min-h-36 w-3/5" />
            </div>
          </div>

          <div className="mt-1.5 rounded-md bg-slate-100 p-1.5">
            <p className="mb-1 text-center text-[10px] font-semibold text-slate-500">
              Footer of every page
            </p>
            <Spot slot="HEADER" currency={currency} className="mx-auto min-h-12 w-11/12" />
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-4 sm:flex-row md:w-44 md:flex-col">
          <div className="mx-auto w-44 rounded-3xl border-4 border-slate-300 bg-white p-2 shadow-sm">
            <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-slate-300" />
            <p className="mb-1 text-center text-[10px] text-slate-400">phone</p>
            <div className="space-y-1.5">
              <div className={`${FILLER} h-8`} />
              <Spot slot="MOBILE" currency={currency} className="min-h-12" />
              <div className={`${FILLER} h-10`} />
              <p className="pt-1 text-center text-[10px] font-semibold text-slate-500">
                Wall of Fame page
              </p>
              <div className="grid grid-cols-3 gap-1">
                <div className={`${FILLER} h-6`} />
                <Spot slot="WALL" currency={currency} className="col-span-2 min-h-12" />
                <div className={`${FILLER} h-6`} />
                <div className={`${FILLER} h-6`} />
                <div className={`${FILLER} h-6`} />
              </div>
            </div>
          </div>

          <div className="mx-auto w-44 rounded-xl border border-slate-300 bg-white p-2 shadow-sm">
            <p className="mb-1 text-center text-[10px] font-semibold text-slate-500">
              Astrology pages
            </p>
            <div className="flex gap-1.5">
              <Spot slot="ASTRO" currency={currency} className="min-h-28 w-1/2" />
              <div className="flex-1 space-y-1.5">
                <div className={`${FILLER} h-8`} />
                <div className={`${FILLER} h-8`} />
                <div className={`${FILLER} h-8`} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

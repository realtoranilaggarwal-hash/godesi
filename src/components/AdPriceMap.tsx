import type { BannerSlot } from "@prisma/client";
import Link from "next/link";
import { AD_PLACEMENTS, formatAdPrice } from "@/lib/ads";
import type { Currency } from "@/lib/currency";
import { Card } from "@/components/ui";

const FILLER = "rounded bg-slate-200";

function Spot({
  slot,
  currency,
  className = "",
  scaled = true,
}: {
  slot: BannerSlot;
  currency: Currency;
  className?: string;
  /** Draw the box at the banner's real width-to-height ratio. */
  scaled?: boolean;
}) {
  const placement = AD_PLACEMENTS[slot];
  const href =
    slot === "WALL" ? "/walloffame" : `/advertise/where/${slot.toLowerCase()}`;
  const { width, height } = placement.size;

  return (
    <Link
      href={href}
      title={`${placement.name}: ${width} × ${height}`}
      style={scaled ? { aspectRatio: `${width} / ${height}` } : undefined}
      className={`flex flex-wrap content-center items-center justify-center gap-x-1 overflow-hidden rounded border-2 border-dashed border-indigo-300 bg-indigo-50 px-0.5 text-center leading-tight text-indigo-900 transition hover:border-solid hover:border-indigo-600 hover:bg-indigo-600 hover:text-white ${className}`}
    >
      <span className="whitespace-nowrap text-[9px] font-semibold sm:text-[11px]">
        {slot === "WALL" ? "Brick" : placement.name}
      </span>
      <span className="whitespace-nowrap text-[10px] font-extrabold sm:text-xs">
        {formatAdPrice(placement, currency).replace(/\.00$/, "")}
        <span className="font-semibold opacity-80">
          {slot === "WALL" ? "/brick" : "/mo"}
        </span>
      </span>
    </Link>
  );
}

function Browser({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-300 bg-white p-2 shadow-sm">
      <div className="mb-2 flex items-center gap-1 px-1">
        <span className="h-2 w-2 rounded-full bg-rose-300" />
        <span className="h-2 w-2 rounded-full bg-amber-300" />
        <span className="h-2 w-2 rounded-full bg-emerald-300" />
        <span className="ml-2 truncate text-[10px] text-slate-400">
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}

/**
 * Every bookable banner drawn where it sits on a GoDesi page, at its real
 * shape and size relative to the page, with its price, so an advertiser can
 * compare all spots at a glance and click through to one.
 */
export function AdPriceMap({ currency }: { currency: Currency }) {
  return (
    <Card id="price-map">
      <h2 className="text-lg font-bold">Every banner spot and its price</h2>
      <p className="mt-1 text-sm text-slate-600">
        Each box is drawn to scale where the banner shows on GoDesi. Click one
        to see its views, clicks and the pages it runs on, then book it.
      </p>

      <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-start">
        <div className="min-w-0 flex-1 space-y-4 overflow-x-auto">
          <p className="text-[11px] text-slate-500 lg:hidden">
            Swipe sideways to see the whole page →
          </p>
          <div className="min-w-[560px]">
            <Browser label="godesi.com — desktop, every page">
              <div className={`${FILLER} h-2`} />
              <div className="mt-1.5 flex items-center gap-1.5">
                <div className={`${FILLER} h-6 w-[9%]`} />
                <div className={`${FILLER} h-5 w-[14%]`} />
                <Spot
                  slot="SKIN"
                  currency={currency}
                  scaled={false}
                  className="h-6 flex-1"
                />
                <div className={`${FILLER} h-6 w-[16%]`} />
              </div>
              <div className={`${FILLER} mt-1.5 h-3`} />
              <div className={`${FILLER} mt-1 h-2`} />

              <div className="mt-2 flex gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className={`${FILLER} h-16`} />
                  <div className={`${FILLER} h-10`} />
                  <div className="rounded-md bg-slate-50 p-1">
                    <Spot
                      slot="LEADERBOARD"
                      currency={currency}
                      className="mx-auto w-[66%]"
                    />
                    <p className="my-0.5 text-center text-[10px] text-slate-500">
                      or, taking turns in the same spot
                    </p>
                    <Spot
                      slot="FULLBANNER"
                      currency={currency}
                      className="mx-auto w-[42%]"
                    />
                  </div>
                  <div className={`${FILLER} h-16`} />
                  <div className={`${FILLER} h-10`} />
                  <div className={`${FILLER} flex-1`} />
                </div>

                <div className="w-[19%] shrink-0 space-y-1.5">
                  <Spot slot="MOBILE" currency={currency} className="w-full" />
                  <Spot slot="SIDEBAR" currency={currency} className="w-full" />
                  <Spot
                    slot="HALFPAGE"
                    currency={currency}
                    className="w-full"
                  />
                  <Spot
                    slot="SKYSCRAPER"
                    currency={currency}
                    className="w-[48%]"
                  />
                </div>
              </div>

              <div className="mt-2 rounded-md bg-slate-100 p-1.5">
                <p className="mb-1 text-center text-[10px] font-semibold text-slate-500">
                  Footer of every page
                </p>
                <Spot
                  slot="HEADER"
                  currency={currency}
                  className="mx-auto w-[67%]"
                />
              </div>
            </Browser>
          </div>

          <div className="min-w-[560px]">
            <Browser label="godesi.com/astrology — desktop">
              <div className={`${FILLER} h-5`} />
              <div className="mt-1.5 flex gap-2">
                <div className="w-[16%] shrink-0 space-y-1">
                  <Spot slot="ASTRO" currency={currency} className="w-full" />
                  <div className={`${FILLER} h-5`} />
                  <div className={`${FILLER} h-5`} />
                </div>
                <div className="flex-1 space-y-1.5">
                  <div className={`${FILLER} h-8`} />
                  <div className={`${FILLER} h-8`} />
                </div>
                <div className="w-[19%] shrink-0 space-y-1.5">
                  <div className={`${FILLER} h-8`} />
                  <div className={`${FILLER} h-8`} />
                </div>
              </div>
            </Browser>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-4 sm:flex-row md:w-48 md:flex-col">
          <div className="mx-auto w-44 rounded-3xl border-4 border-slate-300 bg-white p-2 shadow-sm">
            <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-slate-300" />
            <p className="mb-1 text-center text-[10px] text-slate-400">phone</p>
            <div className="space-y-1.5">
              <div className={`${FILLER} h-8`} />
              <div className={`${FILLER} h-14`} />
              <Spot
                slot="MOBILE"
                currency={currency}
                className="mx-auto w-[82%]"
              />
              <div className={`${FILLER} h-14`} />
              <div className={`${FILLER} h-8`} />
            </div>
          </div>

          <div className="mx-auto w-48 rounded-xl border border-slate-300 bg-white p-2 shadow-sm">
            <p className="mb-1 text-center text-[10px] font-semibold text-slate-500">
              Wall of Fame page
            </p>
            <div className="grid grid-cols-3 gap-1">
              {Array.from({ length: 8 }, (_, i) =>
                i === 4 ? (
                  <Spot
                    key={i}
                    slot="WALL"
                    currency={currency}
                    className="w-full"
                  />
                ) : (
                  <div
                    key={i}
                    className={FILLER}
                    style={{ aspectRatio: "160 / 100" }}
                  />
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

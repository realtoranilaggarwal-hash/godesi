import Link from "next/link";
import { PLANS } from "@/lib/plans";
import {
  AD_PLACEMENTS,
  bannerViewsPer100Usd,
  lowestCpmPlacement,
  lowestPackCpmUsd,
} from "@/lib/ads";

/** What a featured membership buys, shown on /pricing and the media kit. */
export function FeaturedPackagePitch({
  onMediaKit = false,
}: {
  /** On the media kit itself, skip the links back to it. */
  onMediaKit?: boolean;
}) {
  const pro = PLANS.PRO;
  const featured = PLANS.PREMIUM;
  const views = bannerViewsPer100Usd();
  const smallBanner = AD_PLACEMENTS.MOBILE;
  const lowest = lowestCpmPlacement();

  return (
    <section className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 p-5">
      <p className="text-xs font-bold uppercase tracking-widest text-amber-700">
        Featured membership
      </p>
      <h2 className="mt-1 text-xl font-black text-slate-900">
        ⭐ Your business in the featured boxes, everywhere on GoDesi
      </h2>
      <ul className="mt-3 grid gap-1.5 text-sm text-slate-700 sm:grid-cols-2">
        <li>🏠 The featured box on the home page</li>
        <li>📂 The featured strip on your category pages</li>
        <li>🔎 The featured strip on search results</li>
        <li>📍 The &quot;Featured in&quot; box on every city page you list in</li>
        <li>
          ⚡ Goes live as soon as you pay — from ${pro.priceUsd.toFixed(2)}/mo
          (Pro) or ${featured.priceUsd}/mo (Featured)
        </li>
      </ul>
      <p className="mt-3 text-sm text-slate-700">
        📱 Want more reach? Add a Small banner (${smallBanner.priceUsd}/mo,
        booked separately) and it also runs free on 25+ of our other websites.
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-900">
        Reach up to {views.toLocaleString("en-US")} banner views per $100
        across GoDesi and our partner sites
        {onMediaKit ? (
          "."
        ) : (
          <>
            {" "}—{" "}
            <Link href="/media-kit" className="text-rose-700 underline">
              see the media kit
            </Link>
            .
          </>
        )}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Based on {lowest.name} bricks (${lowest.priceUsd} each, about $
        {lowest.cpmUsd.toFixed(2)} per 1,000 views). Banner view packs start at
        ${lowestPackCpmUsd().toFixed(2)} per 1,000 views; rates vary by
        placement —{" "}
        <Link href="/advertise" className="underline">
          see every placement and price
        </Link>
        .
      </p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
        <Link
          href="/pricing"
          className="rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 px-4 py-2 text-white hover:opacity-90"
        >
          Get featured
        </Link>
        <Link
          href={onMediaKit ? "/advertise" : "/media-kit"}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-slate-700 hover:bg-slate-50"
        >
          {onMediaKit ? "Banner prices" : "Media kit"}
        </Link>
      </div>
    </section>
  );
}

import Link from "next/link";
import { nyeIsOn, partnerPackages } from "@/lib/partnerPackage";
import { findMarketingProduct } from "@/lib/marketingShop";

const AI_VIDEO = findMarketingProduct("ai-video-10s");

/** Year-end partner package (until Dec 31) and the $50 AI video, shown on /pricing and /upgrade. */
export function YearEndSpecial() {
  const { starter } = partnerPackages();
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {nyeIsOn() ? (
        <Link
          href="/advertise/proposal"
          className="block rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50 to-rose-50 p-4 hover:border-amber-500"
        >
          <p className="text-xs font-bold uppercase tracking-widest text-amber-800">Special until Dec 31</p>
          <p className="mt-1 text-lg font-black text-slate-900">
            {starter.name} — ${starter.priceUsd}
          </p>
          <p className="mt-1 text-sm text-slate-700">{starter.description}</p>
          <span className="mt-3 inline-block rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white">
            See the package →
          </span>
        </Link>
      ) : null}
      {AI_VIDEO ? (
        <Link
          href="/marketing-shop?cat=video"
          className="block rounded-2xl border border-indigo-200 bg-indigo-50 p-4 hover:border-indigo-400"
        >
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-700">New · AI video</p>
          <p className="mt-1 text-lg font-black text-slate-900">
            🎬 {AI_VIDEO.name} — ${AI_VIDEO.priceUsd}
          </p>
          <p className="mt-1 text-sm text-slate-700">{AI_VIDEO.blurb}</p>
          <span className="mt-3 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">
            Order a video →
          </span>
        </Link>
      ) : null}
    </div>
  );
}

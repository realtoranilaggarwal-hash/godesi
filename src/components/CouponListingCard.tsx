import Link from "next/link";
import type { CouponListing } from "@prisma/client";
import { couponCategory, couponMoney } from "@/lib/couponShared";
import { expiryLabel } from "@/lib/dealFormat";

export function CouponListingCard({ listing }: { listing: CouponListing }) {
  const category = couponCategory(listing.category);
  const free = listing.priceMinor === 0;
  const left = listing.quantity - listing.sold;
  const ends = expiryLabel(listing.expiresAt);
  return (
    <div className="flex h-full min-w-0 flex-col gap-2 rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/50 p-4">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700">
          {category?.icon ?? "🎟️"} {listing.brand}
        </span>
        <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-slate-600">
          {listing.kind === "VOUCHER" ? "Business voucher" : listing.kind === "RESALE" ? "Member resale" : "Free code"}
        </span>
      </div>
      <Link href={`/coupons/${listing.id}`} className="font-bold leading-snug hover:text-indigo-700">
        {listing.title}
      </Link>
      <div className="flex items-baseline gap-2">
        <span className="text-xl font-extrabold text-emerald-700">
          {free ? "Free" : couponMoney(listing.priceMinor, listing.currency)}
        </span>
        {listing.faceValueMinor > listing.priceMinor ? (
          <span className="text-xs text-slate-500">
            worth <s>{couponMoney(listing.faceValueMinor, listing.currency)}</s>
          </span>
        ) : null}
      </div>
      <p className="text-xs text-slate-500">
        {left > 1 ? `${left} left` : "Last one"}
        {ends ? ` · ${ends}` : ""}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-1 text-sm">
        <Link href={`/coupons/${listing.id}`} className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700">
          {free ? "Get code" : "Buy"}
        </Link>
        {listing.linkUrl ? (
          <a href={listing.linkUrl} target="_blank" rel="noopener nofollow" className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">
            Visit website
          </a>
        ) : null}
      </div>
    </div>
  );
}

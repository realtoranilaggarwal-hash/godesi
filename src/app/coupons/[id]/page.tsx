import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { buyCouponAction, setCouponListingStatusAction } from "@/app/actions/couponMarket";
import {
  COUPON_FEE_PERCENT,
  COUPON_HOLD_DAYS,
  couponCategory,
  couponMoney,
  listingOpen,
} from "@/lib/couponMarket";
import { expiryLabel } from "@/lib/dealFormat";
import { Card } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export const dynamic = "force-dynamic";

const load = cache((id: string) =>
  db.couponListing.findUnique({
    where: { id },
    include: {
      seller: { select: { id: true, name: true, username: true } },
      business: { select: { slug: true, name: true } },
    },
  }),
);

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const listing = await load(params.id);
  if (!listing || listing.status === "REMOVED") return { title: "Coupon not found" };
  return {
    title: `${listing.title} — ${listing.brand} coupon`,
    description: listing.details ?? `${listing.brand} coupon on GoDesi.`,
  };
}

const ERRORS: Record<string, string> = {
  closed: "This coupon is sold out, paused or expired.",
  own: "This is your own coupon.",
  cancelled: "Payment cancelled. You weren't charged.",
  stripe_unavailable: "Card payments are down for a moment. Please try again soon.",
};

export default async function CouponPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string; posted?: string };
}) {
  const [listing, user] = await Promise.all([load(params.id), getCurrentUser()]);
  if (!listing || listing.status === "REMOVED") notFound();
  const mine = user?.id === listing.sellerId;
  const open = listingOpen(listing);
  const free = listing.priceMinor === 0;
  const category = couponCategory(listing.category);
  const ends = expiryLabel(listing.expiresAt);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/coupons" className="text-sm font-semibold text-indigo-700 hover:underline">
        ← All coupons
      </Link>
      {searchParams.posted ? (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
          Your coupon is live on godesi.com/coupons. Share this page to sell it faster.
        </p>
      ) : null}
      {searchParams.error && ERRORS[searchParams.error] ? (
        <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900">{ERRORS[searchParams.error]}</p>
      ) : null}
      <Card className="space-y-3">
        {listing.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.imageUrl} alt="" className="max-h-64 w-full rounded-xl object-cover" />
        ) : null}
        <p className="text-sm font-semibold text-slate-600">
          {category?.icon ?? "🎟️"} {listing.brand} ·{" "}
          {listing.kind === "VOUCHER" ? "Business voucher" : listing.kind === "RESALE" ? "Resold by a member" : "Free code"}
        </p>
        <h1 className="text-2xl font-bold">{listing.title}</h1>
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-extrabold text-emerald-700">
            {free ? "Free" : couponMoney(listing.priceMinor, listing.currency)}
          </span>
          {listing.faceValueMinor > listing.priceMinor ? (
            <span className="text-sm text-slate-500">
              worth {couponMoney(listing.faceValueMinor, listing.currency)}
            </span>
          ) : null}
        </div>
        {listing.details ? <p className="whitespace-pre-line text-sm text-slate-700">{listing.details}</p> : null}
        <p className="text-xs text-slate-500">
          {listing.quantity - listing.sold} of {listing.quantity} left{ends ? ` · ${ends}` : ""} · Posted by{" "}
          {listing.business ? (
            <Link href={`/business/${listing.business.slug}`} className="underline">{listing.business.name}</Link>
          ) : (
            listing.seller.name
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {open && !mine ? (
            <form action={buyCouponAction}>
              <input type="hidden" name="listingId" value={listing.id} />
              <SubmitButton pendingLabel="One moment...">
                {free ? "Get the code" : `Buy for ${couponMoney(listing.priceMinor, listing.currency)}`}
              </SubmitButton>
            </form>
          ) : null}
          {!open ? <p className="font-semibold text-rose-700">No longer available.</p> : null}
          {listing.linkUrl ? (
            <a href={listing.linkUrl} target="_blank" rel="noopener nofollow" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Visit {listing.brand}&apos;s website
            </a>
          ) : null}
        </div>
        {!free ? (
          <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            🛡️ Pay by card on GoDesi. The code shows right after payment and is emailed to you. If it
            doesn&apos;t work, report it within {COUPON_HOLD_DAYS} days under My coupons. GoDesi
            checks it and refunds you when the code really doesn&apos;t work. No refunds for a change of mind. {listing.kind === "RESALE" ? "Store terms still apply; some stores limit transfers." : ""}
          </p>
        ) : null}
      </Card>
      {mine || (user && isStaff(user)) ? (
        <Card className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">
            {mine
              ? `Your listing. You get ${couponMoney(listing.priceMinor - Math.round((listing.priceMinor * COUPON_FEE_PERCENT) / 100), listing.currency)} per sale.`
              : "Staff"}
          </span>
          {mine ? (
            <form action={setCouponListingStatusAction}>
              <input type="hidden" name="listingId" value={listing.id} />
              <input type="hidden" name="status" value={listing.status === "ACTIVE" ? "PAUSED" : "ACTIVE"} />
              <button className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold">
                {listing.status === "ACTIVE" ? "Pause" : "Resume"}
              </button>
            </form>
          ) : null}
          <form action={setCouponListingStatusAction}>
            <input type="hidden" name="listingId" value={listing.id} />
            <input type="hidden" name="status" value="REMOVED" />
            <button className="rounded-lg border border-rose-300 px-3 py-1.5 font-semibold text-rose-700">Remove</button>
          </form>
        </Card>
      ) : null}
    </div>
  );
}

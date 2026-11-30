import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card } from "@/components/ui";
import { CouponListingForm } from "@/components/forms/CouponListingForm";
import { COUPON_FEE_PERCENT, COUPON_HOLD_DAYS } from "@/lib/couponMarket";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sell or share a coupon", robots: { index: false } };

export default async function SellCouponPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/coupons/sell");
  const business = await db.business.findUnique({ where: { ownerId: user.id }, select: { name: true } });
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">🎟️ Sell or share a coupon</h1>
        <p className="text-sm text-slate-600">
          Buyers pay by card on GoDesi. You get the price minus GoDesi&apos;s {COUPON_FEE_PERCENT}% fee,
          paid {COUPON_HOLD_DAYS} days after the sale if the buyer reports no problem. Free coupons cost nothing.
        </p>
      </div>
      <Card>
        <CouponListingForm businessName={business?.name ?? null} />
      </Card>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { adminCouponSaleAction } from "@/app/actions/couponMarket";
import { couponMoney, payoutDue } from "@/lib/couponMarket";
import { Card } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Coupon sales" };

export default async function CouponSalesAdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin/coupon-sales");
  if (user.role !== "ADMIN") notFound();
  const sales = await db.couponSale.findMany({
    where: { priceMinor: { gt: 0 }, status: { in: ["PAID", "REPORTED"] }, payoutSentAt: null },
    include: {
      buyer: { select: { name: true, email: true } },
      listing: { include: { seller: { select: { name: true, email: true, stripeAccountId: true } } } },
    },
    orderBy: [{ status: "desc" }, { paidAt: "asc" }],
    take: 300,
  });
  const now = new Date();
  const btn = "rounded-lg border px-2 py-1 text-xs font-semibold";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Coupon sales</h1>
      <p className="text-sm text-slate-600">
        Reported sales first, then payouts owed. Pay the seller once the date passes, then tap Paid out. Refund only before paying out.
      </p>
      {sales.length ? (
        sales.map((s) => {
          const due = payoutDue(s);
          return (
            <Card key={s.id} className="space-y-1 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/coupons/${s.listingId}`} className="font-bold">{s.listing.title}</Link>
                <span className={s.status === "REPORTED" ? "font-semibold text-rose-700" : due && due <= now ? "font-semibold text-emerald-700" : "text-slate-500"}>
                  {s.status === "REPORTED" ? "Reported" : due && due <= now ? "Payout due" : `Hold until ${due?.toDateString()}`}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {s.listing.kind} · paid {couponMoney(s.priceMinor, s.currency)} · seller gets {couponMoney(s.payoutMinor, s.currency)} ·
                seller {s.listing.seller.name} ({s.listing.seller.email}){s.listing.seller.stripeAccountId ? " · Stripe connected" : ""} ·
                buyer {s.buyer.name} ({s.buyer.email})
              </p>
              {s.reportNote ? <p className="text-xs text-rose-700">Report: {s.reportNote}</p> : null}
              <div className="flex flex-wrap gap-2">
                {(["paid-out", "refund", "dismiss"] as const)
                  .filter((op) => (op === "paid-out" ? s.status === "PAID" && !!due && due <= now : op === "dismiss" ? s.status === "REPORTED" : true))
                  .map((op) => (
                    <form key={op} action={adminCouponSaleAction}>
                      <input type="hidden" name="saleId" value={s.id} />
                      <input type="hidden" name="op" value={op} />
                      <button className={`${btn} ${op === "refund" ? "border-rose-300 text-rose-700" : "border-slate-300"}`}>
                        {op === "paid-out" ? "Paid out" : op === "refund" ? "Refund buyer" : "Dismiss report"}
                      </button>
                    </form>
                  ))}
              </div>
            </Card>
          );
        })
      ) : (
        <p className="text-sm text-slate-600">Nothing owed or reported.</p>
      )}
    </div>
  );
}

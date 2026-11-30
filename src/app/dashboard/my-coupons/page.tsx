import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { reportCouponSaleAction, setCouponListingStatusAction } from "@/app/actions/couponMarket";
import { COUPON_HOLD_DAYS, codeForBuyer, couponMoney, payoutDue } from "@/lib/couponMarket";
import { Card, EmptyState, LinkButton, inputClass } from "@/components/ui";
import { CopyButton } from "@/components/CopyButton";
import { RedeemVoucherForm } from "@/components/forms/RedeemVoucherForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My coupons" };

export default async function MyCouponsPage({ searchParams }: { searchParams: { got?: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/my-coupons");
  const [purchases, listings, voucherListings] = await Promise.all([
    db.couponSale.findMany({
      where: { buyerId: user.id, status: { in: ["PAID", "REPORTED", "REFUNDED", "AWAITING_PAYMENT"] } },
      include: { listing: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    db.couponListing.findMany({
      where: { sellerId: user.id, status: { not: "REMOVED" } },
      include: { sales: { where: { status: { in: ["PAID", "REPORTED"] } }, include: { buyer: { select: { name: true } } }, orderBy: { paidAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
    db.couponListing.count({ where: { sellerId: user.id, kind: "VOUCHER" } }),
  ]);
  const owned = purchases.filter((p) => p.status !== "AWAITING_PAYMENT" || p.id === searchParams.got);
  const qrs = new Map(
    await Promise.all(
      owned
        .filter((p) => p.status === "PAID" && p.listing.kind === "VOUCHER")
        .map(async (p) => [p.id, await QRCode.toDataURL(p.voucherCode, { margin: 1, width: 160 })] as const),
    ),
  );
  const sellsVouchers = voucherListings > 0;
  const now = new Date();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-2xl font-bold">🎟️ My coupons</h1>
        <div className="flex gap-2">
          <LinkButton href="/coupons" variant="secondary">Browse coupons</LinkButton>
          <LinkButton href="/coupons/sell">Sell or share one</LinkButton>
        </div>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Coupons I got</h2>
        {owned.length ? (
          owned.map((p) => {
            const code = codeForBuyer(p.listing, p);
            const canReport = p.status === "PAID" && p.priceMinor > 0 && !p.payoutSentAt && (payoutDue(p) ?? now) > now;
            return (
              <Card key={p.id} className={`space-y-2 ${p.id === searchParams.got ? "ring-2 ring-emerald-500" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link href={`/coupons/${p.listingId}`} className="font-bold hover:text-indigo-700">{p.listing.title}</Link>
                    <p className="text-xs text-slate-500">
                      {p.listing.brand} · {p.priceMinor ? couponMoney(p.priceMinor, p.currency) : "Free"}
                      {p.listing.expiresAt ? ` · use by ${p.listing.expiresAt.toDateString()}` : ""}
                    </p>
                  </div>
                  {p.status === "REPORTED" ? <span className="text-xs font-semibold text-amber-700">Reported, GoDesi is checking</span> : null}
                  {p.status === "REFUNDED" ? <span className="text-xs font-semibold text-slate-500">Refunded</span> : null}
                  {p.redeemedAt ? <span className="text-xs font-semibold text-slate-500">Used {p.redeemedAt.toDateString()}</span> : null}
                </div>
                {p.status === "AWAITING_PAYMENT" ? (
                  <p className="text-sm text-slate-600">Payment is going through. Refresh in a few seconds to see your code.</p>
                ) : p.status !== "REFUNDED" ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-lg border border-dashed border-slate-400 bg-white px-3 py-1.5 font-mono text-lg font-bold tracking-wider">{code}</span>
                    <CopyButton value={code} />
                    {qrs.get(p.id) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={qrs.get(p.id)} alt={`QR code ${code}`} width={96} height={96} />
                    ) : null}
                    {p.listing.linkUrl ? (
                      <a href={p.listing.linkUrl} target="_blank" rel="noopener nofollow" className="text-sm font-semibold text-indigo-700 underline">Use it on their website</a>
                    ) : null}
                  </div>
                ) : null}
                {canReport ? (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-slate-500">Code not working?</summary>
                    <form action={reportCouponSaleAction} className="mt-2 flex flex-wrap gap-2">
                      <input type="hidden" name="saleId" value={p.id} />
                      <input name="note" maxLength={500} placeholder="What happened?" className={`${inputClass} max-w-sm`} />
                      <button className="rounded-lg border border-rose-300 px-3 py-1.5 font-semibold text-rose-700">Report for a refund</button>
                    </form>
                  </details>
                ) : null}
              </Card>
            );
          })
        ) : (
          <EmptyState title="No coupons yet" body="Free codes and coupons you buy show up here." action={<LinkButton href="/coupons">Browse coupons</LinkButton>} />
        )}
      </section>

      {sellsVouchers ? (
        <Card className="space-y-2">
          <h2 className="text-lg font-bold">Customer at the counter?</h2>
          <p className="text-sm text-slate-600">Type their GoDesi voucher code to check it and mark it used.</p>
          <RedeemVoucherForm />
        </Card>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Coupons I&apos;m selling</h2>
        <p className="text-xs text-slate-500">
          You&apos;re paid your share {COUPON_HOLD_DAYS} days after each sale if the buyer reports no problem.
          Connect Stripe under Payouts to get it by bank transfer.
        </p>
        {listings.length ? (
          listings.map((l) => (
            <Card key={l.id} className="space-y-1 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/coupons/${l.id}`} className="font-bold hover:text-indigo-700">{l.title}</Link>
                <form action={setCouponListingStatusAction}>
                  <input type="hidden" name="listingId" value={l.id} />
                  <input type="hidden" name="status" value={l.status === "ACTIVE" ? "PAUSED" : "ACTIVE"} />
                  <button className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold">{l.status === "ACTIVE" ? "Pause" : "Resume"}</button>
                </form>
              </div>
              <p className="text-xs text-slate-500">
                {l.sold} of {l.quantity} {l.priceMinor ? "sold" : "claimed"} · {l.priceMinor ? couponMoney(l.priceMinor, l.currency) : "Free"} · {l.status.toLowerCase()}
              </p>
              {l.sales.length && l.priceMinor ? (
                <ul className="text-xs text-slate-600">
                  {l.sales.slice(0, 20).map((s) => (
                    <li key={s.id}>
                      {s.buyer.name} · you get {couponMoney(s.payoutMinor, s.currency)} ·{" "}
                      {s.status === "REPORTED" ? "buyer reported a problem" : s.payoutSentAt ? "paid to you" : `due ${payoutDue(s)?.toDateString()}`}
                      {l.kind === "VOUCHER" ? ` · ${s.voucherCode}${s.redeemedAt ? " (used)" : ""}` : ""}
                    </li>
                  ))}
                </ul>
              ) : null}
            </Card>
          ))
        ) : (
          <p className="text-sm text-slate-600">Nothing listed yet.</p>
        )}
      </section>
    </div>
  );
}

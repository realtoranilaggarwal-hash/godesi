import { randomBytes } from "crypto";
import type { CouponListing, CouponSale } from "@prisma/client";
import { db } from "@/lib/db";
import { emailEnabled, escapeHtml, sendEmail, shell } from "@/lib/email";
import { siteUrl } from "@/lib/format";
import { notify } from "@/lib/notifications";
import { getStripe, stripeEnabled } from "@/lib/stripe";

export * from "@/lib/couponShared";
import { COUPON_HOLD_DAYS, COUPON_FEE_PERCENT, couponMoney } from "@/lib/couponShared";

/** e.g. GD-7KQ4-M2XP: no 0/O/1/I so it reads cleanly at a counter. */
export function newVoucherCode() {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  return `GD-${chars.slice(0, 4).join("")}-${chars.slice(4).join("")}`;
}

export function listingOpen(listing: Pick<CouponListing, "status" | "sold" | "quantity" | "expiresAt">, now = new Date()) {
  return (
    listing.status === "ACTIVE" &&
    listing.sold < listing.quantity &&
    (!listing.expiresAt || listing.expiresAt > now)
  );
}

/** What the buyer uses: GoDesi's voucher for business vouchers, the seller's code otherwise. */
export function codeForBuyer(listing: Pick<CouponListing, "kind" | "code">, sale: Pick<CouponSale, "voucherCode">) {
  return listing.kind === "VOUCHER" ? sale.voucherCode : (listing.code ?? sale.voucherCode);
}

export function payoutDue(sale: Pick<CouponSale, "paidAt">) {
  return sale.paidAt
    ? new Date(sale.paidAt.getTime() + COUPON_HOLD_DAYS * 86_400_000)
    : null;
}

/** Takes one unit of stock; false when the listing sold out or closed meanwhile. */
export async function takeCouponStock(listingId: string) {
  const taken = await db.$executeRaw`
    UPDATE "CouponListing" SET "sold" = "sold" + 1, "updatedAt" = now()
    WHERE "id" = ${listingId} AND "status" = 'ACTIVE' AND "sold" < "quantity"
      AND ("expiresAt" IS NULL OR "expiresAt" > now())`;
  return taken > 0;
}

/** Emails and notifies buyer and seller once a sale is paid or claimed. */
export async function announceCouponSale(saleId: string) {
  const sale = await db.couponSale.findUnique({
    where: { id: saleId },
    include: {
      buyer: { select: { id: true, email: true, name: true } },
      listing: { include: { seller: { select: { id: true, email: true, name: true } } } },
    },
  });
  if (!sale) return;
  const { listing, buyer } = sale;
  const code = codeForBuyer(listing, sale);
  const link = `${siteUrl()}/dashboard/my-coupons`;
  const free = sale.priceMinor === 0;
  const title = escapeHtml(listing.title);
  const brand = escapeHtml(listing.brand);
  const buyerName = escapeHtml(buyer.name);

  await notify({
    userId: buyer.id,
    title: `Your coupon: ${listing.title}`,
    body: `Code ${code}. It's saved under My coupons.`,
    href: "/dashboard/my-coupons",
  });
  await notify({
    userId: listing.sellerId,
    title: free ? `Someone claimed "${listing.title}"` : `Sold: ${listing.title} for ${couponMoney(sale.priceMinor, sale.currency)}`,
    body: free
      ? `${buyer.name} claimed your free coupon.`
      : `You get ${couponMoney(sale.payoutMinor, sale.currency)} after the ${COUPON_HOLD_DAYS}-day check period.`,
    href: "/dashboard/my-coupons",
  });
  if (!emailEnabled()) return;
  if (buyer.email) {
    await sendEmail({
      to: buyer.email,
      subject: `Your coupon from ${listing.brand}: ${code}`,
      html: shell(
        "Your coupon",
        `<p><b>${title}</b> from <b>${brand}</b></p>
<p style="font-size:22px;font-weight:700;letter-spacing:2px">${code}</p>
<p><a href="${link}">Open My coupons</a> to show the QR code at the counter.</p>
${listing.details ? `<p>${escapeHtml(listing.details)}</p>` : ""}
${listing.expiresAt ? `<p>Use by ${listing.expiresAt.toDateString()}.</p>` : ""}
${listing.linkUrl ? `<p><a href="${escapeHtml(listing.linkUrl)}">Use it on ${brand}'s website</a></p>` : ""}
${free ? "" : `<p>Code not working? Report it within ${COUPON_HOLD_DAYS} days under <a href="${link}">My coupons</a> for a refund.</p>`}`,
      ),
    });
  }
  if (!free && listing.seller.email) {
    await sendEmail({
      to: listing.seller.email,
      subject: `You sold a coupon: ${listing.title}`,
      html: shell(
        "Coupon sold",
        `<p>${buyerName} bought <b>${title}</b> for ${couponMoney(sale.priceMinor, sale.currency)}.</p>
<p>Your share after GoDesi's ${COUPON_FEE_PERCENT}% fee: <b>${couponMoney(sale.payoutMinor, sale.currency)}</b>, paid after the ${COUPON_HOLD_DAYS}-day check period if the buyer reports no problem.</p>
${listing.kind === "VOUCHER" ? `<p>When they visit, enter their code <b>${sale.voucherCode}</b> under <a href="${link}">My coupons</a> to mark it used.</p>` : ""}`,
      ),
    });
  }
}

/** Stripe webhook: marks the sale paid, or refunds it if the last unit went meanwhile. */
export async function confirmCouponSale({
  saleId,
  sessionId,
  paymentIntentId,
}: {
  saleId: string;
  sessionId: string;
  paymentIntentId: string | null;
}) {
  const sale = await db.couponSale.findUnique({ where: { id: saleId } });
  if (!sale || sale.status !== "AWAITING_PAYMENT") return;
  const claimed = await db.couponSale.updateMany({
    where: { id: saleId, status: "AWAITING_PAYMENT", stripeSessionId: null },
    data: { stripeSessionId: sessionId, paymentIntentId },
  });
  if (!claimed.count) return;
  if (!(await takeCouponStock(sale.listingId))) {
    if (stripeEnabled() && paymentIntentId) {
      await getStripe().refunds.create(
        { payment_intent: paymentIntentId },
        { idempotencyKey: `coupon-soldout-${saleId}` },
      );
    }
    await db.couponSale.update({ where: { id: saleId }, data: { status: "REFUNDED" } });
    await notify({
      userId: sale.buyerId,
      title: "That coupon sold out",
      body: "Someone bought the last one first, so your payment was refunded in full.",
      href: "/coupons",
    });
    return;
  }
  await db.couponSale.update({
    where: { id: saleId },
    data: { status: "PAID", paidAt: new Date() },
  });
  await announceCouponSale(saleId);
}

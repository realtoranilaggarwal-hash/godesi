"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { CouponListingKind } from "@prisma/client";
import { getCurrentUser, isStaff, requireStaff, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/format";
import { fieldError, type ActionState } from "@/lib/actions";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import {
  COUPON_CATEGORIES,
  COUPON_HOLD_DAYS,
  COUPON_MAX_PRICE_MINOR,
  announceCouponSale,
  couponFee,
  listingOpen,
  newVoucherCode,
  payoutDue,
  takeCouponStock,
} from "@/lib/couponMarket";

const KINDS: CouponListingKind[] = ["VOUCHER", "RESALE", "GIVEAWAY"];

function text(formData: FormData, key: string, max: number) {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

function dollarsToMinor(raw: string) {
  if (!raw) return 0;
  const n = Number(raw.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}

function httpUrl(raw: string) {
  if (!raw) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function createCouponListingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let id: string;
  try {
    const user = await requireUser();
    const kind = text(formData, "kind", 20) as CouponListingKind;
    if (!KINDS.includes(kind)) return { error: "Pick what kind of coupon this is." };
    const business = await db.business.findUnique({
      where: { ownerId: user.id },
      select: { id: true, name: true, websiteUrl: true },
    });
    if (kind === "VOUCHER" && !business)
      return { error: "Vouchers are for your own business. Make your free business profile first." };

    const title = text(formData, "title", 90);
    const brand = kind === "VOUCHER" ? business!.name : text(formData, "brand", 60);
    const details = text(formData, "details", 800) || null;
    const category = text(formData, "category", 20);
    const code = text(formData, "code", 60) || null;
    const faceValueMinor = dollarsToMinor(text(formData, "faceValue", 12));
    const priceMinor = kind === "GIVEAWAY" ? 0 : dollarsToMinor(text(formData, "price", 12));
    const quantity = kind === "RESALE" ? 1 : Math.floor(Number(text(formData, "quantity", 6) || "1"));
    const linkRaw = text(formData, "linkUrl", 300) || (kind === "VOUCHER" ? business!.websiteUrl ?? "" : "");
    const linkUrl = httpUrl(linkRaw);
    const imageUrl = httpUrl(text(formData, "imageUrl", 500));
    const expiresRaw = text(formData, "expiresAt", 10);
    const expiresAt = expiresRaw ? new Date(`${expiresRaw}T23:59:59-05:00`) : null;

    if (title.length < 4) return { error: "Give the coupon a short headline." };
    if (brand.length < 2) return { error: "Which store or business is the coupon for?" };
    if (!COUPON_CATEGORIES.some((c) => c.slug === category)) return { error: "Pick a category." };
    if (Number.isNaN(faceValueMinor) || Number.isNaN(priceMinor)) return { error: "Enter prices as numbers, like 40 or 12.50." };
    if (kind !== "GIVEAWAY" && priceMinor < 100) return { error: "The selling price must be at least $1." };
    if (priceMinor > COUPON_MAX_PRICE_MINOR) return { error: "Coupons on GoDesi sell for $500 or less." };
    if (faceValueMinor && priceMinor > faceValueMinor) return { error: "The price can't be more than the coupon is worth." };
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) return { error: "How many can people buy? 1 to 500." };
    if (linkRaw && !linkUrl) return { error: "That website link doesn't look right." };
    if (expiresAt && (Number.isNaN(expiresAt.getTime()) || expiresAt < new Date())) return { error: "The last day must be in the future." };
    if (kind !== "VOUCHER" && !code) return { error: "Enter the coupon code or gift-card number the buyer will use." };
    if (kind === "RESALE" && formData.get("ownsIt") !== "on")
      return { error: "Please confirm you own this coupon and it can be passed on." };

    const listing = await db.couponListing.create({
      data: {
        sellerId: user.id,
        businessId: kind === "VOUCHER" ? business!.id : null,
        kind,
        brand,
        title,
        details,
        category,
        code: kind === "VOUCHER" ? null : code,
        faceValueMinor,
        priceMinor,
        quantity,
        linkUrl,
        imageUrl,
        expiresAt,
      },
    });
    id = listing.id;
  } catch (error) {
    return fieldError(error);
  }
  revalidatePath("/coupons");
  redirect(`/coupons/${id}?posted=1`);
}

/** Paid coupons go to Stripe checkout; free ones are claimed on the spot. */
export async function buyCouponAction(formData: FormData): Promise<void> {
  const id = String(formData.get("listingId") ?? "");
  const back = `/coupons/${id}`;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);
  const listing = await db.couponListing.findUnique({ where: { id } });
  if (!listing || !listingOpen(listing)) redirect(`${back}?error=closed`);
  if (listing.sellerId === user.id) redirect(`${back}?error=own`);

  if (listing.priceMinor === 0) {
    const already = await db.couponSale.findFirst({
      where: { listingId: id, buyerId: user.id, status: "PAID" },
      select: { id: true },
    });
    if (already) redirect(`/dashboard/my-coupons?got=${already.id}`);
    if (!(await takeCouponStock(id))) redirect(`${back}?error=closed`);
    const sale = await db.couponSale.create({
      data: {
        listingId: id,
        buyerId: user.id,
        priceMinor: 0,
        feeMinor: 0,
        payoutMinor: 0,
        currency: listing.currency,
        status: "PAID",
        paidAt: new Date(),
        voucherCode: newVoucherCode(),
      },
    });
    await announceCouponSale(sale.id);
    redirect(`/dashboard/my-coupons?got=${sale.id}`);
  }

  if (!stripeEnabled()) redirect(`${back}?error=stripe_unavailable`);
  const { feeMinor, payoutMinor } = couponFee(listing.priceMinor);
  const sale = await db.couponSale.create({
    data: {
      listingId: id,
      buyerId: user.id,
      priceMinor: listing.priceMinor,
      feeMinor,
      payoutMinor,
      currency: listing.currency,
      voucherCode: newVoucherCode(),
    },
  });
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user.id,
    metadata: { kind: "coupon", couponSaleId: sale.id, userId: user.id },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: listing.currency.toLowerCase(),
          unit_amount: listing.priceMinor,
          product_data: {
            name: `${listing.title} (${listing.brand} coupon)`,
            description: `Sold on GoDesi by a ${listing.kind === "VOUCHER" ? "business" : "member"}. Report a problem within ${COUPON_HOLD_DAYS} days for a refund.`,
          },
        },
      },
    ],
    success_url: `${siteUrl()}/dashboard/my-coupons?got=${sale.id}`,
    cancel_url: `${siteUrl()}${back}?error=cancelled`,
  });
  if (!session.url) redirect(`${back}?error=stripe_unavailable`);
  redirect(session.url);
}

export async function setCouponListingStatusAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("listingId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (status !== "ACTIVE" && status !== "PAUSED" && status !== "REMOVED") return;
  await db.couponListing.updateMany({
    where: {
      id,
      ...(status === "REMOVED" && isStaff(user) ? {} : { sellerId: user.id, status: { not: "REMOVED" } }),
    },
    data: { status },
  });
  revalidatePath("/coupons");
  revalidatePath("/dashboard/my-coupons");
}

/** Business marks a customer's GoDesi voucher as used at the counter. */
export async function redeemVoucherAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const code = text(formData, "code", 20).toUpperCase().replace(/\s+/g, "");
    const sale = await db.couponSale.findUnique({
      where: { voucherCode: code },
      include: { listing: true, buyer: { select: { name: true } } },
    });
    if (!sale || sale.listing.sellerId !== user.id || sale.listing.kind !== "VOUCHER")
      return { error: "No voucher with that code was sold by you." };
    if (sale.status !== "PAID") return { error: "That voucher isn't valid: it was refunded, or the buyer reported a problem." };
    if (sale.redeemedAt)
      return { error: `Already used on ${sale.redeemedAt.toDateString()}.` };
    const used = await db.couponSale.updateMany({
      where: { id: sale.id, status: "PAID", redeemedAt: null },
      data: { redeemedAt: new Date() },
    });
    if (!used.count) return { error: "Already used." };
    revalidatePath("/dashboard/my-coupons");
    return { success: `Marked used: ${sale.listing.title} for ${sale.buyer.name}.` };
  } catch (error) {
    return fieldError(error);
  }
}

/** Buyer says the code didn't work; GoDesi holds the seller's payout and reviews it. */
export async function reportCouponSaleAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(formData.get("saleId") ?? "");
  const note = text(formData, "note", 500) || "Code did not work";
  await db.couponSale.updateMany({
    where: {
      id,
      buyerId: user.id,
      status: "PAID",
      payoutSentAt: null,
      priceMinor: { gt: 0 },
      paidAt: { gt: new Date(Date.now() - COUPON_HOLD_DAYS * 86_400_000) },
    },
    data: { status: "REPORTED", reportedAt: new Date(), reportNote: note },
  });
  revalidatePath("/dashboard/my-coupons");
  revalidatePath("/admin/coupon-sales");
}

export async function adminCouponSaleAction(formData: FormData): Promise<void> {
  const staff = await requireStaff();
  if (staff.role !== "ADMIN") throw new Error("FORBIDDEN");
  const id = String(formData.get("saleId") ?? "");
  const op = String(formData.get("op") ?? "");
  const sale = await db.couponSale.findUnique({ where: { id } });
  if (!sale) return;
  const due = payoutDue(sale);
  if (op === "paid-out" && sale.status === "PAID" && due && due <= new Date()) {
    await db.couponSale.update({ where: { id }, data: { payoutSentAt: new Date() } });
  } else if (op === "dismiss" && sale.status === "REPORTED") {
    await db.couponSale.update({ where: { id }, data: { status: "PAID" } });
  } else if (op === "refund" && (sale.status === "REPORTED" || sale.status === "PAID") && !sale.payoutSentAt) {
    if (sale.paymentIntentId && stripeEnabled()) {
      await getStripe().refunds.create(
        { payment_intent: sale.paymentIntentId },
        { idempotencyKey: `coupon-refund-${id}` },
      );
    }
    await db.couponSale.update({ where: { id }, data: { status: "REFUNDED" } });
  }
  revalidatePath("/admin/coupon-sales");
}

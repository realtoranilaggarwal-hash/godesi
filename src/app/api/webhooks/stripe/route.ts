import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import { activatePlan, assertPaidPlan, grantBundle } from "@/lib/billing";
import {
  confirmTicketOrder,
  orderTicketIds,
  releaseAssignedBalconyReservations,
} from "@/lib/events";
import { confirmAdOrder } from "@/lib/adOrders";
import { confirmResourceOrder } from "@/lib/resourceOrders";
import { confirmEliteOrder } from "@/lib/eliteOrders";
import { confirmLiveChannelOrder } from "@/lib/liveChannelOrders";
import { confirmClubOrder } from "@/lib/clubOrders";
import { confirmFarmaishTip } from "@/lib/farmaish";
import { recordCouponFromMetadata } from "@/lib/coupons";
import { invalidateDirectory } from "@/lib/cache";
import { confirmReviewDispute } from "@/lib/reviewDisputes";
import { confirmGigOrder } from "@/lib/gigs";
import { confirmBooking } from "@/lib/bookings";
import { confirmWebsitePayment } from "@/lib/websiteProjects";
import { confirmCourseEnrollment } from "@/app/actions/course";
import { notifyPartnerPackagePaid } from "@/lib/partnerPackage";
import { markPartnerFollowUpPaid } from "@/lib/partnerFollowUp";
import { notifyInvoicePaid } from "@/lib/invoices";
import { confirmLocalFeature } from "@/lib/localFeature";
import { notifyMarketingShopOrder } from "@/lib/marketingShopOrders";
import { db } from "@/lib/db";
import { confirmCouponSale } from "@/lib/couponMarket";
import {
  fulfillLeadUnlockPayment,
  fulfillPaidClaimPayment,
} from "@/lib/leadMonetization";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripeEnabled() || !secret) {
    return NextResponse.json(
      { error: "Stripe is not configured" },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (session.payment_status === "paid") {
      const ticketIds = orderTicketIds(session.metadata);
      const adOrderId = session.metadata?.adOrderId;
      const resourceOrderId = session.metadata?.resourceOrderId;
      const reviewDisputeId = session.metadata?.reviewDisputeId;
      const eliteOrderId = session.metadata?.eliteOrderId;
      const liveChannelOrderId = session.metadata?.liveChannelOrderId;
      const clubOrderId = session.metadata?.clubOrderId;
      const farmaishTipId = session.metadata?.farmaishTipId;
      const gigOrderId = session.metadata?.gigOrderId;
      const bookingId = session.metadata?.bookingId;
      const websiteProjectId = session.metadata?.websiteProjectId;
      const courseEnrollmentId = session.metadata?.courseEnrollmentId;
      const userId = session.metadata?.userId ?? session.client_reference_id;
      const plan = session.metadata?.plan;

      if (session.metadata?.kind === "ticket" && ticketIds.length) {
        await confirmTicketOrder({
          ticketIds,
          provider: "stripe",
          reference: session.id,
          amountMinor:
            (session.amount_total ?? 0) - Number(session.metadata?.cardFeeMinor ?? 0),
          currency: (session.currency ?? "inr").toUpperCase(),
        });
      } else if (session.metadata?.kind === "ad" && adOrderId) {
        await confirmAdOrder({
          adOrderId,
          provider: "stripe",
          reference: session.id,
          amountMinor: session.amount_total ?? 0,
          currency: (session.currency ?? "inr").toUpperCase(),
        });
      } else if (session.metadata?.kind === "resource" && resourceOrderId) {
        await confirmResourceOrder({
          resourceOrderId,
          provider: "stripe",
          reference: session.id,
          amountMinor: session.amount_total ?? 0,
          currency: (session.currency ?? "inr").toUpperCase(),
        });
      } else if (session.metadata?.kind === "elite" && eliteOrderId) {
        await confirmEliteOrder({
          eliteOrderId,
          provider: "stripe",
          reference: session.id,
          amountMinor: session.amount_total ?? 0,
          currency: (session.currency ?? "usd").toUpperCase(),
        });
      } else if (
        session.metadata?.kind === "live-channel" &&
        liveChannelOrderId
      ) {
        await confirmLiveChannelOrder({
          liveChannelOrderId,
          provider: "stripe",
          reference: session.id,
          amountMinor: session.amount_total ?? 0,
          currency: (session.currency ?? "usd").toUpperCase(),
        });
      } else if (session.metadata?.kind === "club-premium" && clubOrderId) {
        await confirmClubOrder({
          clubOrderId,
          provider: "stripe",
          reference: session.id,
          amountMinor: session.amount_total ?? 0,
          currency: (session.currency ?? "usd").toUpperCase(),
        });
      } else if (session.metadata?.kind === "farmaish-tip" && farmaishTipId) {
        await confirmFarmaishTip({
          tipId: farmaishTipId,
          stripeSessionId: session.id,
          amountCents: session.amount_total ?? undefined,
        });
      } else if (session.metadata?.kind === "gig" && gigOrderId) {
        await confirmGigOrder({
          orderId: gigOrderId,
          sessionId: session.id,
          paymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : (session.payment_intent?.id ?? null),
        });
      } else if (session.metadata?.kind === "coupon" && session.metadata?.couponSaleId) {
        await confirmCouponSale({
          saleId: session.metadata.couponSaleId,
          sessionId: session.id,
          paymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : (session.payment_intent?.id ?? null),
        });
      } else if (session.metadata?.kind === "booking" && bookingId) {
        await confirmBooking({
          bookingId,
          sessionId: session.id,
          paymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : (session.payment_intent?.id ?? null),
        });
      } else if (session.metadata?.kind === "website" && websiteProjectId) {
        await confirmWebsitePayment({
          projectId: websiteProjectId,
          sessionId: session.id,
          subscriptionId:
            typeof session.subscription === "string"
              ? session.subscription
              : (session.subscription?.id ?? null),
          setupMinor: session.amount_total ?? 0,
          metadata: session.metadata,
        });
      } else if (
        (session.metadata?.kind === "course" || session.metadata?.kind === "member-ebook") &&
        courseEnrollmentId
      ) {
        await confirmCourseEnrollment({
          enrollmentId: courseEnrollmentId,
          provider: "stripe",
          reference: session.id,
        });
      } else if (
        session.metadata?.kind === "review-dispute" &&
        reviewDisputeId
      ) {
        await confirmReviewDispute({
          disputeId: reviewDisputeId,
          reference: session.id,
        });
      } else if (session.metadata?.kind === "lead-unlock") {
        await fulfillLeadUnlockPayment(session);
      } else if (session.metadata?.kind === "paid-claim") {
        await fulfillPaidClaimPayment(session);
      } else if (session.metadata?.kind === "partner-package") {
        await notifyPartnerPackagePaid(session);
        await markPartnerFollowUpPaid(
          session.customer_details?.email ?? session.customer_email,
          session.metadata?.business,
          session.metadata?.followUpKey,
        );
      } else if (session.metadata?.kind === "invoice") {
        await notifyInvoicePaid(session);
      } else if (session.metadata?.kind === "local-feature") {
        await confirmLocalFeature(session);
      } else if (session.metadata?.kind === "marketing-shop") {
        await notifyMarketingShopOrder(session);
      } else if (session.metadata?.kind === "bundle" && userId) {
        const months = Number(session.metadata?.months ?? 12);
        await grantBundle({
          userId,
          months: Number.isFinite(months) && months > 0 ? months : 12,
          itemKeys: (session.metadata?.items ?? "membership").split(","),
          provider: "stripe",
          reference: session.id,
          amountMinor: session.amount_total ?? 0,
          currency: (session.currency ?? "inr").toUpperCase(),
        });
      } else if (userId && plan) {
        const planMonths = Number(session.metadata?.months ?? 1);
        await activatePlan({
          userId,
          plan: assertPaidPlan(plan),
          provider: "stripe",
          reference: session.id,
          amountMinor: session.amount_total ?? 0,
          currency: (session.currency ?? "inr").toUpperCase(),
          months:
            Number.isFinite(planMonths) && planMonths > 0 ? planMonths : 1,
        });
      }

      // A new paid plan makes the owner's cards featured; show them in the
      // featured boxes now rather than when the directory cache expires.
      if (userId && (plan || session.metadata?.kind === "bundle")) {
        invalidateDirectory();
      }

      /** Ticket coupons are held on the ticket row; plan/ad ones ride the session. */
      if (
        userId &&
        session.metadata?.kind !== "ticket" &&
        session.metadata?.kind !== "gig" &&
        session.metadata?.kind !== "website"
      ) {
        await recordCouponFromMetadata({
          metadata: session.metadata,
          userId,
          currency: (session.currency ?? "inr").toUpperCase(),
          reference: session.id,
        });
      }
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object;
    if (session.metadata?.kind === "ticket") {
      await releaseAssignedBalconyReservations(orderTicketIds(session.metadata));
    }
  }

  /** Yearly invoice renewals: tell the team (who extend the listing) and thank the client. */
  if (event.type === "invoice.paid") {
    const bill = event.data.object;
    const metadata = bill.parent?.subscription_details?.metadata;
    if (bill.billing_reason === "subscription_cycle" && metadata?.kind === "invoice") {
      await notifyInvoicePaid({
        id: bill.id ?? "",
        amount_total: bill.amount_paid,
        customer_email: bill.customer_email,
        metadata,
      });
    }
  }

  /** Keeps the organiser's "can take payments" flag in step with Stripe Connect. */
  if (event.type === "account.updated") {
    const account = event.data.object;
    await db.user.updateMany({
      where: { stripeAccountId: account.id },
      data: {
        stripePayoutsEnabled: Boolean(
          account.charges_enabled && account.payouts_enabled,
        ),
      },
    });
  }

  return NextResponse.json({ received: true });
}

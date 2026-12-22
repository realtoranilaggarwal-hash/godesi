import { db } from "@/lib/db";
import {
  confirmTicketOrder,
  releaseAssignedBalconyReservations,
} from "@/lib/events";
import { escapeHtml, sendEmail } from "@/lib/email";
import { formatMinor, siteUrl } from "@/lib/format";
import { getStripe } from "@/lib/stripe";

const REMINDER_AFTER_MS = 30 * 60 * 1000;
const EXPIRE_AFTER_MS = 2 * 60 * 60 * 1000;
/** Extra 5m buffer past Stripe Checkout's 2h expires_at so no late webhook races a delete. */
const DELETE_GRACE_MS = 5 * 60 * 1000;

function checkoutSessionId(reference: string | null): string | null {
  if (!reference || !reference.startsWith("cs_")) return null;
  return reference.split(":")[0];
}

function orderedSessionTicketIds(
  rows: Array<{ id: string; reference: string | null }>,
  metadataTicketIds?: string,
): string[] {
  if (metadataTicketIds) {
    const parsed = metadataTicketIds
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsed.length) return parsed;
  }
  return [...rows]
    .sort((a, b) => {
      const aSuffix = Number(a.reference?.split(":")[1] ?? "1");
      const bSuffix = Number(b.reference?.split(":")[1] ?? "1");
      return aSuffix - bSuffix;
    })
    .map((r) => r.id);
}

/**
 * Runs every 15 minutes from /api/cron/bookings-expire:
 * 1. Sends one reminder email for unpaid Stripe ticket checkouts that have been
 *    pending 30m–2h for an upcoming event, linking directly to the open Stripe
 *    Checkout session when available so held seats stay payable.
 * 2. Verifies Stripe status before expiring holds older than 2h 5m: paid
 *    sessions are confirmed instead of deleted, open sessions are expired on
 *    Stripe first, and unpaid holds are released and removed.
 * Zelle, Venmo, and other offline payment claims are never touched here so
 * organisers can review and approve them manually.
 */
export async function processPendingStripeTickets(now = new Date()) {
  const remindBefore = new Date(now.getTime() - REMINDER_AFTER_MS);
  const remindAfter = new Date(now.getTime() - EXPIRE_AFTER_MS);
  const expireBefore = new Date(
    now.getTime() - EXPIRE_AFTER_MS - DELETE_GRACE_MS,
  );
  const stripe = process.env.STRIPE_SECRET_KEY ? getStripe() : null;

  // 1. Send one abandoned-checkout reminder per checkout session (or buyer+event) for 30m–2h old holds.
  const toRemind = await db.ticket.findMany({
    where: {
      status: "PENDING",
      provider: "stripe",
      remindedAt: null,
      createdAt: { lte: remindBefore, gte: remindAfter },
      event: { startsAt: { gt: now }, status: "APPROVED" },
    },
    select: {
      id: true,
      eventId: true,
      reference: true,
      buyerName: true,
      buyerEmail: true,
      quantity: true,
      amountMinor: true,
      currency: true,
      tier: { select: { name: true } },
      event: { select: { title: true, slug: true } },
    },
    take: 200,
  });

  const remindGroups = new Map<string, typeof toRemind>();
  for (const row of toRemind) {
    const email = row.buyerEmail.trim().toLowerCase();
    if (!email) continue;
    const sessionId = checkoutSessionId(row.reference);
    const key = sessionId ?? `${row.eventId}:${email}`;
    remindGroups.set(key, [...(remindGroups.get(key) ?? []), row]);
  }

  let reminded = 0;
  let confirmedFromStripe = 0;
  for (const rows of Array.from(remindGroups.values())) {
    const first = rows[0];
    const sessionId = checkoutSessionId(first.reference);
    let checkoutUrl = `${siteUrl()}/events/${first.event.slug}#tickets`;

    if (sessionId && stripe) {
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.payment_status === "paid") {
          const cardFeeMinor = Number(session.metadata?.cardFeeMinor ?? "0") || 0;
          const totalMinor = rows.reduce((sum, r) => sum + r.amountMinor, 0);
          await confirmTicketOrder({
            ticketIds: orderedSessionTicketIds(rows, session.metadata?.ticketIds),
            provider: "stripe",
            reference: session.id,
            amountMinor: Math.max(
              0,
              (session.amount_total ?? totalMinor) - cardFeeMinor,
            ),
            currency: (session.currency ?? first.currency).toUpperCase(),
          });
          confirmedFromStripe += 1;
          continue;
        }
        if (session.status !== "open") {
          continue;
        }
        if (session.url) {
          checkoutUrl = session.url;
        }
      } catch {
        // Fall back to event ticket link if Stripe lookup fails transiently.
      }
    }

    const ids = rows.map((r) => r.id);
    // Atomically claim the reminder slot so overlapping cron runs never double-email.
    const claimed = await db.ticket.updateMany({
      where: { id: { in: ids }, status: "PENDING", remindedAt: null },
      data: { remindedAt: now },
    });
    if (claimed.count === 0) continue;

    const totalMinor = rows.reduce((sum, r) => sum + r.amountMinor, 0);
    const totalQty = rows.reduce((sum, r) => sum + r.quantity, 0);
    const ticketSummary = rows
      .map((r) => `${r.quantity} × ${r.tier?.name ?? "Ticket"}`)
      .join(", ");

    const html = `
      <p>Hi ${escapeHtml(first.buyerName || "there")},</p>
      <p>You started booking <strong>${escapeHtml(ticketSummary)}</strong> (${totalQty} seat${totalQty === 1 ? "" : "s"}, ${escapeHtml(formatMinor(totalMinor, first.currency))}) for <strong>${escapeHtml(first.event.title)}</strong> on GoDesi, and payment wasn&apos;t completed yet.</p>
      <p>We hold unpaid card checkouts for <strong>2 hours</strong> before releasing the seats automatically.</p>
      <p><a href="${escapeHtml(checkoutUrl)}" style="display:inline-block;padding:10px 18px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Complete your booking →</a></p>
      <p style="font-size:12px;color:#64748b;">If you already paid by Zelle/Venmo or no longer need these tickets, you can ignore this message.</p>
    `;
    const sent = await sendEmail({
      to: first.buyerEmail,
      subject: `Finish your tickets for ${first.event.title}`,
      html,
    });
    if (sent) reminded += 1;
  }

  // 2. Verify Stripe status, then release & delete unpaid Stripe holds older than 2h 5m.
  const expired = await db.ticket.findMany({
    where: {
      status: "PENDING",
      provider: "stripe",
      createdAt: { lt: expireBefore },
    },
    select: {
      id: true,
      reference: true,
      amountMinor: true,
      currency: true,
    },
    take: 500,
  });

  const expireGroups = new Map<string, typeof expired>();
  for (const row of expired) {
    const sessionId = checkoutSessionId(row.reference);
    const key = sessionId ?? row.id;
    expireGroups.set(key, [...(expireGroups.get(key) ?? []), row]);
  }

  let expiredCount = 0;
  for (const rows of Array.from(expireGroups.values())) {
    const first = rows[0];
    const sessionId = checkoutSessionId(first.reference);

    if (sessionId) {
      if (!stripe) continue;
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.payment_status === "paid") {
          const cardFeeMinor = Number(session.metadata?.cardFeeMinor ?? "0") || 0;
          const totalMinor = rows.reduce((sum, r) => sum + r.amountMinor, 0);
          await confirmTicketOrder({
            ticketIds: orderedSessionTicketIds(rows, session.metadata?.ticketIds),
            provider: "stripe",
            reference: session.id,
            amountMinor: Math.max(
              0,
              (session.amount_total ?? totalMinor) - cardFeeMinor,
            ),
            currency: (session.currency ?? first.currency).toUpperCase(),
          });
          confirmedFromStripe += 1;
          continue;
        }
        if (session.status === "open") {
          await stripe.checkout.sessions.expire(sessionId);
        }
      } catch {
        // Never delete a pending ticket if Stripe status cannot be confirmed.
        continue;
      }
    }

    const ids = rows.map((r) => r.id);
    await releaseAssignedBalconyReservations(ids);
    const deleted = await db.ticket.deleteMany({
      where: {
        id: { in: ids },
        provider: "stripe",
        status: { in: ["PENDING", "CANCELLED"] },
      },
    });
    expiredCount += deleted.count;
  }

  return {
    pendingStripeReminded: reminded,
    pendingStripeConfirmed: confirmedFromStripe,
    pendingStripeExpired: expiredCount,
  };
}
